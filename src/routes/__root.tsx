import { Outlet, Link, createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import { AuthProvider } from "@/contexts/AuthContext";
import { SettingsProvider, useSettings } from "@/contexts/SettingsContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { GeoGate } from "@/components/GeoGate";
import { AIChatWidget } from "@/components/AIChatWidget";
import { Toaster } from "@/components/ui/sonner";

import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md text-center glass p-10 rounded-2xl">
        <h1 className="text-7xl font-bold gradient-text">404</h1>
        <h2 className="mt-4 text-xl font-semibold">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">The page you're looking for doesn't exist.</p>
        <Link to="/" className="mt-6 inline-block px-5 py-2 rounded-md gradient-bg text-primary-foreground font-medium">Go home</Link>
      </div>
    </div>
  );
}

const SITE_NAME = "EarnHub";
const SITE_DESC = "Premium earning platform. Complete tasks, spin the wheel, refer friends, and withdraw via bKash, Nagad, PayPal or Stripe.";

const orgJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: SITE_NAME,
  description: SITE_DESC,
  url: "/",
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  description: SITE_DESC,
  url: "/",
  potentialAction: {
    "@type": "SearchAction",
    target: "/blog?q={search_term_string}",
    "query-input": "required name=search_term_string",
  },
};

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "robots", content: "index, follow" },
      { title: "EarnHub — Earn Money Online with Tasks, Spins & Referrals" },
      { name: "description", content: SITE_DESC },
      { property: "og:site_name", content: SITE_NAME },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "EarnHub — Earn Money Online" },
      { property: "og:description", content: SITE_DESC },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "EarnHub — Earn Money Online" },
      { name: "twitter:description", content: SITE_DESC },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
    scripts: [
      { type: "application/ld+json", children: JSON.stringify(orgJsonLd) },
      { type: "application/ld+json", children: JSON.stringify(websiteJsonLd) },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head><HeadContent /></head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function MaintenanceGate({ children }: { children: React.ReactNode }) {
  const { maintenanceMode, siteName } = useSettings();
  if (maintenanceMode) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="glass p-10 rounded-2xl text-center max-w-md">
          <div className="h-16 w-16 mx-auto rounded-full gradient-bg flex items-center justify-center text-3xl mb-4 animate-pulse-glow">🛠️</div>
          <h1 className="text-2xl font-bold gradient-text">{siteName} is in maintenance</h1>
          <p className="text-muted-foreground mt-2">We're upgrading the platform. Please check back soon.</p>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}

function RootComponent() {
  return (
    <AuthProvider>
      <SettingsProvider>
        <MaintenanceGate>
          <GeoGate>
            <div className="min-h-screen flex flex-col">
              <Navbar />
              <main className="flex-1">
                <Outlet />
              </main>
              <Footer />
            </div>
            <AIChatWidget />
            <Toaster theme="dark" position="top-right" />
          </GeoGate>
        </MaintenanceGate>
      </SettingsProvider>
    </AuthProvider>
  );
}
