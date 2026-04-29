import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { BitBalanceBar } from "@/components/BitBalanceBar";
import { decideChickenDeath, getGameSettings, stepMultiplier, type GameSettings } from "@/lib/gameEngine";

export const Route = createFileRoute("/chicken-road")({ component: ChickenRoad });

const MAX_STEPS = 10;
type Phase = "idle" | "playing" | "dead" | "cashed";

function ChickenRoad() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [bet, setBet] = useState("0.10");
  const [phase, setPhase] = useState<Phase>("idle");
  const [step, setStep] = useState(0);
  const [deathStep, setDeathStep] = useState(0);
  const [settings, setSettings] = useState<GameSettings | null>(null);
  const [history, setHistory] = useState<{ multiplier: number; result: string }[]>([]);

  useEffect(() => { if (!loading && !user) navigate({ to: "/auth" }); }, [loading, user, navigate]);
  useEffect(() => { getGameSettings().then(setSettings); }, []);
  useEffect(() => {
    if (!user) return;
    supabase.from("game_rounds").select("multiplier,result").eq("user_id", user.id).eq("game", "chicken_road")
      .order("created_at", { ascending: false }).limit(10)
      .then(({ data }) => setHistory(data ?? []));
  }, [user, phase]);

  const start = async () => {
    if (!user || !settings) return;
    if (!settings.chicken_enabled) return toast.error("Chicken Road is disabled by admin");
    const amt = parseFloat(bet);
    if (!amt || amt < settings.min_bet_usd) return toast.error(`Min bet $${settings.min_bet_usd}`);
    if (amt > settings.max_bet_usd) return toast.error(`Max bet $${settings.max_bet_usd}`);
    const { data: prof } = await supabase.from("profiles").select("bit_balance").eq("id", user.id).maybeSingle();
    const cur = Number(prof?.bit_balance ?? 0);
    if (cur < amt) return toast.error("Insufficient bit balance — transfer from main first");
    await supabase.from("profiles").update({ bit_balance: cur - amt }).eq("id", user.id);

    const death = await decideChickenDeath(user.id, settings, MAX_STEPS);
    setDeathStep(death);
    setStep(0);
    setPhase("playing");
  };

  const advance = async () => {
    if (phase !== "playing" || !user) return;
    const next = step + 1;
    if (next >= deathStep) {
      // chicken dies
      setStep(next);
      setPhase("dead");
      const amt = parseFloat(bet);
      await supabase.from("game_rounds").insert({
        user_id: user.id, game: "chicken_road", bet_amount: amt,
        multiplier: 0, payout: 0, result: "loss", metadata: { death_step: deathStep },
      });
      toast.error("🐔💥 The chicken got hit!");
    } else {
      setStep(next);
    }
  };

  const cashOut = async () => {
    if (phase !== "playing" || !user || step === 0) return;
    const amt = parseFloat(bet);
    const m = stepMultiplier(step);
    const payout = +(amt * m).toFixed(4);
    const { data: prof } = await supabase.from("profiles").select("bit_balance").eq("id", user.id).maybeSingle();
    const cur = Number(prof?.bit_balance ?? 0);
    await supabase.from("profiles").update({ bit_balance: cur + payout }).eq("id", user.id);
    await supabase.from("game_rounds").insert({
      user_id: user.id, game: "chicken_road", bet_amount: amt,
      multiplier: m, payout, result: "cashout", metadata: { steps: step },
    });
    setPhase("cashed");
    toast.success(`Cashed out at ${m}x! +$${payout.toFixed(4)}`);
  };

  const reset = () => { setPhase("idle"); setStep(0); setDeathStep(0); };

  if (loading || !user) return <div className="container mx-auto p-8 text-center text-muted-foreground">Loading...</div>;

  const currentMult = step > 0 ? stepMultiplier(step) : 1.0;

  return (
    <div className="container mx-auto px-4 py-6 max-w-4xl space-y-4">
      <BitBalanceBar />

      <div className="glass-strong rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-border flex items-center justify-between flex-wrap gap-2">
          <h1 className="text-2xl font-bold gradient-text">🐔 Chicken Road</h1>
          <div className="flex gap-1">
            {history.slice(0, 8).map((h, i) => (
              <span key={i} className={`px-2 py-1 rounded text-xs font-bold ${
                h.result === "cashout" ? "bg-success/20 text-success" : "bg-destructive/20 text-destructive"
              }`}>{Number(h.multiplier).toFixed(2)}x</span>
            ))}
          </div>
        </div>

        {/* Road */}
        <div className="relative bg-gradient-to-b from-primary/5 to-accent/5 p-6 overflow-x-auto">
          <div className="flex gap-2 min-w-max">
            {Array.from({ length: MAX_STEPS }).map((_, i) => {
              const lane = i + 1;
              const reached = step >= lane;
              const isCurrent = step === lane;
              const isDeath = phase === "dead" && lane === deathStep;
              return (
                <div key={i} className={`relative flex-shrink-0 w-20 h-28 rounded-lg border-2 flex flex-col items-center justify-center transition-all ${
                  isDeath ? "bg-destructive/30 border-destructive animate-pulse" :
                  reached ? "bg-success/20 border-success" :
                  "bg-secondary/40 border-border"
                }`}>
                  <div className="text-2xl">{isCurrent && phase === "playing" ? "🐔" : isDeath ? "💥" : reached ? "✅" : "🚗"}</div>
                  <div className="text-xs font-bold mt-1">{stepMultiplier(lane)}x</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-4 grid sm:grid-cols-[1fr_auto_auto_auto] gap-3 items-end">
          <div>
            <label className="text-xs text-muted-foreground">Bet (Bit) — Current: {currentMult}x</label>
            <Input type="number" step="0.01" value={bet} onChange={(e) => setBet(e.target.value)} disabled={phase === "playing"} />
          </div>
          {phase === "idle" && <Button onClick={start} className="gradient-bg text-primary-foreground glow">Start</Button>}
          {phase === "playing" && (
            <>
              <Button onClick={advance} variant="outline">Next Step ({stepMultiplier(step + 1)}x)</Button>
              <Button onClick={cashOut} disabled={step === 0} className="bg-success text-success-foreground font-bold">Cash Out</Button>
            </>
          )}
          {(phase === "dead" || phase === "cashed") && <Button onClick={reset} variant="outline" className="col-span-3">Next Round</Button>}
        </div>
      </div>
    </div>
  );
}
