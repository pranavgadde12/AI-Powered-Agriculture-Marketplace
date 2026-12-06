import type { Metadata } from "next";
import "./globals.css";
import NavBar from "./_components/NavBar";

export const metadata: Metadata = {
  title: "FarmIQ — AI-Powered Agriculture Marketplace",
  description:
    "FarmIQ connects farmers directly with consumers: list products, manage orders, and ask an AI assistant about farming and food origin.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <NavBar />
        <main>{children}</main>
      </body>
    </html>
  );
}
