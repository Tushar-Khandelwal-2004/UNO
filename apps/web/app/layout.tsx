import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800", "900"],
  display: "swap",
  variable: "--font-nunito",
});

export const metadata: Metadata = {
  title: "UNO Rooms",
  description: "Play UNO with friends using a room code.",
  icons: {
    icon: { url: "/brand/favicon.svg", type: "image/svg+xml", sizes: "any" },
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${nunito.variable} min-h-screen overflow-hidden bg-uno-background font-sans text-uno-text`}>{children}</body>
    </html>
  );
}
