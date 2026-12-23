import type { Metadata } from "next";
import { Azeret_Mono, Caveat, Chakra_Petch, Plus_Jakarta_Sans } from "next/font/google";
import { AppProviders } from "@/src/components/providers";
import "./globals.css";

const display = Chakra_Petch({
  variable: "--font-display",
  weight: ["500", "600", "700"],
  subsets: ["latin"],
});

const ui = Plus_Jakarta_Sans({
  variable: "--font-ui",
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["latin"],
});

const mono = Azeret_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FORGE — Anime Fitness & Daily Quest RPG",
  description: "Turn your workouts and daily habits into quests. Earn XP, level up your hunter rank, and unlock achievements.",
  manifest: "/manifest.webmanifest",
  themeColor: "#07090f",
  appleWebApp: {
    capable: true,
    title: "Forge RPG",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: "/icon.svg",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${display.variable} ${ui.variable} ${mono.variable} ${caveat.variable}`}
      suppressHydrationWarning
    >
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
