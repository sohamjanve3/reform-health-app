import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import { Activity, Settings } from "lucide-react";
import "./globals.css";
import { BottomNav, SideNav } from "@/components/nav";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Reform — Health & Transformation",
  description: "Your personal coach for fat loss, muscle retention, and daily habits.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Reform", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#10b981",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full" suppressHydrationWarning>
        <div className="mx-auto flex min-h-screen max-w-5xl">
          {/* Desktop sidebar */}
          <aside className="hidden w-56 shrink-0 flex-col gap-6 border-r border-border bg-surface px-3 py-5 sm:flex">
            <Link href="/" className="flex items-center gap-2 px-2">
              <Activity className="h-6 w-6 text-accent" />
              <span className="text-lg font-bold">Reform</span>
            </Link>
            <SideNav />
            <div className="mt-auto">
              <Link
                href="/settings"
                className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-muted transition hover:bg-background hover:text-foreground"
              >
                <Settings className="h-5 w-5" />
                Settings
              </Link>
            </div>
          </aside>

          {/* Main column */}
          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-background/80 px-4 py-3 backdrop-blur sm:hidden">
              <Link href="/" className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-accent" />
                <span className="font-bold">Reform</span>
              </Link>
              <Link href="/settings" aria-label="Settings">
                <Settings className="h-5 w-5 text-muted" />
              </Link>
            </header>

            <main className="flex-1 px-4 py-5 pb-24 sm:px-6 sm:py-6 sm:pb-6">{children}</main>
          </div>
        </div>
        <BottomNav />
      </body>
    </html>
  );
}
