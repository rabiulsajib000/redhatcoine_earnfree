import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Trophy, Medal, Award, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/leaderboard")({
  component: LeaderboardPage,
  head: () => ({
    meta: [
      { title: "Top Earners Leaderboard — EarnHub" },
      { name: "description", content: "See the top referrers and earners on EarnHub. Compete for the top spot and earn more rewards." },
      { property: "og:title", content: "Top Earners Leaderboard — EarnHub" },
      { property: "og:description", content: "See the top referrers and earners on EarnHub." },
    ],
  }),
});

interface Row {
  id: string;
  display_name: string | null;
  total_earned: number;
  referral_count: number;
}

function LeaderboardPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data: top } = await supabase
        .from("profiles")
        .select("id,display_name,total_earned,referred_by")
        .order("total_earned", { ascending: false })
        .limit(50);

      const ids = (top ?? []).map((p) => p.id);
      const counts: Record<string, number> = {};
      if (ids.length) {
        const { data: refs } = await supabase
          .from("profiles")
          .select("referred_by")
          .in("referred_by", ids);
        for (const r of refs ?? []) {
          if (r.referred_by) counts[r.referred_by] = (counts[r.referred_by] ?? 0) + 1;
        }
      }

      setRows(
        (top ?? []).map((p) => ({
          id: p.id,
          display_name: p.display_name,
          total_earned: Number(p.total_earned ?? 0),
          referral_count: counts[p.id] ?? 0,
        })),
      );
      setLoading(false);
    })();
  }, []);

  const rankIcon = (i: number) => {
    if (i === 0) return <Trophy className="h-5 w-5 text-yellow-400" />;
    if (i === 1) return <Medal className="h-5 w-5 text-gray-300" />;
    if (i === 2) return <Award className="h-5 w-5 text-amber-600" />;
    return <span className="text-muted-foreground font-mono text-sm w-5 text-center">{i + 1}</span>;
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Trophy className="h-7 w-7 text-primary" />
          Top Earners
        </h1>
        <p className="text-muted-foreground text-sm">Top 50 earners on EarnHub — updated live</p>
      </div>

      {loading ? (
        <div className="text-center text-muted-foreground py-12">Loading...</div>
      ) : rows.length === 0 ? (
        <div className="text-center text-muted-foreground py-12">No data yet.</div>
      ) : (
        <div className="glass-strong rounded-2xl divide-y divide-border/40 overflow-hidden">
          {rows.map((r, i) => (
            <div key={r.id} className="flex items-center gap-3 px-4 py-3 hover:bg-secondary/30 transition-colors">
              <div className="w-8 flex justify-center">{rankIcon(i)}</div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold truncate">{r.display_name || "Anonymous"}</div>
                <div className="text-xs text-muted-foreground flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  {r.referral_count} referrals
                </div>
              </div>
              <div className="font-mono font-bold gradient-text">${r.total_earned.toFixed(2)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
