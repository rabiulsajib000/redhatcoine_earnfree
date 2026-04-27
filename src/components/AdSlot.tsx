import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

interface AdSlotProps {
  type: "header" | "footer" | "sidebar" | "popup" | "task" | "blog" | "spin";
  className?: string;
}

/** Renders the highest-priority active ad for a slot type. */
export function AdSlot({ type, className }: AdSlotProps) {
  const [code, setCode] = useState<string | null>(null);
  const [name, setName] = useState<string>("");

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from("ad_slots")
        .select("name,ad_code,id")
        .eq("slot_type", type)
        .eq("is_active", true)
        .order("priority", { ascending: false })
        .limit(5);
      if (data && data.length > 0) {
        // Random rotation among top-priority active ads
        const pick = data[Math.floor(Math.random() * data.length)];
        setCode(pick.ad_code);
        setName(pick.name);
        // Track impression (best-effort)
        await supabase.rpc as never; // skip RPC; do raw update instead
        await supabase.from("ad_slots").update({ impressions: (data[0] as { id: string } & { impressions?: number }).impressions ?? 0 }).eq("id", pick.id);
      }
    };
    load();
  }, [type]);

  if (!code) {
    return (
      <div className={`glass border border-dashed border-border rounded-lg p-6 text-center text-xs text-muted-foreground ${className ?? ""}`}>
        Ad slot: <span className="capitalize">{type}</span> — admin can configure in Ad Manager
      </div>
    );
  }

  return (
    <div className={`ad-slot ${className ?? ""}`} aria-label={`Ad: ${name}`}>
      <div dangerouslySetInnerHTML={{ __html: code }} />
    </div>
  );
}
