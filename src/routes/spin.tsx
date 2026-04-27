import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { AdSlot } from "@/components/AdSlot";
import { Sparkles } from "lucide-react";

export const Route = createFileRoute("/spin")({
  component: SpinPage,
});

const PRIZES = [0.005, 0.01, 0.02, 0.005, 0.03, 0.01, 0.05, 0.005];

function SpinPage() {
  const { user, loading } = useAuth();
  const { format, dailySpinLimit, spinMaxUsd } = useSettings();
  const navigate = useNavigate();

  const [spinsToday, setSpinsToday] = useState(0);
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [showAd, setShowAd] = useState(false);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  const load = async () => {
    if (!user) return;
    const today = new Date(); today.setHours(0,0,0,0);
    const { count } = await supabase.from("spin_results").select("*", { count: "exact", head: true })
      .eq("user_id", user.id).gte("spun_at", today.toISOString());
    setSpinsToday(count ?? 0);
  };
  useEffect(() => { load(); }, [user]);

  const spin = async () => {
    if (!user || spinning) return;
    if (spinsToday >= dailySpinLimit) return toast.error("Daily spin limit reached");
    setSpinning(true);
    setShowAd(true);

    const idx = Math.floor(Math.random() * PRIZES.length);
    const prize = PRIZES[idx];
    const segDeg = 360 / PRIZES.length;
    const final = 360 * 6 + (360 - idx * segDeg - segDeg / 2);
    setAngle((prev) => prev + final);

    setTimeout(async () => {
      await supabase.from("spin_results").insert({ user_id: user.id, reward_usd: prize });
      const { data: prof } = await supabase.from("profiles").select("balance_usd,total_earned").eq("id", user.id).maybeSingle();
      if (prof) {
        await supabase.from("profiles").update({
          balance_usd: Number(prof.balance_usd) + prize,
          total_earned: Number(prof.total_earned) + prize,
        }).eq("id", user.id);
      }
      await supabase.from("notifications").insert({ user_id: user.id, title: "Spin reward", body: `+${format(prize)} from Spin & Earn`, type: "success" });
      toast.success(`You won ${format(prize)}!`);
      setSpinning(false);
      setShowAd(false);
      load();
    }, 4500);
  };

  if (loading || !user) return <div className="container mx-auto p-8 text-center text-muted-foreground">Loading...</div>;

  const segDeg = 360 / PRIZES.length;
  const remaining = dailySpinLimit - spinsToday;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="text-center mb-6">
        <h1 className="text-3xl font-bold flex items-center justify-center gap-2"><Sparkles className="h-7 w-7 text-primary" />Spin & Earn</h1>
        <p className="text-muted-foreground text-sm">Win up to {format(spinMaxUsd)} per spin · {remaining}/{dailySpinLimit} left today</p>
      </div>

      <div className="max-w-md mx-auto glass-strong rounded-3xl p-8">
        <div className="relative w-72 h-72 mx-auto">
          {/* Pointer */}
          <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 w-0 h-0 border-l-[14px] border-l-transparent border-r-[14px] border-r-transparent border-t-[24px] border-t-primary glow" />
          {/* Wheel */}
          <div
            className="w-full h-full rounded-full glow border-4 border-primary/40 relative overflow-hidden transition-transform ease-out"
            style={{ transform: `rotate(${angle}deg)`, transitionDuration: spinning ? "4500ms" : "0ms" }}
          >
            {PRIZES.map((p, i) => {
              const colors = ["oklch(0.7 0.22 280)", "oklch(0.7 0.22 240)", "oklch(0.65 0.25 320)", "oklch(0.7 0.2 200)"];
              return (
                <div
                  key={i}
                  className="absolute inset-0"
                  style={{
                    clipPath: `polygon(50% 50%, ${50 + 50 * Math.cos((i * segDeg - 90) * Math.PI / 180)}% ${50 + 50 * Math.sin((i * segDeg - 90) * Math.PI / 180)}%, ${50 + 50 * Math.cos(((i + 1) * segDeg - 90) * Math.PI / 180)}% ${50 + 50 * Math.sin(((i + 1) * segDeg - 90) * Math.PI / 180)}%)`,
                    background: colors[i % colors.length],
                  }}
                >
                  <div
                    className="absolute font-bold text-primary-foreground text-sm"
                    style={{
                      top: "20%", left: "50%",
                      transform: `translate(-50%, 0) rotate(${i * segDeg + segDeg / 2}deg)`,
                      transformOrigin: "center 130%",
                    }}
                  >
                    ${p.toFixed(3)}
                  </div>
                </div>
              );
            })}
          </div>
          {/* Hub */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-16 w-16 rounded-full gradient-bg flex items-center justify-center font-black text-primary-foreground glow">
            SPIN
          </div>
        </div>

        <Button onClick={spin} disabled={spinning || remaining <= 0} size="lg" className="w-full mt-6 gradient-bg text-primary-foreground glow h-12 text-base">
          {spinning ? "Spinning..." : remaining <= 0 ? "Limit reached" : "Spin Now"}
        </Button>
      </div>

      {showAd && (
        <div className="max-w-md mx-auto mt-6">
          <AdSlot type="spin" />
        </div>
      )}
    </div>
  );
}
