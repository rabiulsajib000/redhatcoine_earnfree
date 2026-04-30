import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Users, Wallet, Megaphone, ListChecks, Settings as SetIcon, Shield, Globe, Gamepad2, DollarSign, Sparkles, Loader2 } from "lucide-react";

interface DepositRow { id: string; user_id: string; amount_usd: number; payment_method: string; payment_account: string; transaction_id: string | null; screenshot_url: string; status: string; admin_note: string | null; created_at: string; }
interface GameSettingsRow { id: number; aviator_enabled: boolean; chicken_enabled: boolean; house_edge_pct: number; min_bet_usd: number; max_bet_usd: number; min_crash_multiplier: number; max_crash_multiplier: number; wins_before_forced_loss: number; forced_loss_count: number; manual_mode: boolean; manual_next_outcome: string | null; }

export const Route = createFileRoute("/admin")({
  component: AdminPanel,
});

function AdminPanel() {
  const { user, isStaff, loading } = useAuth();
  const { reload } = useSettings();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (!user) navigate({ to: "/auth" });
    else if (!isStaff) navigate({ to: "/dashboard" });
  }, [user, isStaff, loading, navigate]);

  const [stats, setStats] = useState({ users: 0, pending: 0, totalEarned: 0, activeAds: 0 });
  const [users, setUsers] = useState<{ id: string; email: string | null; display_name: string | null; balance_usd: number; status: string }[]>([]);
  const [withdrawals, setWithdrawals] = useState<{ id: string; user_id: string; amount_usd: number; method: string; account_number: string; status: string; created_at: string }[]>([]);
  const [tasks, setTasks] = useState<{ id: string; title: string; reward_usd: number; duration_seconds: number; daily_limit: number; is_active: boolean }[]>([]);
  const [ads, setAds] = useState<{ id: string; name: string; slot_type: string; network: string; priority: number; is_active: boolean }[]>([]);
  const [settings, setSettings] = useState<{ bdt_per_usd: number; daily_task_limit: number; daily_spin_limit: number; daily_bonus_usd: number; min_withdrawal_usd: number; maintenance_mode: boolean; site_name: string; allowed_countries: string[]; geo_restriction_enabled: boolean; block_vpn: boolean; kyc_required_for_withdrawal: boolean } | null>(null);
  const [kycList, setKycList] = useState<{ id: string; user_id: string; full_name: string; country: string; id_type: string; status: string; admin_note: string | null; submitted_at: string; id_document_url: string; selfie_url: string }[]>([]);
  const [kycNotes, setKycNotes] = useState<Record<string, string>>({});
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [deposits, setDeposits] = useState<DepositRow[]>([]);
  const [depositNotes, setDepositNotes] = useState<Record<string, string>>({});
  const [depositSignedUrls, setDepositSignedUrls] = useState<Record<string, string>>({});
  const [gameSettings, setGameSettings] = useState<GameSettingsRow | null>(null);

  const loadAll = async () => {
    const [{ count: u }, { count: p }, { data: pAgg }, { count: a }] = await Promise.all([
      supabase.from("profiles").select("*", { count: "exact", head: true }),
      supabase.from("withdrawals").select("*", { count: "exact", head: true }).eq("status", "pending"),
      supabase.from("profiles").select("total_earned"),
      supabase.from("ad_slots").select("*", { count: "exact", head: true }).eq("is_active", true),
    ]);
    const totalEarned = (pAgg ?? []).reduce((s, r) => s + Number(r.total_earned), 0);
    setStats({ users: u ?? 0, pending: p ?? 0, totalEarned, activeAds: a ?? 0 });

    const { data: us } = await supabase.from("profiles").select("id,email,display_name,balance_usd,status").order("created_at", { ascending: false }).limit(50);
    setUsers(us ?? []);
    const { data: ws } = await supabase.from("withdrawals").select("*").order("created_at", { ascending: false }).limit(50);
    setWithdrawals(ws ?? []);
    const { data: ts } = await supabase.from("tasks").select("*").order("created_at", { ascending: false });
    setTasks(ts ?? []);
    const { data: ads_ } = await supabase.from("ad_slots").select("*").order("priority", { ascending: false });
    setAds(ads_ ?? []);
    const { data: s } = await supabase.from("platform_settings").select("*").eq("id", 1).maybeSingle();
    setSettings(s as typeof settings);
    const { data: kycs } = await supabase.from("kyc_submissions").select("*").order("submitted_at", { ascending: false }).limit(50);
    setKycList(kycs ?? []);
    const { data: deps } = await supabase.from("deposits").select("*").order("created_at", { ascending: false }).limit(100);
    setDeposits((deps ?? []) as DepositRow[]);
    const { data: gs } = await supabase.from("game_settings").select("*").eq("id", 1).maybeSingle();
    if (gs) setGameSettings(gs as GameSettingsRow);
  };

  const getSignedUrl = async (path: string) => {
    if (signedUrls[path]) return signedUrls[path];
    const { data } = await supabase.storage.from("kyc-documents").createSignedUrl(path, 300);
    if (data?.signedUrl) {
      setSignedUrls((prev) => ({ ...prev, [path]: data.signedUrl }));
      return data.signedUrl;
    }
    return "";
  };

  const reviewKyc = async (id: string, userId: string, status: "approved" | "rejected") => {
    const note = kycNotes[id] ?? null;
    await supabase.from("kyc_submissions").update({
      status, admin_note: note, reviewed_at: new Date().toISOString(), reviewed_by: user!.id,
    }).eq("id", id);
    await supabase.from("profiles").update({ kyc_status: status }).eq("id", userId);
    await supabase.from("notifications").insert({
      user_id: userId,
      title: `KYC ${status}`,
      body: status === "approved" ? "Your identity has been verified!" : (note || "Your KYC was rejected. Please resubmit."),
      type: status === "approved" ? "success" : "error",
    });
    toast.success(`KYC ${status}`);
    loadAll();
  };

  useEffect(() => { if (isStaff) loadAll(); }, [isStaff]);

  const updateWithdrawal = async (id: string, status: "approved" | "rejected" | "paid", userId: string, amount: number) => {
    await supabase.from("withdrawals").update({ status, processed_at: new Date().toISOString() }).eq("id", id);
    if (status === "rejected") {
      const { data: prof } = await supabase.from("profiles").select("balance_usd").eq("id", userId).maybeSingle();
      if (prof) await supabase.from("profiles").update({ balance_usd: Number(prof.balance_usd) + amount }).eq("id", userId);
    }
    await supabase.from("notifications").insert({ user_id: userId, title: `Withdrawal ${status}`, body: `$${amount} ${status}`, type: status === "rejected" ? "error" : "success" });
    toast.success(`Marked ${status}`);
    loadAll();
  };

  const blockUser = async (id: string, status: "active" | "blocked" | "limited") => {
    await supabase.from("profiles").update({ status }).eq("id", id);
    toast.success(`User ${status}`);
    loadAll();
  };

  // Task form
  const [tt, setTt] = useState({ title: "", description: "", reward_usd: 0.01, duration_seconds: 20, daily_limit: 1 });
  const addTask = async () => {
    if (!tt.title) return toast.error("Title required");
    const { error } = await supabase.from("tasks").insert(tt);
    if (error) return toast.error(error.message);
    toast.success("Task added"); setTt({ title: "", description: "", reward_usd: 0.01, duration_seconds: 20, daily_limit: 1 }); loadAll();
  };
  const toggleTask = async (id: string, v: boolean) => { await supabase.from("tasks").update({ is_active: v }).eq("id", id); loadAll(); };
  const deleteTask = async (id: string) => { await supabase.from("tasks").delete().eq("id", id); loadAll(); };

  // Ad form
  const [ad, setAd] = useState({ name: "", slot_type: "banner", network: "custom", ad_code: "", priority: 5 });
  const addAd = async () => {
    if (!ad.name || !ad.ad_code) return toast.error("Name and code required");
    const payload = { ...ad, slot_type: ad.slot_type as "header" | "footer" | "sidebar" | "popup" | "task" | "blog" | "spin", network: ad.network as "adsterra" | "startio" | "adsense" | "admob" | "custom" };
    const { error } = await supabase.from("ad_slots").insert(payload);
    if (error) return toast.error(error.message);
    toast.success("Ad added"); setAd({ name: "", slot_type: "banner", network: "custom", ad_code: "", priority: 5 }); loadAll();
  };
  const toggleAd = async (id: string, v: boolean) => { await supabase.from("ad_slots").update({ is_active: v }).eq("id", id); loadAll(); };
  const deleteAd = async (id: string) => { await supabase.from("ad_slots").delete().eq("id", id); loadAll(); };

  const saveSettings = async () => {
    if (!settings) return;
    const { error } = await supabase.from("platform_settings").update(settings).eq("id", 1);
    if (error) return toast.error(error.message);
    toast.success("Settings saved");
    reload();
  };

  // Broadcast notification
  const [notif, setNotif] = useState({ title: "", body: "" });
  const sendBroadcast = async () => {
    if (!notif.title) return toast.error("Title required");
    await supabase.from("notifications").insert({ title: notif.title, body: notif.body, is_broadcast: true, type: "info" });
    toast.success("Broadcast sent"); setNotif({ title: "", body: "" });
  };

  if (loading || !user || !isStaff) return <div className="container mx-auto p-8 text-center text-muted-foreground">Loading...</div>;

  const slotTypes = ["header", "footer", "sidebar", "popup", "task", "blog", "spin"];
  const networks = ["adsterra", "startio", "adsense", "admob", "custom"];

  const getDepositSignedUrl = async (path: string) => {
    if (depositSignedUrls[path]) return depositSignedUrls[path];
    const { data } = await supabase.storage.from("deposit-proofs").createSignedUrl(path, 300);
    if (data?.signedUrl) { setDepositSignedUrls(p => ({ ...p, [path]: data.signedUrl })); return data.signedUrl; }
    return "";
  };

  const reviewDeposit = async (id: string, userId: string, amount: number, status: "approved" | "rejected") => {
    const note = depositNotes[id] ?? null;
    await supabase.from("deposits").update({ status, admin_note: note, reviewed_at: new Date().toISOString(), reviewed_by: user!.id }).eq("id", id);
    if (status === "approved") {
      const { data: prof } = await supabase.from("profiles").select("balance_usd").eq("id", userId).maybeSingle();
      if (prof) await supabase.from("profiles").update({ balance_usd: Number(prof.balance_usd) + Number(amount) }).eq("id", userId);
    }
    await supabase.from("notifications").insert({
      user_id: userId, title: `Deposit ${status}`,
      body: status === "approved" ? `$${amount} added to your balance` : (note || "Deposit rejected"),
      type: status === "approved" ? "success" : "error",
    });
    toast.success(`Deposit ${status}`);
    loadAll();
  };

  const saveGameSettings = async () => {
    if (!gameSettings) return;
    const { id: _id, ...patch } = gameSettings;
    void _id;
    const { error } = await supabase.from("game_settings").update(patch).eq("id", 1);
    if (error) return toast.error(error.message);
    toast.success("Game settings saved");
  };

  // AI Blog generator
  const [aiBlog, setAiBlog] = useState({ topic: "", model: "google/gemini-2.5-flash", language: "en", publish: false });
  const [aiBusy, setAiBusy] = useState(false);
  const [recentPosts, setRecentPosts] = useState<{ id: string; title: string; slug: string; is_published: boolean; created_at: string }[]>([]);
  const loadRecentPosts = async () => {
    const { data } = await supabase.from("blog_posts").select("id,title,slug,is_published,created_at").order("created_at", { ascending: false }).limit(10);
    setRecentPosts(data ?? []);
  };
  useEffect(() => { if (isStaff) loadRecentPosts(); }, [isStaff]);

  const generateBlog = async () => {
    if (!aiBlog.topic.trim()) return toast.error("Topic required");
    setAiBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("ai-blog-generate", { body: aiBlog });
      if (error) throw error;
      if ((data as { error?: string })?.error) throw new Error((data as { error: string }).error);
      toast.success(`Post created${aiBlog.publish ? " & published" : " as draft"}`);
      setAiBlog({ ...aiBlog, topic: "" });
      loadRecentPosts();
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setAiBusy(false); }
  };

  const togglePublish = async (id: string, publish: boolean) => {
    await supabase.from("blog_posts").update({ is_published: publish, published_at: publish ? new Date().toISOString() : null }).eq("id", id);
    loadRecentPosts();
  };
  const deletePost = async (id: string) => {
    if (!confirm("Delete this post?")) return;
    await supabase.from("blog_posts").delete().eq("id", id);
    loadRecentPosts();
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold gradient-text mb-1">Admin Panel</h1>
      <p className="text-muted-foreground text-sm mb-6">Manage your earning platform</p>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { icon: Users, l: "Total Users", v: stats.users },
          { icon: Wallet, l: "Pending Withdrawals", v: stats.pending },
          { icon: ListChecks, l: "Total Earned", v: `$${stats.totalEarned.toFixed(2)}` },
          { icon: Megaphone, l: "Active Ads", v: stats.activeAds },
        ].map((s) => (
          <div key={s.l} className="glass p-5 rounded-2xl">
            <s.icon className="h-6 w-6 text-primary mb-2" />
            <div className="text-xs text-muted-foreground uppercase">{s.l}</div>
            <div className="text-2xl font-bold">{s.v}</div>
          </div>
        ))}
      </div>

      <Tabs defaultValue="withdrawals">
        <TabsList className="flex-wrap">
          <TabsTrigger value="withdrawals">Withdrawals</TabsTrigger>
          <TabsTrigger value="deposits"><DollarSign className="h-4 w-4 mr-1" />Deposits</TabsTrigger>
          <TabsTrigger value="games"><Gamepad2 className="h-4 w-4 mr-1" />Games</TabsTrigger>
          <TabsTrigger value="aiblog"><Sparkles className="h-4 w-4 mr-1" />AI Blog</TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="tasks">Tasks</TabsTrigger>
          <TabsTrigger value="ads">Ad Manager</TabsTrigger>
          <TabsTrigger value="notify">Notifications</TabsTrigger>
          <TabsTrigger value="kyc"><Shield className="h-4 w-4 mr-1" />KYC</TabsTrigger>
          <TabsTrigger value="geo"><Globe className="h-4 w-4 mr-1" />Geo & Anti-Cheat</TabsTrigger>
          <TabsTrigger value="settings"><SetIcon className="h-4 w-4 mr-1" />Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="withdrawals" className="glass-strong p-6 rounded-2xl mt-4">
          <div className="space-y-2">
            {withdrawals.map((w) => (
              <div key={w.id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-secondary/40">
                <div>
                  <div className="font-bold">${Number(w.amount_usd).toFixed(2)} via {w.method}</div>
                  <div className="text-xs text-muted-foreground">Account: {w.account_number} · {new Date(w.created_at).toLocaleString()}</div>
                </div>
                <div className="flex gap-2 items-center">
                  <span className="text-xs px-2 py-1 rounded-full bg-secondary">{w.status}</span>
                  {w.status === "pending" && (
                    <>
                      <Button size="sm" onClick={() => updateWithdrawal(w.id, "approved", w.user_id, Number(w.amount_usd))}>Approve</Button>
                      <Button size="sm" variant="destructive" onClick={() => updateWithdrawal(w.id, "rejected", w.user_id, Number(w.amount_usd))}>Reject</Button>
                    </>
                  )}
                  {w.status === "approved" && <Button size="sm" variant="outline" onClick={() => updateWithdrawal(w.id, "paid", w.user_id, Number(w.amount_usd))}>Mark paid</Button>}
                </div>
              </div>
            ))}
            {withdrawals.length === 0 && <p className="text-sm text-muted-foreground">No withdrawals.</p>}
          </div>
        </TabsContent>

        <TabsContent value="users" className="glass-strong p-6 rounded-2xl mt-4">
          <div className="space-y-2">
            {users.map((u) => (
              <div key={u.id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-secondary/40">
                <div>
                  <div className="font-bold">{u.display_name ?? u.email ?? u.id.slice(0, 8)}</div>
                  <div className="text-xs text-muted-foreground">{u.email} · Balance ${Number(u.balance_usd).toFixed(4)}</div>
                </div>
                <div className="flex gap-2 items-center">
                  <span className={`text-xs px-2 py-1 rounded-full ${u.status === "blocked" ? "bg-destructive/30" : u.status === "limited" ? "bg-warning/30" : "bg-success/30"}`}>{u.status}</span>
                  <Select value={u.status} onValueChange={(v) => blockUser(u.id, v as "active" | "blocked" | "limited")}>
                    <SelectTrigger className="w-32 h-8"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="limited">Limit</SelectItem>
                      <SelectItem value="blocked">Block</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="tasks" className="glass-strong p-6 rounded-2xl mt-4 space-y-4">
          <div className="grid md:grid-cols-5 gap-2 p-4 rounded-lg bg-secondary/30">
            <Input placeholder="Title" value={tt.title} onChange={(e) => setTt({ ...tt, title: e.target.value })} />
            <Input placeholder="Reward USD" type="number" step="0.001" value={tt.reward_usd} onChange={(e) => setTt({ ...tt, reward_usd: parseFloat(e.target.value) })} />
            <Input placeholder="Duration s" type="number" value={tt.duration_seconds} onChange={(e) => setTt({ ...tt, duration_seconds: parseInt(e.target.value) })} />
            <Input placeholder="Daily limit" type="number" value={tt.daily_limit} onChange={(e) => setTt({ ...tt, daily_limit: parseInt(e.target.value) })} />
            <Button onClick={addTask} className="gradient-bg text-primary-foreground">Add Task</Button>
          </div>
          <div className="space-y-2">
            {tasks.map((t) => (
              <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-secondary/40">
                <div>
                  <div className="font-bold">{t.title}</div>
                  <div className="text-xs text-muted-foreground">${t.reward_usd} · {t.duration_seconds}s · {t.daily_limit}/day</div>
                </div>
                <div className="flex gap-2 items-center">
                  <Switch checked={t.is_active} onCheckedChange={(v) => toggleTask(t.id, v)} />
                  <Button size="sm" variant="destructive" onClick={() => deleteTask(t.id)}>Delete</Button>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="ads" className="glass-strong p-6 rounded-2xl mt-4 space-y-4">
          <div className="grid md:grid-cols-2 gap-2 p-4 rounded-lg bg-secondary/30">
            <Input placeholder="Ad name" value={ad.name} onChange={(e) => setAd({ ...ad, name: e.target.value })} />
            <Select value={ad.slot_type} onValueChange={(v) => setAd({ ...ad, slot_type: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{slotTypes.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={ad.network} onValueChange={(v) => setAd({ ...ad, network: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{networks.map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}</SelectContent>
            </Select>
            <Input placeholder="Priority 1-10" type="number" min={1} max={10} value={ad.priority} onChange={(e) => setAd({ ...ad, priority: parseInt(e.target.value) })} />
            <Textarea placeholder="Paste ad script/HTML/iframe code here..." className="md:col-span-2 font-mono text-xs h-32" value={ad.ad_code} onChange={(e) => setAd({ ...ad, ad_code: e.target.value })} />
            <Button onClick={addAd} className="md:col-span-2 gradient-bg text-primary-foreground">Add Ad</Button>
          </div>
          <div className="space-y-2">
            {ads.map((a) => (
              <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-secondary/40">
                <div>
                  <div className="font-bold">{a.name}</div>
                  <div className="text-xs text-muted-foreground">{a.slot_type} · {a.network} · priority {a.priority}</div>
                </div>
                <div className="flex gap-2 items-center">
                  <Switch checked={a.is_active} onCheckedChange={(v) => toggleAd(a.id, v)} />
                  <Button size="sm" variant="destructive" onClick={() => deleteAd(a.id)}>Delete</Button>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="notify" className="glass-strong p-6 rounded-2xl mt-4 space-y-3">
          <h3 className="font-bold">Send broadcast notification</h3>
          <Input placeholder="Title" value={notif.title} onChange={(e) => setNotif({ ...notif, title: e.target.value })} />
          <Textarea placeholder="Message body" value={notif.body} onChange={(e) => setNotif({ ...notif, body: e.target.value })} />
          <Button onClick={sendBroadcast} className="gradient-bg text-primary-foreground">Send to all users</Button>
        </TabsContent>

        <TabsContent value="kyc" className="glass-strong p-6 rounded-2xl mt-4 space-y-3">
          <h3 className="font-bold mb-2">KYC Submissions</h3>
          {kycList.length === 0 && <p className="text-sm text-muted-foreground">No KYC submissions yet.</p>}
          {kycList.map((k) => (
            <div key={k.id} className="p-4 rounded-lg bg-secondary/40 space-y-3">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <div className="font-bold">{k.full_name} <span className="text-xs text-muted-foreground">({k.country} · {k.id_type})</span></div>
                  <div className="text-xs text-muted-foreground">User: {k.user_id.slice(0, 8)} · Submitted {new Date(k.submitted_at).toLocaleString()}</div>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full font-bold ${k.status === "approved" ? "bg-success/30" : k.status === "rejected" ? "bg-destructive/30" : "bg-warning/30"}`}>{k.status}</span>
              </div>
              <div className="flex gap-2 flex-wrap">
                <Button size="sm" variant="outline" onClick={async () => { const u = await getSignedUrl(k.id_document_url); if (u) window.open(u, "_blank"); }}>View ID Document</Button>
                <Button size="sm" variant="outline" onClick={async () => { const u = await getSignedUrl(k.selfie_url); if (u) window.open(u, "_blank"); }}>View Selfie</Button>
              </div>
              {k.status === "pending" && (
                <>
                  <Textarea placeholder="Admin note (shown to user if rejected)" value={kycNotes[k.id] ?? ""} onChange={(e) => setKycNotes({ ...kycNotes, [k.id]: e.target.value })} className="text-xs" />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => reviewKyc(k.id, k.user_id, "approved")}>Approve</Button>
                    <Button size="sm" variant="destructive" onClick={() => reviewKyc(k.id, k.user_id, "rejected")}>Reject</Button>
                  </div>
                </>
              )}
              {k.admin_note && k.status !== "pending" && (
                <p className="text-xs text-muted-foreground italic">Note: {k.admin_note}</p>
              )}
            </div>
          ))}
        </TabsContent>

        <TabsContent value="geo" className="glass-strong p-6 rounded-2xl mt-4 space-y-4">
          {settings && (
            <>
              <h3 className="font-bold flex items-center gap-2"><Globe className="h-4 w-4" />Geo & Anti-Cheat Controls</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-secondary/40">
                  <div>
                    <Label>Enable geo-restriction</Label>
                    <p className="text-xs text-muted-foreground">Only allow visitors from countries listed below.</p>
                  </div>
                  <Switch checked={settings.geo_restriction_enabled} onCheckedChange={(v) => setSettings({ ...settings, geo_restriction_enabled: v })} />
                </div>
                <div>
                  <Label>Allowed countries (ISO codes, comma separated)</Label>
                  <Input value={(settings.allowed_countries ?? []).join(",")} onChange={(e) => setSettings({ ...settings, allowed_countries: e.target.value.split(",").map(s => s.trim().toUpperCase()).filter(Boolean) })} placeholder="US,GB,IN,BD" />
                  <p className="text-xs text-muted-foreground mt-1">Examples: US (United States), GB (United Kingdom), IN (India), BD (Bangladesh)</p>
                </div>
                <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-secondary/40">
                  <div>
                    <Label>Block VPN / Proxy users</Label>
                    <p className="text-xs text-muted-foreground">Detects VPN/proxy via IP threat scoring (requires Cloudflare Pro).</p>
                  </div>
                  <Switch checked={settings.block_vpn} onCheckedChange={(v) => setSettings({ ...settings, block_vpn: v })} />
                </div>
                <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-secondary/40">
                  <div>
                    <Label>Require KYC before withdrawal</Label>
                    <p className="text-xs text-muted-foreground">Users must be verified before they can request withdrawals.</p>
                  </div>
                  <Switch checked={settings.kyc_required_for_withdrawal} onCheckedChange={(v) => setSettings({ ...settings, kyc_required_for_withdrawal: v })} />
                </div>
                <Button onClick={saveSettings} className="gradient-bg text-primary-foreground">Save Geo Settings</Button>
              </div>
            </>
          )}
        </TabsContent>

        <TabsContent value="settings" className="glass-strong p-6 rounded-2xl mt-4 space-y-3">
          {settings && (
            <div className="grid md:grid-cols-2 gap-3">
              <div><Label>Site name</Label><Input value={settings.site_name} onChange={(e) => setSettings({ ...settings, site_name: e.target.value })} /></div>
              <div><Label>BDT per USD</Label><Input type="number" step="0.01" value={settings.bdt_per_usd} onChange={(e) => setSettings({ ...settings, bdt_per_usd: parseFloat(e.target.value) })} /></div>
              <div><Label>Daily task limit (global)</Label><Input type="number" value={settings.daily_task_limit} onChange={(e) => setSettings({ ...settings, daily_task_limit: parseInt(e.target.value) })} /></div>
              <div><Label>Daily spin limit</Label><Input type="number" value={settings.daily_spin_limit} onChange={(e) => setSettings({ ...settings, daily_spin_limit: parseInt(e.target.value) })} /></div>
              <div><Label>Daily bonus USD</Label><Input type="number" step="0.001" value={settings.daily_bonus_usd} onChange={(e) => setSettings({ ...settings, daily_bonus_usd: parseFloat(e.target.value) })} /></div>
              <div><Label>Min withdrawal USD</Label><Input type="number" step="0.01" value={settings.min_withdrawal_usd} onChange={(e) => setSettings({ ...settings, min_withdrawal_usd: parseFloat(e.target.value) })} /></div>
              <div className="flex items-center gap-3"><Switch checked={settings.maintenance_mode} onCheckedChange={(v) => setSettings({ ...settings, maintenance_mode: v })} /><Label>Maintenance mode</Label></div>
              <Button onClick={saveSettings} className="md:col-span-2 gradient-bg text-primary-foreground">Save Settings</Button>
            </div>
          )}
        </TabsContent>

        <TabsContent value="deposits" className="glass-strong p-6 rounded-2xl mt-4">
          <div className="space-y-2">
            {deposits.map((d) => (
              <div key={d.id} className="p-3 rounded-lg bg-secondary/40 flex flex-wrap items-start justify-between gap-3">
                <div className="flex-1 min-w-[220px]">
                  <div className="font-bold">${Number(d.amount_usd).toFixed(2)} <span className="text-xs uppercase text-muted-foreground">{d.payment_method}</span></div>
                  <div className="text-xs text-muted-foreground">From: {d.payment_account} {d.transaction_id && `· TXN ${d.transaction_id}`}</div>
                  <div className="text-xs text-muted-foreground">{new Date(d.created_at).toLocaleString()} · User {d.user_id.slice(0, 8)}</div>
                  <button
                    onClick={async () => { const u = await getDepositSignedUrl(d.screenshot_url); if (u) window.open(u, "_blank"); }}
                    className="text-xs text-primary underline mt-1"
                  >View screenshot →</button>
                </div>
                <div className="flex flex-col gap-1 items-end">
                  <span className={`text-xs px-2 py-1 rounded-full font-bold ${
                    d.status === "approved" ? "bg-success/20 text-success" :
                    d.status === "rejected" ? "bg-destructive/20 text-destructive" :
                    "bg-warning/20 text-warning"
                  }`}>{d.status.toUpperCase()}</span>
                  {d.status === "pending" && (
                    <>
                      <Input placeholder="Note (optional)" className="text-xs h-8 w-48"
                        value={depositNotes[d.id] ?? ""}
                        onChange={(e) => setDepositNotes(p => ({ ...p, [d.id]: e.target.value }))} />
                      <div className="flex gap-1">
                        <Button size="sm" onClick={() => reviewDeposit(d.id, d.user_id, Number(d.amount_usd), "approved")}>Approve</Button>
                        <Button size="sm" variant="destructive" onClick={() => reviewDeposit(d.id, d.user_id, Number(d.amount_usd), "rejected")}>Reject</Button>
                      </div>
                    </>
                  )}
                  {d.admin_note && <div className="text-xs text-muted-foreground max-w-[200px]">{d.admin_note}</div>}
                </div>
              </div>
            ))}
            {deposits.length === 0 && <p className="text-sm text-muted-foreground">No deposits yet.</p>}
          </div>
        </TabsContent>

        <TabsContent value="games" className="glass-strong p-6 rounded-2xl mt-4 space-y-4">
          {gameSettings && (
            <>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/40">
                  <Label>Aviator enabled</Label>
                  <Switch checked={gameSettings.aviator_enabled} onCheckedChange={(v) => setGameSettings({ ...gameSettings, aviator_enabled: v })} />
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/40">
                  <Label>Chicken Road enabled</Label>
                  <Switch checked={gameSettings.chicken_enabled} onCheckedChange={(v) => setGameSettings({ ...gameSettings, chicken_enabled: v })} />
                </div>
                <div><Label>House edge %</Label><Input type="number" step="0.5" value={gameSettings.house_edge_pct} onChange={(e) => setGameSettings({ ...gameSettings, house_edge_pct: parseFloat(e.target.value) })} /></div>
                <div><Label>Min bet (USD)</Label><Input type="number" step="0.01" value={gameSettings.min_bet_usd} onChange={(e) => setGameSettings({ ...gameSettings, min_bet_usd: parseFloat(e.target.value) })} /></div>
                <div><Label>Max bet (USD)</Label><Input type="number" step="0.01" value={gameSettings.max_bet_usd} onChange={(e) => setGameSettings({ ...gameSettings, max_bet_usd: parseFloat(e.target.value) })} /></div>
                <div><Label>Max crash multiplier</Label><Input type="number" step="0.5" value={gameSettings.max_crash_multiplier} onChange={(e) => setGameSettings({ ...gameSettings, max_crash_multiplier: parseFloat(e.target.value) })} /></div>
                <div><Label>Wins before forced loss</Label><Input type="number" value={gameSettings.wins_before_forced_loss} onChange={(e) => setGameSettings({ ...gameSettings, wins_before_forced_loss: parseInt(e.target.value) })} /></div>
                <div><Label>Forced loss count</Label><Input type="number" value={gameSettings.forced_loss_count} onChange={(e) => setGameSettings({ ...gameSettings, forced_loss_count: parseInt(e.target.value) })} /></div>
              </div>
              <div className="p-4 rounded-lg bg-primary/10 border border-primary/30 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Manual mode (override RNG)</Label>
                    <p className="text-xs text-muted-foreground">When ON, every next round uses the outcome below instead of random.</p>
                  </div>
                  <Switch checked={gameSettings.manual_mode} onCheckedChange={(v) => setGameSettings({ ...gameSettings, manual_mode: v })} />
                </div>
                {gameSettings.manual_mode && (
                  <Select value={gameSettings.manual_next_outcome ?? "random"} onValueChange={(v) => setGameSettings({ ...gameSettings, manual_next_outcome: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="win">Force WIN (high multiplier / chicken survives)</SelectItem>
                      <SelectItem value="loss">Force LOSS (instant crash / chicken dies)</SelectItem>
                      <SelectItem value="random">Random</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </div>
              <Button onClick={saveGameSettings} className="gradient-bg text-primary-foreground">Save Game Settings</Button>
              <p className="text-xs text-muted-foreground">
                Tip: Set "Wins before forced loss" = 5 and "Forced loss count" = 3 to automatically make any user lose 3 rounds after 5 wins.
              </p>
            </>
          )}
        </TabsContent>

        <TabsContent value="aiblog" className="glass-strong p-6 rounded-2xl mt-4 space-y-4">
          <div>
            <h3 className="font-bold flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" />AI Blog Generator</h3>
            <p className="text-xs text-muted-foreground">Generate SEO-optimized blog posts using Lovable AI. Posts are saved to your blog and visible at /blog.</p>
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            <div className="md:col-span-2">
              <Label>Topic / target keyword</Label>
              <Input
                placeholder="e.g. How to earn $5/day from referrals"
                value={aiBlog.topic}
                onChange={(e) => setAiBlog({ ...aiBlog, topic: e.target.value })}
                disabled={aiBusy}
              />
            </div>
            <div>
              <Label>Model</Label>
              <Select value={aiBlog.model} onValueChange={(v) => setAiBlog({ ...aiBlog, model: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="google/gemini-2.5-flash">Gemini 2.5 Flash (fast, cheap)</SelectItem>
                  <SelectItem value="google/gemini-2.5-pro">Gemini 2.5 Pro (highest quality)</SelectItem>
                  <SelectItem value="openai/gpt-5-mini">GPT-5 Mini (balanced)</SelectItem>
                  <SelectItem value="openai/gpt-5">GPT-5 (premium)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Language</Label>
              <Select value={aiBlog.language} onValueChange={(v) => setAiBlog({ ...aiBlog, language: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="bn">Bengali (বাংলা)</SelectItem>
                  <SelectItem value="hi">Hindi</SelectItem>
                  <SelectItem value="es">Spanish</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-3 md:col-span-2 p-3 rounded-lg bg-secondary/40">
              <Switch checked={aiBlog.publish} onCheckedChange={(v) => setAiBlog({ ...aiBlog, publish: v })} />
              <Label>Publish immediately (otherwise saved as draft)</Label>
            </div>
            <Button onClick={generateBlog} disabled={aiBusy} className="md:col-span-2 gradient-bg text-primary-foreground glow">
              {aiBusy ? (<><Loader2 className="h-4 w-4 mr-2 animate-spin" />Generating...</>) : (<><Sparkles className="h-4 w-4 mr-2" />Generate Post</>)}
            </Button>
          </div>

          <div>
            <h4 className="font-bold mt-4 mb-2 text-sm">Recent posts</h4>
            <div className="space-y-2">
              {recentPosts.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-secondary/40">
                  <div className="min-w-0 flex-1">
                    <div className="font-bold truncate">{p.title}</div>
                    <div className="text-xs text-muted-foreground">/{p.slug} · {new Date(p.created_at).toLocaleString()}</div>
                  </div>
                  <div className="flex gap-2 items-center">
                    <span className={`text-xs px-2 py-1 rounded-full ${p.is_published ? "bg-success/20 text-success" : "bg-warning/20 text-warning"}`}>
                      {p.is_published ? "PUBLISHED" : "DRAFT"}
                    </span>
                    <Switch checked={p.is_published} onCheckedChange={(v) => togglePublish(p.id, v)} />
                    <Button size="sm" variant="destructive" onClick={() => deletePost(p.id)}>Delete</Button>
                  </div>
                </div>
              ))}
              {recentPosts.length === 0 && <p className="text-sm text-muted-foreground">No posts yet — generate your first one above!</p>}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
