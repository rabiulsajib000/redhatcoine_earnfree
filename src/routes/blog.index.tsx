import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AdSlot } from "@/components/AdSlot";

export const Route = createFileRoute("/blog/")({
  component: BlogList,
  head: () => ({
    meta: [
      { title: "Blog — Earning Tips & Online Income Guides | EarnHub" },
      { name: "description", content: "Read the latest articles on earning money online, passive income strategies, and EarnHub platform tips." },
    ],
  }),
});

interface Post { id: string; slug: string; title: string; meta_description: string | null; cover_image_url: string | null; published_at: string | null; }

function BlogList() {
  const [posts, setPosts] = useState<Post[]>([]);
  useEffect(() => {
    supabase.from("blog_posts").select("id,slug,title,meta_description,cover_image_url,published_at")
      .eq("is_published", true).order("published_at", { ascending: false })
      .then(({ data }) => setPosts((data ?? []) as Post[]));
  }, []);

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-4xl font-bold gradient-text">Blog</h1>
      <p className="text-muted-foreground mt-1">Tips & guides for earning online</p>

      <AdSlot type="blog" className="my-6" />

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
        {posts.map((p) => (
          <Link key={p.id} to="/blog/$slug" params={{ slug: p.slug }} className="glass rounded-2xl overflow-hidden hover:glow transition group">
            {p.cover_image_url && <img src={p.cover_image_url} alt={p.title} className="w-full h-44 object-cover group-hover:scale-105 transition" loading="lazy" />}
            <div className="p-5">
              <h3 className="font-bold text-lg group-hover:gradient-text transition">{p.title}</h3>
              {p.meta_description && <p className="text-sm text-muted-foreground mt-2 line-clamp-3">{p.meta_description}</p>}
              {p.published_at && <p className="text-xs text-muted-foreground mt-3">{new Date(p.published_at).toLocaleDateString()}</p>}
            </div>
          </Link>
        ))}
        {posts.length === 0 && <p className="text-muted-foreground col-span-full text-center py-12">No posts published yet.</p>}
      </div>
    </div>
  );
}
