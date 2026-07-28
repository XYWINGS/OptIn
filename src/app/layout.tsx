import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OptIn — Event Participation Admin",
  description:
    "Local administration for schools, events, participants, and attendance.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
