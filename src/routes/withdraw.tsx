import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export const Route = createFileRoute("/withdraw")({
  component: WithdrawPage,
});

interface Method { id: string; name: string; code: string; min_amount_usd: number; instructions: string | null; }
interface WD { id: string; amount_usd: number; method: string; account_number: string; status: string; created_at: string; }

function WithdrawPage() {
  const { user, loading } = useAuth();
  const { format, minWithdrawalUsd, kycRequiredForWithdrawal } = useSettings();
  const navigate = useNavigate();
  const [methods, setMethods] = useState<Method[]>([]);
  const [history, setHistory] = useState<WD[]>([]);
  const [balance, setBalance] = useState(0);
  const [kycStatus, setKycStatus] = useState<string>("none");
  const [methodCode, setMethodCode] = useState("");
  const [amount, setAmount] = useState("");
  const [account, setAccount] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  const load = async () => {
    const { data: m } = await supabase.from("payment_methods").select("*").eq("is_active", true);
    setMethods((m ?? []) as Method[]);
    if (!user) return;
    const { data: p } = await supabase.from("profiles").select("balance_usd,kyc_status").eq("id", user.id).maybeSingle();
    if (p) {
      setBalance(Number(p.balance_usd));
      setKycStatus((p as { kyc_status?: string }).kyc_status ?? "none");
    }
    const { data: h } = await supabase.from("withdrawals").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(10);
    setHistory((h ?? []) as WD[]);
  };
  useEffect(() => { load(); }, [user]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const amt = parseFloat(amount);
    if (isNaN(amt) || amt <= 0) return toast.error("Invalid amount");
    if (amt < minWithdrawalUsd) return toast.error(`Min withdrawal is ${format(minWithdrawalUsd)}`);
    if (amt > balance) return toast.error("Insufficient balance");
    if (!methodCode || !account.trim()) return toast.error("Method and account required");
    if (kycRequiredForWithdrawal && kycStatus !== "approved") {
      return toast.error("Please complete KYC verification before withdrawing");
    }

    setSubmitting(true);
    const { error: e1 } = await supabase.from("withdrawals").insert({
      user_id: user.id, amount_usd: amt, method: methodCode, account_number: account.trim(),
    });
    if (e1) { setSubmitting(false); return toast.error(e1.message); }
    // hold balance immediately
    await supabase.from("profiles").update({ balance_usd: balance - amt }).eq("id", user.id);
    await supabase.from("notifications").insert({ user_id: user.id, title: "Withdrawal submitted", body: `${format(amt)} via ${methodCode} — pending review`, type: "info" });
    toast.success("Withdrawal request submitted!");
    setAmount(""); setAccount("");
    setSubmitting(false);
    load();
  };

  if (loading || !user) return <div className="container mx-auto p-8 text-center text-muted-foreground">Loading...</div>;

  return (
    <div className="container mx-auto px-4 py-8 grid lg:grid-cols-2 gap-6">
      <div className="glass-strong p-6 rounded-2xl">
        <h1 className="text-2xl font-bold mb-1">Withdraw Earnings</h1>
        <p className="text-sm text-muted-foreground">Available: <span className="gradient-text font-bold">{format(balance)}</span></p>

        {kycRequiredForWithdrawal && kycStatus !== "approved" && (
          <div className="mt-4 p-3 rounded-lg bg-warning/10 border border-warning/30 text-sm">
            ⚠️ KYC verification required. <a href="/profile" className="underline gradient-text font-bold">Verify your identity →</a>
          </div>
        )}

        <form onSubmit={submit} className="space-y-4 mt-6">
          <div>
            <Label>Payment Method</Label>
            <Select value={methodCode} onValueChange={setMethodCode}>
              <SelectTrigger><SelectValue placeholder="Select method" /></SelectTrigger>
              <SelectContent>
                {methods.map((m) => <SelectItem key={m.id} value={m.code}>{m.name} (min {format(m.min_amount_usd)})</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Amount (USD)</Label>
            <Input type="number" step="0.01" min={minWithdrawalUsd} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={String(minWithdrawalUsd)} />
          </div>
          <div>
            <Label>Account Number / Email</Label>
            <Input value={account} onChange={(e) => setAccount(e.target.value)} placeholder="01XXXXXXXXX or your@email.com" />
          </div>
          <Button type="submit" disabled={submitting} className="w-full gradient-bg text-primary-foreground glow">
            {submitting ? "Submitting..." : "Request Withdrawal"}
          </Button>
        </form>
      </div>

      <div className="glass p-6 rounded-2xl">
        <h2 className="font-bold text-lg mb-4">Withdrawal History</h2>
        {history.length === 0 && <p className="text-sm text-muted-foreground">No withdrawals yet.</p>}
        <div className="space-y-3">
          {history.map((h) => (
            <div key={h.id} className="flex justify-between items-center p-3 rounded-lg bg-secondary/50">
              <div>
                <div className="font-bold">{format(h.amount_usd)}</div>
                <div className="text-xs text-muted-foreground">{h.method} · {new Date(h.created_at).toLocaleDateString()}</div>
              </div>
              <span className={`text-xs px-2 py-1 rounded-full font-bold ${
                h.status === "approved" || h.status === "paid" ? "bg-success/20 text-success" :
                h.status === "rejected" ? "bg-destructive/20 text-destructive" :
                "bg-warning/20 text-warning"
              }`}>{h.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
