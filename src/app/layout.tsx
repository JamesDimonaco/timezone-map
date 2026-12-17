import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { ADSENSE_CLIENT } from "@/lib/ads";
import { themeInitScript } from "@/lib/theme";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://timezones.live"),
  title: {
    default: "Live World Time Zone Map — Interactive World Clock | Timezones.live",
    template: "%s | Timezones.live",
  },
  description:
    "See live local times across every time zone on a beautiful interactive world map. Watch day and night move in real time, compare cities side by side, and convert any time instantly — free, no sign-up.",
  keywords: [
    "world timezone map",
    "interactive timezone map",
    "current time by timezone",
    "UTC offset map",
    "time zone converter",
    "world clock map",
    "timezone explorer",
    "global time zones",
    "timezone abbreviations",
    "international time zones",
    "time difference calculator",
    "timezone lookup",
  ],
  applicationName: "Timezones.live",
  authors: [{ name: "Timezones.live" }],
  creator: "Timezones.live",
  publisher: "Timezones.live",
  category: "Utilities",
  openGraph: {
    type: "website",
    url: "https://timezones.live",
    title: "Live World Time Zone Map — Interactive World Clock",
    description:
      "See live local times across every time zone on a beautiful interactive world map. Watch day and night move in real time and compare cities side by side.",
    siteName: "Timezones.live",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Live World Time Zone Map — Interactive World Clock",
    description:
      "See live local times across every time zone on a beautiful interactive world map. Watch day and night move in real time and compare cities side by side.",
  },
  alternates: {
    canonical: "https://timezones.live",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: "/icon",
    apple: "/apple-icon",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Timezones.live",
  },
  // Lets AdSense verify ownership from the homepage without loading ads there.
  other: { "google-adsense-account": ADSENSE_CLIENT },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Timezones.live",
  url: "https://timezones.live",
  description:
    "Explore every world timezone on a beautiful interactive map. Click any region to see the current local time, UTC offset, and timezone abbreviation.",
  applicationCategory: "UtilitiesApplication",
  operatingSystem: "Any",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
  browserRequirements: "Requires a modern web browser with JavaScript enabled",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // The head script sets the theme class before hydration, so React must not
    // flag the html attributes as a mismatch.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <Providers>{children}</Providers>
        <Analytics />
      </body>
    </html>
  );
}
