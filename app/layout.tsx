import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Trading Checklist | AIO & CCT",
  description:
    "Multi-timeframe trading checklist with bullish and bearish logic, image uploads, and result summary."
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-background text-slate-100 min-h-screen antialiased">
        {children}
      </body>
    </html>
  );
}


