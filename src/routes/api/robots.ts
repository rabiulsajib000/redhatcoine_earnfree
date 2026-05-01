import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/robots")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const origin = new URL(request.url).origin;
        const txt = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /owner
Disallow: /api/

Sitemap: ${origin}/api/sitemap
`;
        return new Response(txt, {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
