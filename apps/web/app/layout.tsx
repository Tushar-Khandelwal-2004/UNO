import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import { origin } from "./seo";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800", "900"],
  display: "swap",
  variable: "--font-nunito",
});

export const metadata: Metadata = {
  metadataBase: new URL(origin),
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/brand/favicon.svg", type: "image/svg+xml", sizes: "any" },
      ...[48, 96, 192].map(size => ({ url: "/icon-" + size + ".png", sizes: size + "x" + size, type: "image/png" })),
    ],
    apple: { url: "/apple-touch-icon.png", sizes: "180x180" },
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${nunito.variable} min-h-screen overflow-hidden bg-uno-background font-sans text-uno-text`}>{children}</body>
    </html>
  );
}
