import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Wedora — A calmer way to plan your wedding",
  description:
    "Plan every celebration, guest, and detail together. Explore the Wedora sample dashboard without signing in.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
