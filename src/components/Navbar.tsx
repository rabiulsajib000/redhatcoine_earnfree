import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Bell, Wallet, Menu, X, LogOut, Shield, Crown } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuLabel, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

export function Navbar() {
  const { user, isStaff, isOwner, signOut } = useAuth();
  const { siteName, currency, setCurrency, format } = useSettings();
  const [balance, setBalance] = useState(0);
  const [notifs, setNotifs] = useState<{ id: string; title: string; body: string | null; is_read: boolean }[]>([]);
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data: prof } = await supabase.from("profiles").select("balance_usd").eq("id", user.id).maybeSingle();
      if (prof) setBalance(Number(prof.balance_usd));
      const { data: n } = await supabase
        .from("notifications")
        .select("id,title,body,is_read")
        .or(`user_id.eq.${user.id},is_broadcast.eq.true`)
        .order("created_at", { ascending: false })
        .limit(10);
      setNotifs(n ?? []);
    };
    load();

    const ch = supabase
      .channel(`profile_${user.id}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "profiles", filter: `id=eq.${user.id}` },
        (payload) => setBalance(Number((payload.new as { balance_usd: number }).balance_usd)))
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications" },
        () => load())
      .subscribe();

    return () => { supabase.removeChannel(ch); };
  }, [user]);

  const unread = notifs.filter((n) => !n.is_read).length;

  const markAllRead = async () => {
    if (!user) return;
    await supabase.from("notifications").update({ is_read: true }).eq("user_id", user.id).eq("is_read", false);
    setNotifs((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const navLinks = (
    <>
      <Link to="/" className="text-sm text-muted-foreground hover:text-foreground transition" activeProps={{ className: "text-foreground" }}>Home</Link>
      {user && <Link to="/dashboard" className="text-sm text-muted-foreground hover:text-foreground transition" activeProps={{ className: "text-foreground" }}>Dashboard</Link>}
      {user && <Link to="/tasks" className="text-sm text-muted-foreground hover:text-foreground transition">Tasks</Link>}
      {user && <Link to="/spin" className="text-sm text-muted-foreground hover:text-foreground transition">Spin</Link>}
      {user && <Link to="/aviator" className="text-sm text-muted-foreground hover:text-foreground transition">Aviator</Link>}
      {user && <Link to="/chicken-road" className="text-sm text-muted-foreground hover:text-foreground transition">Chicken Road</Link>}
      {user && <Link to="/deposit" className="text-sm text-muted-foreground hover:text-foreground transition">Deposit</Link>}
      {user && <Link to="/withdraw" className="text-sm text-muted-foreground hover:text-foreground transition">Withdraw</Link>}
      {user && <Link to="/referral" className="text-sm text-muted-foreground hover:text-foreground transition">Referral</Link>}
      {user && <Link to="/profile" className="text-sm text-muted-foreground hover:text-foreground transition">Profile</Link>}
      <Link to="/blog" className="text-sm text-muted-foreground hover:text-foreground transition">Blog</Link>
      {isStaff && <Link to="/admin" className="text-sm gradient-text font-semibold">Admin</Link>}
      {isOwner && <Link to="/owner" className="text-sm gradient-text font-semibold">Owner</Link>}
    </>
  );

  return (
    <header className="sticky top-0 z-50 glass-strong border-b border-border">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-xl gradient-bg glow flex items-center justify-center font-black text-primary-foreground">
              {siteName[0]}
            </div>
            <span className="font-bold text-lg gradient-text hidden sm:inline">{siteName}</span>
          </Link>
          <nav className="hidden lg:flex items-center gap-6">{navLinks}</nav>
        </div>

        <div className="flex items-center gap-2">
          {user && (
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg glass border border-border">
              <Wallet className="h-4 w-4 text-primary" />
              <span className="font-bold text-sm">{format(balance)}</span>
            </div>
          )}

          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value as "USD" | "BDT")}
            className="bg-secondary text-foreground text-xs rounded-md px-2 py-1.5 border border-border"
            aria-label="Currency"
          >
            <option value="USD">USD</option>
            <option value="BDT">BDT ৳</option>
          </select>

          {user ? (
            <>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="relative">
                    <Bell className="h-5 w-5" />
                    {unread > 0 && (
                      <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center">
                        {unread}
                      </span>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-80 glass-strong">
                  <DropdownMenuLabel className="flex justify-between items-center">
                    Notifications
                    {unread > 0 && <button onClick={markAllRead} className="text-xs text-primary">Mark all read</button>}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {notifs.length === 0 && <p className="text-sm text-muted-foreground p-3 text-center">No notifications</p>}
                  {notifs.map((n) => (
                    <div key={n.id} className={`p-3 text-sm border-b border-border/50 ${!n.is_read ? "bg-primary/5" : ""}`}>
                      <p className="font-semibold">{n.title}</p>
                      {n.body && <p className="text-xs text-muted-foreground mt-1">{n.body}</p>}
                    </div>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="rounded-full bg-primary/20">
                    <span className="font-bold text-sm">{(user.email?.[0] ?? "U").toUpperCase()}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="glass-strong">
                  <DropdownMenuLabel className="text-xs text-muted-foreground">{user.email}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate({ to: "/dashboard" })}>Dashboard</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate({ to: "/profile" })}>Profile & KYC</DropdownMenuItem>
                  {isStaff && <DropdownMenuItem onClick={() => navigate({ to: "/admin" })}><Shield className="h-4 w-4 mr-2" />Admin Panel</DropdownMenuItem>}
                  {isOwner && <DropdownMenuItem onClick={() => navigate({ to: "/owner" })}><Crown className="h-4 w-4 mr-2" />Owner Panel</DropdownMenuItem>}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={signOut}><LogOut className="h-4 w-4 mr-2" />Sign Out</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <Button asChild variant="default" className="gradient-bg text-primary-foreground glow">
              <Link to="/auth">Sign In</Link>
            </Button>
          )}

          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(!open)}>
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {open && (
        <div className="lg:hidden border-t border-border glass-strong">
          <nav className="container mx-auto flex flex-col gap-3 p-4">{navLinks}</nav>
        </div>
      )}
    </header>
  );
}
