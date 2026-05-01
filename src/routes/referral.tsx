import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Copy, Users, Share2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export const Route = createFileRoute("/referral")({
  component: ReferralPage,
  head: () => ({
    meta: [
      { title: "Referral Program — Earn for Every Friend | EarnHub" },
      { name: "description", content: "Invite friends to EarnHub and earn a bonus for every signup. Share on WhatsApp, Telegram, Facebook, or X." },
      { property: "og:title", content: "Earn money by inviting friends — EarnHub" },
      { property: "og:description", content: "Get a bonus for every friend who joins through your referral link." },
    ],
  }),
});

function ReferralPage() {
  const { user, loading } = useAuth();
  const { referralBonusUsd, format } = useSettings();
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [refs, setRefs] = useState<{ id: string; display_name: string | null; created_at: string }[]>([]);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
    if (typeof window !== "undefined") setOrigin(window.location.origin);
  }, [loading, user, navigate]);

  useEffect(() => {
    const load = async () => {
      if (!user) return;
      const { data: p } = await supabase.from("profiles").select("referral_code").eq("id", user.id).maybeSingle();
      if (p) setCode(p.referral_code);
      const { data: r } = await supabase.from("profiles").select("id,display_name,created_at").eq("referred_by", user.id);
      setRefs(r ?? []);
    };
    load();
  }, [user]);

  const link = `${origin}/auth?ref=${code}`;

  const copy = (t: string) => { navigator.clipboard.writeText(t); toast.success("Copied!"); };

  if (loading || !user) return <div className="container mx-auto p-8 text-center text-muted-foreground">Loading...</div>;

  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2"><Users className="h-7 w-7 text-primary" />Referral Program</h1>
        <p className="text-muted-foreground text-sm">Earn {format(referralBonusUsd)} for every friend who signs up with your link</p>
      </div>

      <div className="glass-strong p-6 rounded-2xl space-y-4">
        <div>
          <label className="text-xs uppercase text-muted-foreground">Your referral code</label>
          <div className="flex gap-2 mt-1">
            <Input readOnly value={code} className="font-mono font-bold text-lg" />
            <Button onClick={() => copy(code)} variant="outline"><Copy className="h-4 w-4" /></Button>
          </div>
        </div>
        <div>
          <label className="text-xs uppercase text-muted-foreground">Share link</label>
          <div className="flex gap-2 mt-1">
            <Input readOnly value={link} />
            <Button onClick={() => copy(link)} variant="outline"><Copy className="h-4 w-4" /></Button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 pt-2">
          <Button asChild variant="outline" size="sm"><a href={`https://wa.me/?text=${encodeURIComponent(`Earn money with EarnHub: ${link}`)}`} target="_blank" rel="noopener noreferrer"><Share2 className="h-4 w-4 mr-2" />WhatsApp</a></Button>
          <Button asChild variant="outline" size="sm"><a href={`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent("Earn money online with EarnHub")}`} target="_blank" rel="noopener noreferrer"><Share2 className="h-4 w-4 mr-2" />Telegram</a></Button>
          <Button asChild variant="outline" size="sm"><a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`} target="_blank" rel="noopener noreferrer"><Share2 className="h-4 w-4 mr-2" />Facebook</a></Button>
          <Button asChild variant="outline" size="sm"><a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent("Earn real money online with EarnHub 💸")}&url=${encodeURIComponent(link)}`} target="_blank" rel="noopener noreferrer"><Share2 className="h-4 w-4 mr-2" />X / Twitter</a></Button>
          <Button asChild variant="outline" size="sm"><a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(link)}`} target="_blank" rel="noopener noreferrer"><Share2 className="h-4 w-4 mr-2" />LinkedIn</a></Button>
        </div>
      </div>

      <div className="glass p-6 rounded-2xl">
        <h2 className="font-bold text-lg mb-3">Your Referrals ({refs.length})</h2>
        {refs.length === 0 && <p className="text-sm text-muted-foreground">No referrals yet. Share your link to start earning!</p>}
        <div className="space-y-2">
          {refs.map((r) => (
            <div key={r.id} className="flex justify-between items-center p-3 rounded-lg bg-secondary/50">
              <span>{r.display_name ?? "Anonymous"}</span>
              <span className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleDateString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
