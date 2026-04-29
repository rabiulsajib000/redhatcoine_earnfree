import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Plane, TrendingUp } from "lucide-react";
import { BitBalanceBar } from "@/components/BitBalanceBar";
import { decideAviatorCrash, getGameSettings, type GameSettings } from "@/lib/gameEngine";

export const Route = createFileRoute("/aviator")({ component: AviatorPage });

type Phase = "idle" | "flying" | "crashed" | "cashed";

function AviatorPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [bet, setBet] = useState("0.10");
  const [phase, setPhase] = useState<Phase>("idle");
  const [multiplier, setMultiplier] = useState(1.0);
  const [crashAt, setCrashAt] = useState(0);
  const [settings, setSettings] = useState<GameSettings | null>(null);
  const [history, setHistory] = useState<{ multiplier: number; result: string }[]>([]);
  const tickRef = useRef<number | null>(null);

  useEffect(() => { if (!loading && !user) navigate({ to: "/auth" }); }, [loading, user, navigate]);
  useEffect(() => { getGameSettings().then(setSettings); }, []);
  useEffect(() => {
    if (!user) return;
    supabase.from("game_rounds").select("multiplier,result").eq("user_id", user.id).eq("game", "aviator")
      .order("created_at", { ascending: false }).limit(10)
      .then(({ data }) => setHistory(data ?? []));
  }, [user, phase]);

  const stop = () => { if (tickRef.current) { cancelAnimationFrame(tickRef.current); tickRef.current = null; } };
  useEffect(() => () => stop(), []);

  const startRound = async () => {
    if (!user || !settings) return;
    if (!settings.aviator_enabled) return toast.error("Aviator is disabled by admin");
    const amt = parseFloat(bet);
    if (!amt || amt < settings.min_bet_usd) return toast.error(`Min bet $${settings.min_bet_usd}`);
    if (amt > settings.max_bet_usd) return toast.error(`Max bet $${settings.max_bet_usd}`);

    // deduct from bit_balance
    const { data: prof } = await supabase.from("profiles").select("bit_balance").eq("id", user.id).maybeSingle();
    const cur = Number(prof?.bit_balance ?? 0);
    if (cur < amt) return toast.error("Insufficient bit balance — transfer from main first");
    const { error: dErr } = await supabase.from("profiles").update({ bit_balance: cur - amt }).eq("id", user.id);
    if (dErr) return toast.error(dErr.message);

    const crash = await decideAviatorCrash(user.id, settings);
    setCrashAt(crash);
    setMultiplier(1.0);
    setPhase("flying");

    const start = performance.now();
    const loop = () => {
      const elapsed = (performance.now() - start) / 1000;
      // Multiplier curve: grows ~ exp(0.15 * t)
      const m = +Math.exp(0.18 * elapsed).toFixed(2);
      setMultiplier(m);
      if (m >= crash) {
        setPhase("crashed");
        stop();
        // log loss
        supabase.from("game_rounds").insert({
          user_id: user.id, game: "aviator", bet_amount: amt, multiplier: 0,
          payout: 0, result: "loss", crash_at: crash,
        }).then(() => {});
      } else {
        tickRef.current = requestAnimationFrame(loop);
      }
    };
    tickRef.current = requestAnimationFrame(loop);
  };

  const cashOut = async () => {
    if (phase !== "flying" || !user) return;
    stop();
    setPhase("cashed");
    const amt = parseFloat(bet);
    const payout = +(amt * multiplier).toFixed(4);
    const { data: prof } = await supabase.from("profiles").select("bit_balance").eq("id", user.id).maybeSingle();
    const cur = Number(prof?.bit_balance ?? 0);
    await supabase.from("profiles").update({ bit_balance: cur + payout }).eq("id", user.id);
    await supabase.from("game_rounds").insert({
      user_id: user.id, game: "aviator", bet_amount: amt, multiplier,
      payout, result: "cashout", cashed_out_at: multiplier, crash_at: crashAt,
    });
    toast.success(`Cashed out at ${multiplier.toFixed(2)}x! +$${payout.toFixed(4)}`);
  };

  const reset = () => { setPhase("idle"); setMultiplier(1.0); setCrashAt(0); };

  if (loading || !user) return <div className="container mx-auto p-8 text-center text-muted-foreground">Loading...</div>;

  return (
    <div className="container mx-auto px-4 py-6 max-w-4xl space-y-4">
      <BitBalanceBar />

      <div className="glass-strong rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h1 className="text-2xl font-bold gradient-text flex items-center gap-2"><Plane className="h-6 w-6" />Aviator</h1>
          <div className="flex gap-1">
            {history.slice(0, 8).map((h, i) => (
              <span key={i} className={`px-2 py-1 rounded text-xs font-bold ${
                h.result === "cashout" ? "bg-success/20 text-success" : "bg-destructive/20 text-destructive"
              }`}>{Number(h.multiplier).toFixed(2)}x</span>
            ))}
          </div>
        </div>

        {/* Game canvas */}
        <div className={`relative h-80 flex items-center justify-center overflow-hidden transition-all ${
          phase === "crashed" ? "bg-destructive/20" : "bg-gradient-to-br from-primary/10 to-accent/10"
        }`}>
          <div className="absolute inset-0 opacity-20" style={{
            backgroundImage: "repeating-linear-gradient(45deg, transparent, transparent 30px, rgba(255,255,255,0.05) 30px, rgba(255,255,255,0.05) 31px)"
          }} />
          {phase === "flying" && (
            <Plane
              className="absolute h-16 w-16 text-primary drop-shadow-[0_0_20px_rgba(139,92,246,0.8)]"
              style={{
                left: `${Math.min(80, 10 + (multiplier - 1) * 20)}%`,
                bottom: `${Math.min(80, 10 + (multiplier - 1) * 20)}%`,
                transform: "rotate(-30deg)",
              }}
            />
          )}
          <div className="text-center z-10">
            <div className={`text-7xl font-black tabular-nums ${
              phase === "crashed" ? "text-destructive" :
              phase === "cashed" ? "text-success" : "gradient-text"
            }`}>{multiplier.toFixed(2)}x</div>
            {phase === "crashed" && <div className="mt-2 text-2xl font-bold text-destructive">💥 CRASHED</div>}
            {phase === "cashed" && <div className="mt-2 text-2xl font-bold text-success">✅ CASHED OUT</div>}
            {phase === "idle" && <div className="mt-2 text-sm text-muted-foreground">Place your bet to start</div>}
          </div>
        </div>

        <div className="p-4 grid sm:grid-cols-[1fr_auto_auto] gap-3 items-end">
          <div>
            <label className="text-xs text-muted-foreground">Bet (Bit Balance)</label>
            <Input type="number" step="0.01" value={bet} onChange={(e) => setBet(e.target.value)} disabled={phase === "flying"} />
          </div>
          {phase === "idle" && <Button onClick={startRound} className="gradient-bg text-primary-foreground glow"><TrendingUp className="h-4 w-4 mr-1" />Bet</Button>}
          {phase === "flying" && <Button onClick={cashOut} className="bg-success text-success-foreground font-bold animate-pulse">Cash Out @ {multiplier.toFixed(2)}x</Button>}
          {(phase === "crashed" || phase === "cashed") && <Button onClick={reset} variant="outline">Next Round</Button>}
        </div>
      </div>
    </div>
  );
}
