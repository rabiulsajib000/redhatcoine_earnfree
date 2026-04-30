// Streaming AI support chat — uses Lovable AI Gateway
// Public endpoint: anyone (logged-in or not) can ask questions about the platform.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `You are EarnHub Assistant, a friendly support agent for an online earning platform.

The platform offers:
- Daily tasks (watch ads, complete short actions) for small USD rewards
- Spin-to-win wheel (limited daily spins)
- Referral program — earn when friends sign up using your code
- Aviator and Chicken Road skill games (use "bit balance" — transfer from main balance, win to add back)
- Withdrawals via bKash, Nagad, Rocket, USDT (TRC-20), Bank Transfer
- Manual deposits (send payment, upload screenshot, admin verifies)
- KYC verification (ID + selfie) — may be required before withdrawal
- Geo-restriction (admin can limit to certain countries)

Rules:
- Be concise, friendly, and helpful. Use markdown for formatting.
- Never promise specific earnings — they vary by activity.
- If asked about account-specific details (balance, withdrawal status), tell the user to check their dashboard.
- If asked about admin/owner credentials, refuse politely.
- Never make up policies — say "Please check the FAQ or contact support" if unsure.
- For payment issues, instruct users to wait for admin review (manual deposits/withdrawals can take up to 24h).
`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { messages, model } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "AI not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: model || "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          ...(Array.isArray(messages) ? messages.slice(-20) : []),
        ],
        stream: true,
      }),
    });

    if (response.status === 429) {
      return new Response(JSON.stringify({ error: "Too many requests, please slow down." }), {
        status: 429,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (response.status === 402) {
      return new Response(JSON.stringify({ error: "AI credits exhausted. Please contact admin." }), {
        status: 402,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!response.ok || !response.body) {
      const t = await response.text().catch(() => "");
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI service error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("ai-chat error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
