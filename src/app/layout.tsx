/**
 * Blackout's root layout.
 * Defines the layout shared across all pages.
 */

import { GoogleAnalytics } from "@next/third-parties/google";
import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import { Space_Mono } from "next/font/google";

import Navbar from "@/components/Navbar";

import MotionProvider from "./MotionProvider";

import "./globals.css";

const spaceMono = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: "Blackout",
  description: "Create blackout poetry",
};

/**
 * Renders the shared layout for all pages.
 *
 * @param children - The content displayed inside the layout.
 * @returns The root layout.
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

  return (
    <html lang="en">
      <body className={spaceMono.className}>
        <MotionProvider>
          <Navbar />
          {children}
        </MotionProvider>
        <Analytics />
        {gaId && <GoogleAnalytics gaId={gaId} />}
      </body>
    </html>
  );
}
