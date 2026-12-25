import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#059669",
};

export const metadata: Metadata = {
  title: "AGRIDEV — Post-Harvest Waste Interception & Multi-Modal Logistics",
  description:
    "Full-stack agricultural supply-chain command center, dynamic Rescue-Tier pricing, Road/Sea/Air doorstep tracking, circular BSF/compost credits, and verifiable climate ledger for The Earth Prize 2027.",
  applicationName: "AGRIDEV",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "AGRIDEV",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F1F5F9] font-sans text-[#0F172A]">
        {children}
      </body>
    </html>
  );
}
