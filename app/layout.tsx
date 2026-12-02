import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hanny · 创作工作台",
  description: "从一个灵感到每个平台的独立创作。",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">{children}</body>
    </html>
  );
}
