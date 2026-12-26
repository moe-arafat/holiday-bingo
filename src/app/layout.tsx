import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Press_Start_2P, VT323 } from "next/font/google";
import { Ambient } from "@/components/Ambient";
import { ChristmasTree } from "@/components/ChristmasTree";
import { PixelCat } from "@/components/PixelCat";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ThemeScenes } from "@/components/ThemeScenes";
import { THEME_BOOT_SCRIPT } from "@/lib/theme";
import "./globals.css";

const display = Press_Start_2P({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const body = VT323({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "2027 Bingo",
  description:
    "A two-player bingo card for Moe and Hyeiin, through December 31, 2027.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#07111f",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable}`}
      data-theme="christmas"
      data-theme-mode="auto"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body>
        <ThemeProvider>
          <ThemeScenes />
          <ChristmasTree />
          <Ambient />
          <PixelCat />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
