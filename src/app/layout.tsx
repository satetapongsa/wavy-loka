import type { Metadata } from "next";
import "./globals.css";
import "leaflet/dist/leaflet.css";
import { AppProvider } from "@/components/AppProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { StickyCompareBar } from "@/components/StickyCompareBar";

export const metadata: Metadata = {
  title: {
    default: "WAVYLOKA — Find Your Stay. Find Your Way. | ค้นหาที่พักอัจฉริยะและวางแผนการเดินทาง",
    template: "%s | WAVYLOKA",
  },
  description:
    "แพลตฟอร์มค้นหาและเปรียบเทียบที่พักครบวงจรในประเทศไทย รองรับห้องเช่า หอพัก อพาร์ตเมนต์ คอนโด โรงแรม โฮสเทล พร้อมแผนที่อัจฉริยะและคำนวณเส้นทางรถไฟฟ้า BTS/MRT",
  openGraph: {
    title: "WAVYLOKA — Find Your Stay. Find Your Way.",
    description: "ค้นหาที่พักที่ใช่ ใกล้คุณ ในราคาที่ต้องการ พร้อมวางแผนการเดินทางจากตำแหน่งปัจจุบัน",
    type: "website",
    locale: "th_TH",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-zinc-100 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 transition-colors">
        <AppProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <StickyCompareBar />
        </AppProvider>
      </body>
    </html>
  );
}
