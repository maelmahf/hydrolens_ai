import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "HydroLens AI · Water observatory",
  description:
    "Independent groundwater research prototype with traceable climate estimates and local scientific document retrieval.",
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
