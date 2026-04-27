import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Crown, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export const Route = createFileRoute("/owner")({
  component: OwnerPanel,
});

function OwnerPanel() {
  const { user, isOwner, loading, refreshRoles } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState<{ id: string; email: string | null; display_name: string | null; balance_usd: number }[]>([]);
  const [logs, setLogs] = useState<{ id: string; action: string; created_at: string; details: unknown }[]>([]);
  const [resetUserId, setResetUserId] = useState("");
  const [resetAmount, setResetAmount] = useState("0");
  const [grantRole, setGrantRole] = useState({ user_id: "", role: "admin" });

  useEffect(() => {
    if (loading) return;
    if (!user) navigate({ to: "/auth" });
    else if (!isOwner) navigate({ to: "/dashboard" });
  }, [user, isOwner, loading, navigate]);

  const load = async () => {
    const { data: us } = await supabase.from("profiles").select("id,email,display_name,balance_usd").order("created_at", { ascending: false }).limit(100);
    setUsers(us ?? []);
    const { data: ls } = await supabase.from("activity_logs").select("*").order("created_at", { ascending: false }).limit(50);
    setLogs(ls ?? []);
  };
  useEffect(() => { if (isOwner) load(); }, [isOwner]);

  const claimOwnership = async () => {
    if (!user) return;
    // Only allowed if no owner exists yet
    const { count } = await supabase.from("user_roles").select("*", { count: "exact", head: true }).eq("role", "owner");
    if ((count ?? 0) > 0) return toast.error("An owner already exists");
    const { error } = await supabase.from("user_roles").insert({ user_id: user.id, role: "owner" });
    if (error) return toast.error(error.message);
    toast.success("You are now the owner!");
    await refreshRoles();
  };

  const resetBalance = async () => {
    if (!resetUserId) return;
    const amt = parseFloat(resetAmount);
    if (isNaN(amt)) return toast.error("Invalid amount");
    await supabase.from("profiles").update({ balance_usd: amt }).eq("id", resetUserId);
    await supabase.from("activity_logs").insert({ user_id: user!.id, action: "reset_balance", details: { target: resetUserId, amount: amt } });
    toast.success("Balance reset");
    load();
  };

  const grantRoleFn = async () => {
    if (!grantRole.user_id) return;
    const { error } = await supabase.from("user_roles").insert({ user_id: grantRole.user_id, role: grantRole.role as "user" | "admin" | "owner" });
    if (error) return toast.error(error.message);
    await supabase.from("activity_logs").insert({ user_id: user!.id, action: "grant_role", details: grantRole });
    toast.success(`Role ${grantRole.role} granted`);
    load();
  };

  // Special bootstrap: if no owner yet, show claim screen
  if (loading) return <div className="container mx-auto p-8 text-muted-foreground">Loading...</div>;
  if (!user) return null;
  if (!isOwner) {
    return (
      <div className="container mx-auto px-4 py-16 max-w-md">
        <div className="glass-strong p-8 rounded-2xl text-center">
          <Crown className="h-16 w-16 mx-auto text-primary mb-4 animate-pulse-glow" />
          <h1 className="text-2xl font-bold gradient-text">Claim Ownership</h1>
          <p className="text-muted-foreground text-sm mt-2">If no owner has been set up yet, you can claim ownership of this platform.</p>
          <Button onClick={claimOwnership} className="mt-6 gradient-bg text-primary-foreground glow w-full">Become Owner</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2"><Crown className="h-7 w-7 text-primary" />Owner Control Center</h1>
        <p className="text-muted-foreground text-sm">Full system override · use with care</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="glass-strong p-6 rounded-2xl space-y-3">
          <h3 className="font-bold flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" />Grant role</h3>
          <Label>User</Label>
          <Select value={grantRole.user_id} onValueChange={(v) => setGrantRole({ ...grantRole, user_id: v })}>
            <SelectTrigger><SelectValue placeholder="Select user" /></SelectTrigger>
            <SelectContent>
              {users.map((u) => <SelectItem key={u.id} value={u.id}>{u.display_name ?? u.email ?? u.id.slice(0, 8)}</SelectItem>)}
            </SelectContent>
          </Select>
          <Label>Role</Label>
          <Select value={grantRole.role} onValueChange={(v) => setGrantRole({ ...grantRole, role: v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="admin">Admin</SelectItem>
              <SelectItem value="owner">Owner</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={grantRoleFn} className="gradient-bg text-primary-foreground w-full">Grant</Button>
        </div>

        <div className="glass-strong p-6 rounded-2xl space-y-3">
          <h3 className="font-bold">Reset user balance</h3>
          <Label>User</Label>
          <Select value={resetUserId} onValueChange={setResetUserId}>
            <SelectTrigger><SelectValue placeholder="Select user" /></SelectTrigger>
            <SelectContent>
              {users.map((u) => <SelectItem key={u.id} value={u.id}>{u.display_name ?? u.email ?? u.id.slice(0, 8)} (${Number(u.balance_usd).toFixed(2)})</SelectItem>)}
            </SelectContent>
          </Select>
          <Label>New balance USD</Label>
          <Input type="number" step="0.01" value={resetAmount} onChange={(e) => setResetAmount(e.target.value)} />
          <Button onClick={resetBalance} variant="destructive" className="w-full">Reset Balance</Button>
        </div>
      </div>

      <div className="glass p-6 rounded-2xl">
        <h3 className="font-bold mb-3">Activity Logs</h3>
        <div className="space-y-2">
          {logs.map((l) => (
            <div key={l.id} className="text-sm p-3 rounded-lg bg-secondary/40 flex justify-between">
              <span><span className="font-mono text-primary">{l.action}</span> · {JSON.stringify(l.details)}</span>
              <span className="text-xs text-muted-foreground">{new Date(l.created_at).toLocaleString()}</span>
            </div>
          ))}
          {logs.length === 0 && <p className="text-sm text-muted-foreground">No logs yet.</p>}
        </div>
      </div>
    </div>
  );
}
