import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OpsPort — HRIS & Workforce Operations",
  description: "Attendance, leave, overtime, and workforce operations for teams and HR.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-ops-bg text-ops-text antialiased">
        {children}
      </body>
    </html>
  );
}
