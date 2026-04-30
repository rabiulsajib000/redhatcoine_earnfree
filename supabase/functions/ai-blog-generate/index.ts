// Admin-only AI blog post generator — uses Lovable AI Gateway
// Generates a full SEO-optimized blog post from a topic and saves it as a draft.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function slugify(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").slice(0, 80);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const ANON_KEY = Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? Deno.env.get("SUPABASE_ANON_KEY")!;

    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "AI not configured" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const auth = req.headers.get("Authorization") ?? "";
    const userClient = createClient(SUPABASE_URL, ANON_KEY, { global: { headers: { Authorization: auth } } });
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
    const { data: roles } = await admin.from("user_roles").select("role").eq("user_id", user.id);
    const isStaff = (roles ?? []).some((r) => r.role === "admin" || r.role === "owner");
    if (!isStaff) {
      return new Response(JSON.stringify({ error: "Admin only" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { topic, model, language, publish } = await req.json();
    if (!topic || typeof topic !== "string") {
      return new Response(JSON.stringify({ error: "Topic required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: model || "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content:
              "You are an SEO content writer for an online earning platform. Write engaging, helpful, original blog posts in well-formatted markdown. Aim for 800-1200 words. Use H2/H3 headings, bullet lists where useful, and a strong intro + conclusion. Do NOT include the H1 (title) — it's added separately.",
          },
          {
            role: "user",
            content: `Write an SEO blog post in ${language || "English"} about: "${topic}".

Return STRICT JSON only (no markdown fences) with these exact keys:
{
  "title": "Catchy SEO title under 60 chars",
  "slug": "kebab-case-slug",
  "meta_description": "Under 160 chars, compelling, with keyword",
  "content": "Full markdown body, 800-1200 words, no H1"
}`,
          },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (aiResp.status === 429) {
      return new Response(JSON.stringify({ error: "Rate limited, try again in a moment." }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (aiResp.status === 402) {
      return new Response(JSON.stringify({ error: "AI credits exhausted." }), {
        status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!aiResp.ok) {
      const t = await aiResp.text().catch(() => "");
      console.error("AI error:", aiResp.status, t);
      return new Response(JSON.stringify({ error: "AI service error" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiJson = await aiResp.json();
    const raw = aiJson?.choices?.[0]?.message?.content ?? "{}";
    let parsed: { title: string; slug: string; meta_description: string; content: string };
    try {
      parsed = JSON.parse(raw);
    } catch {
      // try to extract JSON between braces
      const m = raw.match(/\{[\s\S]*\}/);
      parsed = m ? JSON.parse(m[0]) : { title: topic, slug: slugify(topic), meta_description: topic, content: raw };
    }

    const baseSlug = slugify(parsed.slug || parsed.title || topic) || `post-${Date.now()}`;
    let finalSlug = baseSlug;
    // ensure slug uniqueness
    for (let i = 0; i < 5; i++) {
      const { data: exists } = await admin.from("blog_posts").select("id").eq("slug", finalSlug).maybeSingle();
      if (!exists) break;
      finalSlug = `${baseSlug}-${Math.floor(Math.random() * 9999)}`;
    }

    const isPublished = !!publish;
    const { data: post, error: insErr } = await admin
      .from("blog_posts")
      .insert({
        slug: finalSlug,
        title: parsed.title?.slice(0, 200) || topic,
        meta_description: parsed.meta_description?.slice(0, 200) || null,
        content: parsed.content || "",
        language: language || "en",
        is_published: isPublished,
        author_id: user.id,
        published_at: isPublished ? new Date().toISOString() : null,
      })
      .select()
      .single();
    if (insErr) throw insErr;

    return new Response(JSON.stringify({ post }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("ai-blog-generate error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
