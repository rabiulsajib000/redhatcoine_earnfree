import { useEffect, useState, type ReactNode } from "react";
import { useSettings } from "@/contexts/SettingsContext";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

interface GeoInfo { country: string; ip: string; isVpn: boolean }

export function GeoGate({ children }: { children: ReactNode }) {
  const { user, isStaff } = useAuth();
  const { allowedCountries, geoRestrictionEnabled, blockVpn } = useSettings();
  const [geo, setGeo] = useState<GeoInfo | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    fetch("/api/geo")
      .then((r) => r.json())
      .then((d: GeoInfo) => {
        setGeo(d);
        setChecked(true);
        // persist country onto profile (best-effort)
        if (user && d.country && d.country !== "XX") {
          supabase.from("profiles").update({ country: d.country, ip_address: d.ip }).eq("id", user.id);
        }
      })
      .catch(() => setChecked(true));
  }, [user]);

  if (!checked) return <>{children}</>;
  if (isStaff) return <>{children}</>; // admins always allowed

  if (geoRestrictionEnabled && geo && geo.country !== "XX" && !allowedCountries.includes(geo.country)) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="glass-strong p-10 rounded-2xl text-center max-w-md">
          <div className="h-16 w-16 mx-auto rounded-full bg-destructive/30 flex items-center justify-center text-3xl mb-4">🌍</div>
          <h1 className="text-2xl font-bold gradient-text">Region Not Available</h1>
          <p className="text-muted-foreground mt-2">
            This service is not available in your country ({geo.country}). Allowed regions: {allowedCountries.join(", ")}.
          </p>
        </div>
      </div>
    );
  }

  if (blockVpn && geo?.isVpn) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="glass-strong p-10 rounded-2xl text-center max-w-md">
          <div className="h-16 w-16 mx-auto rounded-full bg-destructive/30 flex items-center justify-center text-3xl mb-4">🚫</div>
          <h1 className="text-2xl font-bold gradient-text">VPN / Proxy Detected</h1>
          <p className="text-muted-foreground mt-2">
            Please disable your VPN or proxy to use this service. This is required to prevent fraud.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
