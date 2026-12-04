import type { Metadata, Viewport } from "next";
import { Chakra_Petch, Outfit } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";

const chakra = Chakra_Petch({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-chakra" });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });

export const metadata: Metadata = {
  title: "AI Academy: Train Your Own AI",
  description: "Collect Data. Train Intelligence. Build the Future.",
};

export const viewport: Viewport = {
  themeColor: "#05071a",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${chakra.variable} ${outfit.variable}`}>
      <body className="overflow-hidden">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
