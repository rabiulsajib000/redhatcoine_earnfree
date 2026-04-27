import { createFileRoute, Link } from "@tanstack/react-router";
import { Wallet, Gift, Users, TrendingUp, Shield, Zap, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdSlot } from "@/components/AdSlot";
import { useAuth } from "@/contexts/AuthContext";
import heroImg from "@/assets/hero.jpg";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  const { user } = useAuth();

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[800px] rounded-full bg-primary/20 blur-[150px]" />
        </div>
        <div className="container mx-auto px-4 py-20 lg:py-28 grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass border border-primary/30">
              <Zap className="h-4 w-4 text-primary" />
              <span className="text-sm">Earn real money — no skills required</span>
            </div>
            <h1 className="text-5xl lg:text-7xl font-black leading-tight">
              Get Paid to <span className="gradient-text">Watch Ads</span>
              <br /> & Refer Friends
            </h1>
            <p className="text-lg text-muted-foreground max-w-xl">
              Complete simple daily tasks, spin the wheel, and invite friends. Withdraw your earnings via bKash, Nagad, PayPal or Stripe — instantly.
            </p>
            <div className="flex flex-wrap gap-4">
              <Button asChild size="lg" className="gradient-bg text-primary-foreground glow text-base h-12 px-8">
                <Link to={user ? "/dashboard" : "/auth"}>{user ? "Go to Dashboard" : "Start Earning Free"}</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 px-8 border-primary/40">
                <Link to="/blog">Read Blog</Link>
              </Button>
            </div>
            <div className="flex flex-wrap gap-6 pt-4">
              {[
                ["10K+", "Active users"],
                ["$25K+", "Paid out"],
                ["4.9★", "Rated"],
              ].map(([n, l]) => (
                <div key={l}>
                  <div className="text-2xl font-bold gradient-text">{n}</div>
                  <div className="text-xs text-muted-foreground">{l}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="relative">
            <img
              src={heroImg}
              alt="Earn money online with EarnHub"
              width={1536}
              height={896}
              className="rounded-2xl glow animate-float"
            />
          </div>
        </div>
      </section>

      <AdSlot type="header" className="container mx-auto my-4 px-4" />

      {/* Features */}
      <section className="container mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold">Everything you need to <span className="gradient-text">earn online</span></h2>
          <p className="text-muted-foreground mt-3">Multiple ways to earn. One secure platform.</p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { icon: Wallet, t: "Watch & Earn", d: "Get paid for every ad you watch — up to $0.05 per task." },
            { icon: Gift, t: "Daily Bonus", d: "Claim a free reward every 24 hours. No tasks needed." },
            { icon: Users, t: "Referral Program", d: "Earn $0.10 for every friend that signs up with your code." },
            { icon: TrendingUp, t: "Spin & Win", d: "Spin the wheel daily for surprise rewards." },
          ].map((f) => (
            <div key={f.t} className="glass p-6 rounded-2xl hover:glow transition">
              <div className="h-12 w-12 rounded-xl gradient-bg flex items-center justify-center mb-4">
                <f.icon className="h-6 w-6 text-primary-foreground" />
              </div>
              <h3 className="font-bold text-lg">{f.t}</h3>
              <p className="text-sm text-muted-foreground mt-2">{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="container mx-auto px-4 py-16">
        <div className="glass-strong rounded-3xl p-10">
          <div className="text-center mb-10">
            <h2 className="text-4xl font-bold">How it works</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              ["01", "Sign up free", "Create your account in under 30 seconds."],
              ["02", "Complete tasks", "Watch ads, spin the wheel, claim daily bonus."],
              ["03", "Withdraw earnings", "Cash out via bKash, Nagad, PayPal or Stripe."],
            ].map(([n, t, d]) => (
              <div key={n}>
                <div className="text-5xl font-black gradient-text mb-3">{n}</div>
                <h3 className="font-bold text-xl">{t}</h3>
                <p className="text-muted-foreground mt-2">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust */}
      <section className="container mx-auto px-4 py-16">
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { icon: Shield, t: "Anti-fraud protection", d: "Device fingerprinting prevents abuse." },
            { icon: CheckCircle2, t: "Verified payouts", d: "Every withdrawal manually reviewed." },
            { icon: Zap, t: "Real-time wallet", d: "Rewards credited the moment you claim." },
          ].map((f) => (
            <div key={f.t} className="glass p-6 rounded-2xl flex gap-4">
              <f.icon className="h-8 w-8 text-primary shrink-0" />
              <div>
                <h3 className="font-bold">{f.t}</h3>
                <p className="text-sm text-muted-foreground">{f.d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <AdSlot type="footer" className="container mx-auto my-4 px-4" />

      {/* CTA */}
      <section className="container mx-auto px-4 py-16">
        <div className="glass-strong rounded-3xl p-12 text-center relative overflow-hidden">
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-primary/20 to-accent/20" />
          <h2 className="text-4xl lg:text-5xl font-black">Ready to start earning?</h2>
          <p className="text-muted-foreground mt-3 max-w-xl mx-auto">Join thousands earning real money on EarnHub today.</p>
          <Button asChild size="lg" className="mt-6 gradient-bg text-primary-foreground glow h-12 px-10">
            <Link to={user ? "/dashboard" : "/auth"}>{user ? "Open Dashboard" : "Sign Up — It's Free"}</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
