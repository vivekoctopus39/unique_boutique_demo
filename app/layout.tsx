import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Montserrat } from "next/font/google";
import "./globals.css";
import { ShopProvider } from "@/context/ShopContext";
import Navbar from "@/components/navbar/Navbar";
import Footer from "@/components/Footer";
import Overlays from "@/components/ui/Overlays";
import JsonLd from "@/components/ui/JsonLd";
import { SITE_URL, organizationJsonLd, websiteJsonLd } from "@/lib/seo";
import { buildNavItems, getCategories, getMenuPreviews } from "@/lib/categories";
import { getStoreSettings } from "@/lib/settings";
import { getAnnouncements } from "@/lib/announcements";
import { SiteSettingsProvider } from "@/context/SiteSettingsContext";

/* Brand typography: Cormorant Garamond for headings, Montserrat for text. */
const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

const title = "Unique Boutique — Celebrate Each Day as a Special Occasion";
const description =
  "Handcrafted ethnic wear from Kolkata. Shop zardozi lehengas, sarees, suits and occasion wear from Unique Boutique — accessible luxury in inclusive and extended sizes.";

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
    "zardozi lehenga",
    "ethnic wear Kolkata",
    "designer suits",
    "occasion wear",
    "plus size ethnic wear",
    "bridal lehenga",
    "indo western dress",
    "co-ord set",
    "kurtis online",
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
  themeColor: "#c21852",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [categories, settings, menuPreviews, announcements] = await Promise.all([
    getCategories(),
    getStoreSettings(),
    getMenuPreviews(),
    getAnnouncements(),
  ]);
  const navItems = buildNavItems(categories, menuPreviews);
  const shopLinks = navItems.map((item) => ({ label: item.label, href: item.href }));

  return (
    <html
      lang="en-IN"
      className={`${montserrat.variable} ${cormorant.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-white">
        <JsonLd data={organizationJsonLd(settings)} />
        <JsonLd data={websiteJsonLd()} />

        <SiteSettingsProvider settings={settings}>
        <ShopProvider>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-200 focus:rounded-lg focus:bg-brand-pink focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
          >
            Skip to content
          </a>

          <Navbar navItems={navItems} announcements={announcements} />

          <main id="main" className="flex-1">
            {children}
          </main>

          <Footer shopLinks={shopLinks} />
          <Overlays />
        </ShopProvider>
        </SiteSettingsProvider>
      </body>
    </html>
  );
}
