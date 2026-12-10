import type { Metadata } from "next";
import { Manrope, Playfair_Display, Unbounded } from "next/font/google";
import "./globals.css";

const display = Unbounded({ subsets: ["latin"], weight: ["300", "400", "500"], variable: "--nf-display" });
const serif = Playfair_Display({ subsets: ["latin"], weight: ["400", "600"], style: ["italic"], variable: "--nf-serif" });
const sans = Manrope({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--nf-sans" });

export const metadata: Metadata = {
  title: "Arcade Quiz — Video Games Trivia",
  description: "Arcade Quiz: five video game trivia questions with interactive 3D art.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${serif.variable} ${sans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
