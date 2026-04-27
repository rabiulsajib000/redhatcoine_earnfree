import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AdSlot } from "@/components/AdSlot";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/blog/$slug")({
  component: BlogPost,
});

interface Post {
  id: string; slug: string; title: string; meta_description: string | null;
  cover_image_url: string | null; content: string; published_at: string | null;
}

function BlogPost() {
  const { slug } = Route.useParams();
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from("blog_posts").select("*").eq("slug", slug).eq("is_published", true).maybeSingle()
      .then(({ data }) => { setPost(data as Post | null); setLoading(false); });
  }, [slug]);

  if (loading) return <div className="container mx-auto p-8 text-muted-foreground">Loading...</div>;
  if (!post) return <div className="container mx-auto p-8 text-center">
    <p className="text-muted-foreground">Post not found.</p>
    <Link to="/blog" className="text-primary mt-2 inline-block">← Back to blog</Link>
  </div>;

  return (
    <article className="container mx-auto px-4 py-8 max-w-3xl">
      <Link to="/blog" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1 mb-4"><ArrowLeft className="h-4 w-4" />Back to blog</Link>
      {post.cover_image_url && <img src={post.cover_image_url} alt={post.title} className="w-full rounded-2xl mb-6" />}
      <h1 className="text-4xl font-bold gradient-text">{post.title}</h1>
      {post.published_at && <p className="text-xs text-muted-foreground mt-2">{new Date(post.published_at).toLocaleDateString()}</p>}

      <AdSlot type="blog" className="my-6" />

      <div className="prose prose-invert max-w-none mt-6 whitespace-pre-wrap leading-relaxed text-foreground/90">
        {post.content}
      </div>

      <AdSlot type="blog" className="my-8" />
    </article>
  );
}
