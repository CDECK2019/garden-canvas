import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from '@/components/ThemeProvider';

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "GardenCanvas - Intelligent Garden Design",
  description: "Transform your property into a personalized, data-rich planting canvas with AI-powered horticultural guidance.",
  keywords: ["garden design", "landscape planning", "plant placement", "hardiness zones", "gardening AI"],
  authors: [{ name: "GardenCanvas" }],
  openGraph: {
    title: "GardenCanvas - Intelligent Garden Design",
    description: "Transform your property into a personalized, data-rich planting canvas.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${outfit.variable} antialiased`} suppressHydrationWarning>
        <ThemeProvider>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
