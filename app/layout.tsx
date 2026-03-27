import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://linguflow-ai.vercel.app"),
  title: {
    default: "LinguaFlow AI",
    template: "%s | LinguaFlow AI"
  },
  description: "Interactive speaking simulator with Gemini API and Web Speech API.",
  keywords: ["English practice", "AI speaking coach", "Gemini API", "Web Speech API", "Next.js"],
  openGraph: {
    title: "LinguaFlow AI",
    description: "Scenario-based speaking simulator with instant AI feedback.",
    type: "website",
    url: "https://linguflow-ai.vercel.app"
  },
  twitter: {
    card: "summary_large_image",
    title: "LinguaFlow AI",
    description: "Practice speaking with scenario-based AI coaching."
  },
  icons: {
    icon: "/favicon.ico"
  }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
