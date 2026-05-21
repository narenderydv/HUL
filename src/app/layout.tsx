import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "HUL Transition Agent",
  description: "Product Transition & Renovation Planning Agent",
};

import ShellLayout from "@/components/ShellLayout";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable}`}>
      <body>
        <div className="app-container">
          <ShellLayout>{children}</ShellLayout>
        </div>
      </body>
    </html>
  );
}
