import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import { Toaster } from "@/components/ui/toaster";
import { PageSwitcher } from "@/components/template/page-switcher";
import { ScrollToTop } from "@/components/template/scroll-to-top";
import { AppProviders } from "@/providers/app-providers";
import "./globals.css";

const beVietnam = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "Shop",
    template: "%s | Shop",
  },
  description: "Cửa hàng quần áo trực tuyến",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${beVietnam.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <AppProviders>{children}</AppProviders>
        <Toaster />
        <PageSwitcher />
        <ScrollToTop />
      </body>
    </html>
  );
}
