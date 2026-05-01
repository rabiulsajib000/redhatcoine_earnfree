import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Wallet, Gift, Users, Zap, TrendingUp, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { AdSlot } from "@/components/AdSlot";

export const Route = createFileRoute("/dashboard")({
  component: Dashboard,
  head: () => ({
    meta: [
      { title: "Dashboard — EarnHub" },
      { name: "description", content: "Your EarnHub earnings dashboard. Claim daily bonuses, track tasks, referrals and balance." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

function Dashboard() {
  const { user, loading } = useAuth();
  const { format, dailyBonusUsd } = useSettings();
  const navigate = useNavigate();

  const [balance, setBalance] = useState(0);
  const [totalEarned, setTotalEarned] = useState(0);
  const [refCount, setRefCount] = useState(0);
  const [tasksToday, setTasksToday] = useState(0);
  const [bonusReady, setBonusReady] = useState(true);
  const [bonusCountdown, setBonusCountdown] = useState("");
  const [claiming, setClaiming] = useState(false);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  const load = async () => {
    if (!user) return;
    const { data: p } = await supabase.from("profiles").select("balance_usd,total_earned,referral_code").eq("id", user.id).maybeSingle();
    if (p) {
      setBalance(Number(p.balance_usd));
      setTotalEarned(Number(p.total_earned));
    }
    const { count: refs } = await supabase.from("profiles").select("*", { count: "exact", head: true }).eq("referred_by", user.id);
    setRefCount(refs ?? 0);

    const today = new Date(); today.setHours(0,0,0,0);
    const { count: tt } = await supabase.from("task_completions").select("*", { count: "exact", head: true }).eq("user_id", user.id).gte("completed_at", today.toISOString());
    setTasksToday(tt ?? 0);

    const { data: lastBonus } = await supabase.from("daily_bonus_claims").select("claimed_at").eq("user_id", user.id).order("claimed_at", { ascending: false }).limit(1).maybeSingle();
    if (lastBonus) {
      const last = new Date(lastBonus.claimed_at).getTime();
      const next = last + 24*60*60*1000;
      setBonusReady(Date.now() >= next);
    }
  };

  useEffect(() => { load(); }, [user]);

  // bonus countdown
  useEffect(() => {
    if (bonusReady) { setBonusCountdown(""); return; }
    const tick = async () => {
      if (!user) return;
      const { data } = await supabase.from("daily_bonus_claims").select("claimed_at").eq("user_id", user.id).order("claimed_at", { ascending: false }).limit(1).maybeSingle();
      if (!data) { setBonusReady(true); return; }
      const next = new Date(data.claimed_at).getTime() + 24*60*60*1000;
      const ms = next - Date.now();
      if (ms <= 0) { setBonusReady(true); return; }
      const h = Math.floor(ms/3600000); const m = Math.floor((ms%3600000)/60000); const s = Math.floor((ms%60000)/1000);
      setBonusCountdown(`${h}h ${m}m ${s}s`);
    };
    tick();
    const i = setInterval(tick, 1000);
    return () => clearInterval(i);
  }, [bonusReady, user]);

  const claimBonus = async () => {
    if (!user || !bonusReady) return;
    setClaiming(true);
    const { error: e1 } = await supabase.from("daily_bonus_claims").insert({ user_id: user.id, amount_usd: dailyBonusUsd });
    if (e1) { setClaiming(false); return toast.error(e1.message); }
    const { error: e2 } = await supabase.from("profiles").update({ balance_usd: balance + dailyBonusUsd, total_earned: totalEarned + dailyBonusUsd }).eq("id", user.id);
    if (e2) { setClaiming(false); return toast.error(e2.message); }
    await supabase.from("notifications").insert({ user_id: user.id, title: "Daily bonus claimed", body: `+${format(dailyBonusUsd)} added to your wallet`, type: "success" });
    toast.success(`Daily bonus claimed! +${format(dailyBonusUsd)}`);
    setBonusReady(false);
    load();
    setClaiming(false);
  };

  if (loading || !user) return <div className="container mx-auto p-8 text-center text-muted-foreground">Loading...</div>;

  const stats = [
    { icon: Wallet, label: "Balance", value: format(balance), color: "from-primary to-accent" },
    { icon: TrendingUp, label: "Total Earned", value: format(totalEarned), color: "from-accent to-primary" },
    { icon: Users, label: "Referrals", value: String(refCount), color: "from-primary to-accent" },
    { icon: Zap, label: "Tasks Today", value: String(tasksToday), color: "from-accent to-primary" },
  ];

  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Welcome back 👋</h1>
        <p className="text-muted-foreground text-sm">{user.email}</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="glass p-5 rounded-2xl">
            <div className={`h-10 w-10 rounded-lg bg-gradient-to-br ${s.color} flex items-center justify-center mb-3`}>
              <s.icon className="h-5 w-5 text-primary-foreground" />
            </div>
            <div className="text-xs text-muted-foreground uppercase tracking-wide">{s.label}</div>
            <div className="text-2xl font-bold">{s.value}</div>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {/* Daily Bonus */}
        <div className="glass-strong rounded-2xl p-6">
          <div className="flex items-start gap-4">
            <div className="h-14 w-14 rounded-xl gradient-bg flex items-center justify-center animate-pulse-glow">
              <Gift className="h-7 w-7 text-primary-foreground" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-lg">Daily Bonus</h3>
              <p className="text-sm text-muted-foreground">Claim {format(dailyBonusUsd)} every 24 hours</p>
              {bonusReady ? (
                <Button onClick={claimBonus} disabled={claiming} className="mt-3 gradient-bg text-primary-foreground glow">
                  {claiming ? "Claiming..." : "Claim Now"}
                </Button>
              ) : (
                <div className="mt-3 text-sm">
                  <span className="text-muted-foreground">Next claim in </span>
                  <span className="font-mono gradient-text font-bold">{bonusCountdown}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Quick actions */}
        <div className="glass-strong rounded-2xl p-6">
          <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><Sparkles className="h-5 w-5 text-primary" />Quick Earn</h3>
          <div className="grid grid-cols-2 gap-3">
            <Button asChild variant="outline" className="border-primary/30 h-auto py-3 flex-col gap-1"><Link to="/tasks"><Zap className="h-5 w-5" />Tasks</Link></Button>
            <Button asChild variant="outline" className="border-primary/30 h-auto py-3 flex-col gap-1"><Link to="/spin"><TrendingUp className="h-5 w-5" />Spin & Win</Link></Button>
            <Button asChild variant="outline" className="border-primary/30 h-auto py-3 flex-col gap-1"><Link to="/referral"><Users className="h-5 w-5" />Refer</Link></Button>
            <Button asChild variant="outline" className="border-primary/30 h-auto py-3 flex-col gap-1"><Link to="/withdraw"><Wallet className="h-5 w-5" />Withdraw</Link></Button>
          </div>
        </div>
      </div>

      <AdSlot type="sidebar" />
    </div>
  );
}
