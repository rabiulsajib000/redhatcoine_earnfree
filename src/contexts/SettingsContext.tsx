import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

export type Currency = "USD" | "BDT";

interface SettingsValue {
  bdtPerUsd: number;
  dailyTaskLimit: number;
  dailySpinLimit: number;
  dailyBonusUsd: number;
  spinMinUsd: number;
  spinMaxUsd: number;
  minWithdrawalUsd: number;
  referralBonusUsd: number;
  maintenanceMode: boolean;
  siteName: string;
  allowedCountries: string[];
  geoRestrictionEnabled: boolean;
  blockVpn: boolean;
  kycRequiredForWithdrawal: boolean;
  currency: Currency;
  setCurrency: (c: Currency) => void;
  format: (usd: number) => string;
  reload: () => Promise<void>;
}

const SettingsContext = createContext<SettingsValue | undefined>(undefined);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [bdtPerUsd, setBdtPerUsd] = useState(117.5);
  const [dailyTaskLimit, setDailyTaskLimit] = useState(3);
  const [dailySpinLimit, setDailySpinLimit] = useState(3);
  const [dailyBonusUsd, setDailyBonusUsd] = useState(0.02);
  const [spinMinUsd, setSpinMinUsd] = useState(0.005);
  const [spinMaxUsd, setSpinMaxUsd] = useState(0.05);
  const [minWithdrawalUsd, setMinWithdrawalUsd] = useState(5);
  const [referralBonusUsd, setReferralBonusUsd] = useState(0.1);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [siteName, setSiteName] = useState("EarnHub");
  const [allowedCountries, setAllowedCountries] = useState<string[]>(["US", "GB", "IN", "BD"]);
  const [geoRestrictionEnabled, setGeoRestrictionEnabled] = useState(false);
  const [blockVpn, setBlockVpn] = useState(false);
  const [kycRequiredForWithdrawal, setKycRequiredForWithdrawal] = useState(false);
  const [currency, setCurrencyState] = useState<Currency>(
    typeof window !== "undefined" ? ((localStorage.getItem("currency") as Currency) ?? "USD") : "USD"
  );

  const setCurrency = (c: Currency) => {
    setCurrencyState(c);
    if (typeof window !== "undefined") localStorage.setItem("currency", c);
  };

  const reload = async () => {
    const { data } = await supabase.from("platform_settings").select("*").eq("id", 1).maybeSingle();
    if (data) {
      setBdtPerUsd(Number(data.bdt_per_usd));
      setDailyTaskLimit(data.daily_task_limit);
      setDailySpinLimit(data.daily_spin_limit);
      setDailyBonusUsd(Number(data.daily_bonus_usd));
      setSpinMinUsd(Number(data.spin_min_usd));
      setSpinMaxUsd(Number(data.spin_max_usd));
      setMinWithdrawalUsd(Number(data.min_withdrawal_usd));
      setReferralBonusUsd(Number(data.referral_bonus_usd));
      setMaintenanceMode(data.maintenance_mode);
      setSiteName(data.site_name);
      const d = data as typeof data & {
        allowed_countries?: string[];
        geo_restriction_enabled?: boolean;
        block_vpn?: boolean;
        kyc_required_for_withdrawal?: boolean;
      };
      if (d.allowed_countries) setAllowedCountries(d.allowed_countries);
      setGeoRestrictionEnabled(!!d.geo_restriction_enabled);
      setBlockVpn(!!d.block_vpn);
      setKycRequiredForWithdrawal(!!d.kyc_required_for_withdrawal);
    }
  };

  useEffect(() => {
    reload();
  }, []);

  const format = (usd: number) => {
    if (currency === "BDT") {
      return `৳${(usd * bdtPerUsd).toFixed(2)}`;
    }
    return `$${usd.toFixed(4)}`;
  };

  return (
    <SettingsContext.Provider
      value={{
        bdtPerUsd, dailyTaskLimit, dailySpinLimit, dailyBonusUsd,
        spinMinUsd, spinMaxUsd, minWithdrawalUsd, referralBonusUsd,
        maintenanceMode, siteName, allowedCountries, geoRestrictionEnabled,
        blockVpn, kycRequiredForWithdrawal,
        currency, setCurrency, format, reload,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used within SettingsProvider");
  return ctx;
}
