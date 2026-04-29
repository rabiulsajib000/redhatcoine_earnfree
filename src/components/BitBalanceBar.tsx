import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Wallet, ArrowRightLeft } from "lucide-react";
import { toast } from "sonner";

/**
 * Shows main and bit balances + lets user transfer between them.
 * Used on game pages.
 */
export function BitBalanceBar() {
  const { user } = useAuth();
  const [main, setMain] = useState(0);
  const [bit, setBit] = useState(0);
  const [transferAmt, setTransferAmt] = useState("");
  const [direction, setDirection] = useState<"to_bit" | "to_main">("to_bit");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    if (!user) return;
    const { data } = await supabase.from("profiles").select("balance_usd,bit_balance").eq("id", user.id).maybeSingle();
    if (data) { setMain(Number(data.balance_usd)); setBit(Number(data.bit_balance ?? 0)); }
  };
  useEffect(() => { load(); }, [user]);
  useEffect(() => {
    if (!user) return;
    const ch = supabase.channel(`bit_${user.id}`).on("postgres_changes",
      { event: "UPDATE", schema: "public", table: "profiles", filter: `id=eq.${user.id}` },
      (p) => { const n = p.new as { balance_usd: number; bit_balance: number }; setMain(Number(n.balance_usd)); setBit(Number(n.bit_balance ?? 0)); }
    ).subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user]);

  const transfer = async () => {
    if (!user) return;
    const amt = parseFloat(transferAmt);
    if (!amt || amt <= 0) return toast.error("Enter amount");
    const fromMain = direction === "to_bit";
    if (fromMain && amt > main) return toast.error("Insufficient main balance");
    if (!fromMain && amt > bit) return toast.error("Insufficient bit balance");
    setBusy(true);
    const newMain = fromMain ? main - amt : main + amt;
    const newBit = fromMain ? bit + amt : bit - amt;
    const { error } = await supabase.from("profiles").update({ balance_usd: newMain, bit_balance: newBit }).eq("id", user.id);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success(`Transferred $${amt.toFixed(2)}`);
    setTransferAmt("");
  };

  return (
    <div className="glass-strong p-4 rounded-2xl flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-secondary/40">
        <Wallet className="h-4 w-4 text-primary" />
        <div><div className="text-xs text-muted-foreground">Main</div><div className="font-bold">${main.toFixed(4)}</div></div>
      </div>
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-accent/20">
        <Wallet className="h-4 w-4 text-accent" />
        <div><div className="text-xs text-muted-foreground">Bit (Game)</div><div className="font-bold">${bit.toFixed(4)}</div></div>
      </div>
      <div className="flex flex-1 items-center gap-2 min-w-[260px]">
        <select value={direction} onChange={(e) => setDirection(e.target.value as "to_bit" | "to_main")}
          className="bg-secondary text-foreground text-xs rounded-md px-2 py-2 border border-border">
          <option value="to_bit">Main → Bit</option>
          <option value="to_main">Bit → Main</option>
        </select>
        <Input type="number" step="0.01" placeholder="Amount" value={transferAmt} onChange={(e) => setTransferAmt(e.target.value)} className="flex-1 max-w-[140px]" />
        <Button onClick={transfer} disabled={busy} size="sm" className="gradient-bg text-primary-foreground">
          <ArrowRightLeft className="h-4 w-4 mr-1" />Transfer
        </Button>
      </div>
    </div>
  );
}
