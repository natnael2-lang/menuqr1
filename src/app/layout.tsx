import type { Metadata, Viewport } from "next";
import "@fontsource/young-serif/400.css";
import "@fontsource-variable/figtree";
import "@fontsource-variable/noto-sans-ethiopic";
import "@fontsource-variable/noto-serif-ethiopic";
import "./globals.css";
import { LangSync } from "@/lib/i18n";

export const metadata: Metadata = {
  title: { default: "MenuQR", template: "%s · MenuQR" },
  description:
    "Digital restaurant menus with QR codes, in Amharic and English. / ዲጂታል የምግብ ቤት ምናሌ በQR ኮድ፣ በአማርኛ እና በእንግሊዝኛ።",
};

export const viewport: Viewport = {
  themeColor: "#12261e",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full flex flex-col">
        <LangSync />
        {children}
      </body>
    </html>
  );
}
