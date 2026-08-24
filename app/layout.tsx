import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";
import { ShopProvider } from "@/context/ShopContext";
import Navbar from "@/components/navbar/Navbar";
import Footer from "@/components/Footer";
import Overlays from "@/components/ui/Overlays";
import JsonLd from "@/components/ui/JsonLd";
import { SITE_URL, organizationJsonLd, websiteJsonLd } from "@/lib/seo";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const title = "Unique Boutique — Ethnic Couture, Made Personal";
const description =
  "Shop handloom sarees, chikankari suits, lehengas and indo western wear from Unique Boutique. Made-to-measure ethnic couture sourced from artisan clusters across India.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: title,
    template: "%s | Unique Boutique",
  },
  description,
  applicationName: "Unique Boutique",
  keywords: [
    "ethnic wear online",
    "designer saree",
    "chikankari suits",
    "bridal lehenga",
    "indo western dress",
    "co-ord set",
    "kurtis online",
    "made to measure couture India",
    "boutique ethnic wear",
  ],
  authors: [{ name: "Unique Boutique" }],
  creator: "Unique Boutique",
  publisher: "Unique Boutique",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: SITE_URL,
    siteName: "Unique Boutique",
    title,
    description,
    images: [
      {
        url: "/logo.jpeg",
        width: 1080,
        height: 1080,
        alt: "Unique Boutique",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/logo.jpeg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  icons: {
    icon: "/favicon.ico",
    apple: "/logo.jpeg",
  },
  category: "shopping",
  formatDetection: {
    telephone: true,
    address: true,
  },
};

export const viewport: Viewport = {
  themeColor: "#c92a55",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-IN"
      className={`${inter.variable} ${cormorant.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-white">
        <JsonLd data={organizationJsonLd()} />
        <JsonLd data={websiteJsonLd()} />

        <ShopProvider>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-200 focus:rounded-lg focus:bg-brand-pink focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
          >
            Skip to content
          </a>

          <Navbar />

          <main id="main" className="flex-1">
            {children}
          </main>

          <Footer />
          <Overlays />
        </ShopProvider>
      </body>
    </html>
  );
}
