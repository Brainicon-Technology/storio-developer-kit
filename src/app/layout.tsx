import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { CmsProviders } from "@/components/cms/CmsProviders";
import { siteMetadata } from "@/lib/seo";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Site-wide SEO (title template, defaults, share card, indexing, favicon) comes from the school's
// settings. Each page adds its own from its editable "seo" section (see src/lib/seo.ts).
export async function generateMetadata(): Promise<Metadata> {
  return siteMetadata("Storio Template");
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        <CmsProviders>{children}</CmsProviders>
      </body>
    </html>
  );
}
