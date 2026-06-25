import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "API Client Platform",
  description: "A Postman-style API client — build, send and organize HTTP requests.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
