import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Wallet, CheckCircle2, Clock, XCircle } from "lucide-react";

export const Route = createFileRoute("/deposit")({ component: DepositPage });

interface Deposit {
  id: string; amount_usd: number; payment_method: string; payment_account: string;
  transaction_id: string | null; status: string; admin_note: string | null; created_at: string;
}

function DepositPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [history, setHistory] = useState<Deposit[]>([]);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("bkash");
  const [account, setAccount] = useState("");
  const [txn, setTxn] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { if (!loading && !user) navigate({ to: "/auth" }); }, [loading, user, navigate]);

  const load = async () => {
    if (!user) return;
    const { data } = await supabase.from("deposits").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
    setHistory((data ?? []) as Deposit[]);
  };
  useEffect(() => { load(); }, [user]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) return toast.error("Invalid amount");
    if (!account.trim()) return toast.error("Sender account required");
    if (!file) return toast.error("Upload payment screenshot");
    if (file.size > 5 * 1024 * 1024) return toast.error("Screenshot must be under 5MB");

    setSubmitting(true);
    try {
      const ext = file.name.split(".").pop() ?? "jpg";
      const path = `${user.id}/deposit_${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("deposit-proofs").upload(path, file);
      if (upErr) throw upErr;

      const { error } = await supabase.from("deposits").insert({
        user_id: user.id, amount_usd: amt, payment_method: method,
        payment_account: account.trim(), transaction_id: txn.trim() || null,
        screenshot_url: path, status: "pending",
      });
      if (error) throw error;
      toast.success("Deposit submitted! Admin will review shortly.");
      setAmount(""); setAccount(""); setTxn(""); setFile(null);
      load();
    } catch (err) {
      toast.error((err as Error).message);
    } finally { setSubmitting(false); }
  };

  const StatusIcon = ({ s }: { s: string }) =>
    s === "approved" ? <CheckCircle2 className="h-4 w-4 text-success" /> :
    s === "rejected" ? <XCircle className="h-4 w-4 text-destructive" /> :
    <Clock className="h-4 w-4 text-warning" />;

  if (loading || !user) return <div className="container mx-auto p-8 text-center text-muted-foreground">Loading...</div>;

  return (
    <div className="container mx-auto px-4 py-8 max-w-3xl space-y-6">
      <div className="glass-strong p-6 rounded-2xl">
        <h1 className="text-3xl font-bold gradient-text flex items-center gap-2"><Wallet className="h-7 w-7" />Deposit Funds</h1>
        <p className="text-sm text-muted-foreground mt-1">Send payment to our account, then submit proof. Admin verifies manually.</p>

        <div className="mt-4 p-4 rounded-lg bg-secondary/40 border border-border text-sm space-y-1">
          <div><b>bKash / Nagad / Rocket:</b> 01XXXXXXXXX (Personal)</div>
          <div><b>USDT (TRC-20):</b> TXXXXXXXXXXXXXXXXXXXXXXX</div>
          <div className="text-xs text-muted-foreground">After sending, fill the form below with the same amount.</div>
        </div>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <Label>Amount (USD)</Label>
              <Input type="number" step="0.01" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} required />
            </div>
            <div>
              <Label>Payment Method</Label>
              <Select value={method} onValueChange={setMethod}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="bkash">bKash</SelectItem>
                  <SelectItem value="nagad">Nagad</SelectItem>
                  <SelectItem value="rocket">Rocket</SelectItem>
                  <SelectItem value="usdt">USDT (TRC-20)</SelectItem>
                  <SelectItem value="bank">Bank Transfer</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Your Sender Number / Wallet</Label>
              <Input value={account} onChange={(e) => setAccount(e.target.value)} required maxLength={100} />
            </div>
            <div>
              <Label>Transaction ID (optional)</Label>
              <Input value={txn} onChange={(e) => setTxn(e.target.value)} maxLength={100} />
            </div>
          </div>
          <div>
            <Label>Payment Screenshot (required, max 5MB)</Label>
            <Input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} required />
          </div>
          <Button type="submit" disabled={submitting} className="w-full gradient-bg text-primary-foreground glow">
            {submitting ? "Uploading..." : "Submit Deposit Request"}
          </Button>
        </form>
      </div>

      <div className="glass-strong p-6 rounded-2xl">
        <h2 className="text-xl font-bold">Deposit History</h2>
        {history.length === 0 ? (
          <p className="text-sm text-muted-foreground mt-3">No deposits yet.</p>
        ) : (
          <div className="mt-4 space-y-2">
            {history.map((d) => (
              <div key={d.id} className="p-3 rounded-lg bg-secondary/40 flex flex-wrap items-center gap-3 justify-between">
                <div className="flex items-center gap-3">
                  <StatusIcon s={d.status} />
                  <div>
                    <div className="font-bold">${Number(d.amount_usd).toFixed(2)} <span className="text-xs text-muted-foreground uppercase">{d.payment_method}</span></div>
                    <div className="text-xs text-muted-foreground">{new Date(d.created_at).toLocaleString()}</div>
                  </div>
                </div>
                <div className="text-xs">
                  <span className={`px-2 py-1 rounded-full font-bold ${
                    d.status === "approved" ? "bg-success/20 text-success" :
                    d.status === "rejected" ? "bg-destructive/20 text-destructive" :
                    "bg-warning/20 text-warning"
                  }`}>{d.status.toUpperCase()}</span>
                  {d.admin_note && <div className="text-muted-foreground mt-1 max-w-xs">{d.admin_note}</div>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
