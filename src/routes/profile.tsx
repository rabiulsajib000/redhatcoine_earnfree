import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Shield, CheckCircle2, Clock, XCircle, Globe } from "lucide-react";

export const Route = createFileRoute("/profile")({
  component: ProfilePage,
  head: () => ({
    meta: [
      { title: "My Profile & KYC Verification — EarnHub" },
      { name: "description", content: "Manage your EarnHub profile, complete KYC verification, and track your earnings." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

interface Profile {
  id: string;
  email: string | null;
  display_name: string | null;
  country: string | null;
  kyc_status: string;
  balance_usd: number;
  total_earned: number;
  referral_code: string;
}

interface KycSubmission {
  id: string;
  full_name: string;
  country: string;
  id_type: string;
  status: string;
  admin_note: string | null;
  submitted_at: string;
  id_document_url: string;
  selfie_url: string;
}

const COUNTRIES = [
  { code: "US", name: "United States" },
  { code: "GB", name: "United Kingdom" },
  { code: "IN", name: "India" },
  { code: "BD", name: "Bangladesh" },
  { code: "PK", name: "Pakistan" },
  { code: "CA", name: "Canada" },
  { code: "AU", name: "Australia" },
];

function ProfilePage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [kyc, setKyc] = useState<KycSubmission | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // KYC form
  const [fullName, setFullName] = useState("");
  const [country, setCountry] = useState("US");
  const [idType, setIdType] = useState("national_id");
  const [idFile, setIdFile] = useState<File | null>(null);
  const [selfieFile, setSelfieFile] = useState<File | null>(null);
  const [submittingKyc, setSubmittingKyc] = useState(false);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  const load = async () => {
    if (!user) return;
    const { data: p } = await supabase
      .from("profiles")
      .select("id,email,display_name,country,kyc_status,balance_usd,total_earned,referral_code")
      .eq("id", user.id)
      .maybeSingle();
    if (p) {
      setProfile(p as Profile);
      setDisplayName(p.display_name ?? "");
    }
    const { data: k } = await supabase
      .from("kyc_submissions")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();
    if (k) {
      setKyc(k as KycSubmission);
      setFullName(k.full_name);
      setCountry(k.country);
      setIdType(k.id_type);
    }
  };
  useEffect(() => { load(); }, [user]);

  const saveProfile = async () => {
    if (!user) return;
    setSavingProfile(true);
    const { error } = await supabase.from("profiles").update({ display_name: displayName }).eq("id", user.id);
    setSavingProfile(false);
    if (error) return toast.error(error.message);
    toast.success("Profile updated");
    load();
  };

  const uploadFile = async (file: File, kind: "id" | "selfie"): Promise<string> => {
    const ext = file.name.split(".").pop() ?? "jpg";
    const path = `${user!.id}/${kind}_${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("kyc-documents").upload(path, file, { upsert: true });
    if (error) throw error;
    return path;
  };

  const submitKyc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!fullName.trim()) return toast.error("Full name required");
    if (!idFile || !selfieFile) return toast.error("Upload both ID and selfie");
    if (idFile.size > 5 * 1024 * 1024 || selfieFile.size > 5 * 1024 * 1024) return toast.error("Files must be under 5MB");

    setSubmittingKyc(true);
    try {
      const idPath = await uploadFile(idFile, "id");
      const selfiePath = await uploadFile(selfieFile, "selfie");
      const payload = {
        user_id: user.id,
        full_name: fullName.trim(),
        country,
        id_type: idType,
        id_document_url: idPath,
        selfie_url: selfiePath,
        status: "pending",
        admin_note: null,
      };
      const { error } = await supabase.from("kyc_submissions").upsert(payload, { onConflict: "user_id" });
      if (error) throw error;
      await supabase.from("profiles").update({ kyc_status: "pending" }).eq("id", user.id);
      toast.success("KYC submitted! Admin will review shortly.");
      setIdFile(null);
      setSelfieFile(null);
      load();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSubmittingKyc(false);
    }
  };

  if (loading || !user || !profile) return <div className="container mx-auto p-8 text-center text-muted-foreground">Loading...</div>;

  const status = kyc?.status ?? profile.kyc_status ?? "none";
  const StatusBadge = () => {
    if (status === "approved") return <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-success/20 text-success text-xs font-bold"><CheckCircle2 className="h-3 w-3" />Verified</span>;
    if (status === "pending") return <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-warning/20 text-warning text-xs font-bold"><Clock className="h-3 w-3" />Pending Review</span>;
    if (status === "rejected") return <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-destructive/20 text-destructive text-xs font-bold"><XCircle className="h-3 w-3" />Rejected</span>;
    return <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-secondary text-muted-foreground text-xs font-bold"><Shield className="h-3 w-3" />Not Verified</span>;
  };

  const canEditKyc = status === "none" || status === "rejected";

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl space-y-6">
      <div className="glass-strong p-6 rounded-2xl">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-3xl font-bold gradient-text">My Profile</h1>
            <p className="text-sm text-muted-foreground mt-1">{profile.email}</p>
          </div>
          <StatusBadge />
        </div>

        <div className="grid sm:grid-cols-3 gap-3 mt-6">
          <div className="p-3 rounded-lg bg-secondary/40">
            <div className="text-xs text-muted-foreground">Balance</div>
            <div className="font-bold">${Number(profile.balance_usd).toFixed(4)}</div>
          </div>
          <div className="p-3 rounded-lg bg-secondary/40">
            <div className="text-xs text-muted-foreground">Total Earned</div>
            <div className="font-bold">${Number(profile.total_earned).toFixed(4)}</div>
          </div>
          <div className="p-3 rounded-lg bg-secondary/40">
            <div className="text-xs text-muted-foreground flex items-center gap-1"><Globe className="h-3 w-3" />Country</div>
            <div className="font-bold">{profile.country ?? "—"}</div>
          </div>
        </div>

        <div className="mt-6 grid sm:grid-cols-[1fr_auto] gap-3 items-end">
          <div>
            <Label>Display name</Label>
            <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={50} />
          </div>
          <Button onClick={saveProfile} disabled={savingProfile} className="gradient-bg text-primary-foreground">
            {savingProfile ? "Saving..." : "Save"}
          </Button>
        </div>
      </div>

      <div className="glass-strong p-6 rounded-2xl">
        <h2 className="text-xl font-bold flex items-center gap-2"><Shield className="h-5 w-5 text-primary" />KYC Verification</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Verify your identity to enable withdrawals and unlock higher limits.
        </p>

        {kyc && status === "rejected" && kyc.admin_note && (
          <div className="mt-4 p-3 rounded-lg bg-destructive/10 border border-destructive/30">
            <div className="text-xs font-bold text-destructive">Rejection reason</div>
            <div className="text-sm mt-1">{kyc.admin_note}</div>
          </div>
        )}

        {status === "pending" && (
          <div className="mt-4 p-4 rounded-lg bg-warning/10 border border-warning/30 text-sm">
            Your submission is under review. You'll be notified once it's processed.
          </div>
        )}

        {status === "approved" && (
          <div className="mt-4 p-4 rounded-lg bg-success/10 border border-success/30 text-sm">
            ✅ Your identity has been verified. You have full access to withdrawals.
          </div>
        )}

        {canEditKyc && (
          <form onSubmit={submitKyc} className="mt-6 space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label>Full legal name</Label>
                <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required maxLength={100} />
              </div>
              <div>
                <Label>Country</Label>
                <Select value={country} onValueChange={setCountry}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {COUNTRIES.map((c) => <SelectItem key={c.code} value={c.code}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>ID Type</Label>
                <Select value={idType} onValueChange={setIdType}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="national_id">National ID</SelectItem>
                    <SelectItem value="passport">Passport</SelectItem>
                    <SelectItem value="driver_license">Driver's License</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label>ID Document (max 5MB)</Label>
                <Input type="file" accept="image/*,.pdf" onChange={(e) => setIdFile(e.target.files?.[0] ?? null)} required />
              </div>
              <div>
                <Label>Selfie holding ID (max 5MB)</Label>
                <Input type="file" accept="image/*" onChange={(e) => setSelfieFile(e.target.files?.[0] ?? null)} required />
              </div>
            </div>

            <Button type="submit" disabled={submittingKyc} className="w-full gradient-bg text-primary-foreground glow">
              {submittingKyc ? "Uploading..." : "Submit for Verification"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
