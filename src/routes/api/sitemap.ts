import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const Route = createFileRoute("/api/sitemap")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const origin = new URL(request.url).origin;
        const staticPaths = [
          "/",
          "/auth",
          "/blog",
          "/dashboard",
          "/tasks",
          "/spin",
          "/referral",
          "/withdraw",
          "/deposit",
          "/profile",
          "/aviator",
          "/chicken-road",
        ];

        let blogPosts: { slug: string; published_at: string | null }[] = [];
        try {
          const { data } = await supabaseAdmin
            .from("blog_posts")
            .select("slug,published_at")
            .eq("is_published", true)
            .order("published_at", { ascending: false })
            .limit(1000);
          blogPosts = data ?? [];
        } catch {
          // ignore — return static-only sitemap
        }

        const urls = [
          ...staticPaths.map(
            (p) =>
              `<url><loc>${origin}${p}</loc><changefreq>${p === "/" ? "daily" : "weekly"}</changefreq><priority>${p === "/" ? "1.0" : "0.7"}</priority></url>`,
          ),
          ...blogPosts.map(
            (b) =>
              `<url><loc>${origin}/blog/${b.slug}</loc>${b.published_at ? `<lastmod>${new Date(b.published_at).toISOString()}</lastmod>` : ""}<changefreq>monthly</changefreq><priority>0.8</priority></url>`,
          ),
        ].join("");

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
