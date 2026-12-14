import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Press_Start_2P, VT323 } from "next/font/google";
import { ChristmasTree } from "@/components/ChristmasTree";
import { PixelCat } from "@/components/PixelCat";
import { Scene } from "@/components/Scene";
import { Snow } from "@/components/Snow";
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
  title: "Christmas Bingo",
  description:
    "A two-player Christmas bingo card for Moe and Hyeiin, through December 31, 2027.",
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
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <Scene />
        <ChristmasTree />
        <Snow />
        <PixelCat />
        {children}
      </body>
    </html>
  );
}
