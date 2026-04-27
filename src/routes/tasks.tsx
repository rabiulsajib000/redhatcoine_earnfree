import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Play, CheckCircle2, Lock, Timer } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { AdSlot } from "@/components/AdSlot";

export const Route = createFileRoute("/tasks")({
  component: Tasks,
});

interface Task {
  id: string;
  title: string;
  description: string | null;
  reward_usd: number;
  duration_seconds: number;
  daily_limit: number;
}

function Tasks() {
  const { user, loading } = useAuth();
  const { format } = useSettings();
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [completionCounts, setCompletionCounts] = useState<Record<string, number>>({});
  const [active, setActive] = useState<Task | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [phase, setPhase] = useState<"watching" | "ready" | "claimed">("watching");

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  const load = async () => {
    const { data: t } = await supabase.from("tasks").select("*").eq("is_active", true).order("reward_usd", { ascending: false });
    setTasks((t ?? []) as Task[]);
    if (!user) return;
    const today = new Date(); today.setHours(0,0,0,0);
    const { data: c } = await supabase.from("task_completions").select("task_id").eq("user_id", user.id).gte("completed_at", today.toISOString());
    const counts: Record<string, number> = {};
    (c ?? []).forEach((row) => { counts[row.task_id] = (counts[row.task_id] ?? 0) + 1; });
    setCompletionCounts(counts);
  };

  useEffect(() => { load(); }, [user]);

  const startTask = (t: Task) => {
    setActive(t);
    setSeconds(t.duration_seconds);
    setPhase("watching");
  };

  useEffect(() => {
    if (!active || phase !== "watching") return;
    if (seconds <= 0) { setPhase("ready"); return; }
    const i = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(i);
  }, [active, phase, seconds]);

  const claim = async () => {
    if (!active || !user || phase !== "ready") return;
    const { error: e1 } = await supabase.from("task_completions").insert({ user_id: user.id, task_id: active.id, reward_usd: active.reward_usd });
    if (e1) return toast.error(e1.message);
    const { data: prof } = await supabase.from("profiles").select("balance_usd,total_earned").eq("id", user.id).maybeSingle();
    if (prof) {
      await supabase.from("profiles").update({
        balance_usd: Number(prof.balance_usd) + active.reward_usd,
        total_earned: Number(prof.total_earned) + active.reward_usd,
      }).eq("id", user.id);
    }
    await supabase.from("notifications").insert({ user_id: user.id, title: "Task reward claimed", body: `+${format(active.reward_usd)} for "${active.title}"`, type: "success" });
    toast.success(`+${format(active.reward_usd)} added!`);
    setPhase("claimed");
    setTimeout(() => { setActive(null); load(); }, 1200);
  };

  if (loading || !user) return <div className="container mx-auto p-8 text-center text-muted-foreground">Loading...</div>;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Task Center</h1>
        <p className="text-muted-foreground text-sm">Complete ad-watching tasks to earn rewards</p>
      </div>

      <AdSlot type="task" className="mb-6" />

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {tasks.map((t) => {
          const done = completionCounts[t.id] ?? 0;
          const remaining = t.daily_limit - done;
          const locked = remaining <= 0;
          return (
            <div key={t.id} className="glass p-5 rounded-2xl flex flex-col">
              <div className="flex justify-between items-start mb-3">
                <div className="h-10 w-10 rounded-lg gradient-bg flex items-center justify-center">
                  <Play className="h-5 w-5 text-primary-foreground" />
                </div>
                <span className="text-xs px-2 py-1 rounded-full bg-success/20 text-success font-bold">+{format(t.reward_usd)}</span>
              </div>
              <h3 className="font-bold">{t.title}</h3>
              <p className="text-xs text-muted-foreground mt-1 flex-1">{t.description}</p>
              <div className="flex items-center gap-3 text-xs text-muted-foreground mt-3">
                <span className="flex items-center gap-1"><Timer className="h-3 w-3" />{t.duration_seconds}s</span>
                <span>{remaining}/{t.daily_limit} left today</span>
              </div>
              <Button
                onClick={() => startTask(t)}
                disabled={locked}
                className="mt-4 gradient-bg text-primary-foreground glow disabled:opacity-50 disabled:bg-none disabled:bg-secondary"
              >
                {locked ? <><Lock className="h-4 w-4 mr-2" />Limit reached</> : "Start Task"}
              </Button>
            </div>
          );
        })}
        {tasks.length === 0 && <p className="text-muted-foreground col-span-full text-center py-12">No tasks available right now.</p>}
      </div>

      <Dialog open={!!active} onOpenChange={(o) => { if (!o) setActive(null); }}>
        <DialogContent className="glass-strong max-w-lg">
          <DialogHeader><DialogTitle>{active?.title}</DialogTitle></DialogHeader>
          {active && (
            <div className="space-y-4">
              <AdSlot type="task" />
              {phase === "watching" && (
                <div className="text-center">
                  <div className="text-6xl font-black gradient-text font-mono">{seconds}s</div>
                  <p className="text-sm text-muted-foreground mt-2">Stay on this page to earn your reward</p>
                </div>
              )}
              {phase === "ready" && (
                <div className="text-center">
                  <CheckCircle2 className="h-16 w-16 text-success mx-auto" />
                  <p className="font-bold mt-2">Ad complete!</p>
                  <Button onClick={claim} size="lg" className="mt-4 gradient-bg text-primary-foreground glow">
                    Claim {format(active.reward_usd)}
                  </Button>
                </div>
              )}
              {phase === "claimed" && (
                <div className="text-center text-success">
                  <CheckCircle2 className="h-16 w-16 mx-auto animate-pulse-glow" />
                  <p className="font-bold mt-2">Reward added!</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
