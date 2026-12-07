import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ECLIPSE AI — Intelligence Beyond Limits",
  description: "A thoughtful AI assistant for ideas, learning, and creating.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}