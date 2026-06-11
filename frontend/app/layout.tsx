import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Beta Test Agent",
  description: "AI-driven Playwright testing across your Tailscale network.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="app-layout">{children}</body>
    </html>
  );
}
