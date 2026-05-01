import { Link } from "@tanstack/react-router";
import { useSettings } from "@/contexts/SettingsContext";

export function Footer() {
  const { siteName } = useSettings();
  return (
    <footer className="border-t border-border mt-20 glass">
      <div className="container mx-auto px-4 py-10 grid gap-8 md:grid-cols-4">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <div className="h-8 w-8 rounded-lg gradient-bg" />
            <span className="font-bold gradient-text">{siteName}</span>
          </div>
          <p className="text-sm text-muted-foreground">Earn money online by completing simple tasks. Premium platform with secure payouts.</p>
        </div>
        <div>
          <h4 className="font-semibold mb-3 text-sm">Platform</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/dashboard" className="hover:text-foreground">Dashboard</Link></li>
            <li><Link to="/tasks" className="hover:text-foreground">Tasks</Link></li>
            <li><Link to="/spin" className="hover:text-foreground">Spin & Earn</Link></li>
            <li><Link to="/withdraw" className="hover:text-foreground">Withdraw</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold mb-3 text-sm">Resources</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/blog" className="hover:text-foreground">Blog</Link></li>
            <li><Link to="/leaderboard" className="hover:text-foreground">Leaderboard</Link></li>
            <li><Link to="/referral" className="hover:text-foreground">Referral Program</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold mb-3 text-sm">Payment Methods</h4>
          <p className="text-sm text-muted-foreground">bKash · Nagad · PayPal · Stripe</p>
        </div>
      </div>
      <div className="border-t border-border py-4 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} {siteName}. All rights reserved.
      </div>
    </footer>
  );
}
