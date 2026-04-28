import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/geo")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        // Cloudflare-style headers (work in Workers); fallback for dev
        const country =
          request.headers.get("cf-ipcountry") ||
          request.headers.get("x-vercel-ip-country") ||
          request.headers.get("x-country") ||
          "XX";

        const ip =
          request.headers.get("cf-connecting-ip") ||
          request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
          request.headers.get("x-real-ip") ||
          "0.0.0.0";

        // Heuristic VPN/proxy detection via headers (Cloudflare provides this for Pro+);
        // for dev fallback we treat unknown as not-vpn.
        const threatScore = request.headers.get("cf-threat-score");
        const isVpn = threatScore ? parseInt(threatScore) > 30 : false;

        return Response.json({ country, ip, isVpn });
      },
    },
  },
});
