import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SessionProvider } from "@/components/session-provider";

export const metadata: Metadata = {
  title: { default: "SynapseOS | Firm Workspace", template: "%s | SynapseOS" },
  description: "AI-powered software firm management workspace for projects, tasks, people, finance, and quality.",
  applicationName: "SynapseOS",
  keywords: ["synapseos", "firm workspace", "project management", "ai", "team collaboration"],
  authors: [{ name: "SynapseOS" }],
  openGraph: {
    title: "SynapseOS | Firm Workspace",
    description: "AI-powered software firm management workspace for projects, tasks, people, finance, and quality.",
    siteName: "SynapseOS",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "SynapseOS | Firm Workspace", description: "AI-powered software firm management workspace." },
  icons: { icon: "/synapseos-symbol.png", shortcut: "/synapseos-symbol.png" },
};

export const viewport: Viewport = { themeColor: "#315efb", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
