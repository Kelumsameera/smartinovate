import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import FloatingWhatsApp from "./components/FloatingWhatsApp";
import ConsentBanner from "./components/ConsentBanner";
import ChromeGate from "./components/ChromeGate";
import LoginSignal from "./components/LoginSignal";
import ChatWidget from "./components/assistant/ChatWidget";
import Analytics, { GTMNoScript } from "./components/Analytics";
import { site, SITE_URL } from "./lib/site";
import { JsonLd, organizationSchema, websiteSchema } from "./lib/seo";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["600", "700", "800"],
  display: "swap",
});

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${site.name} | Software, Web, IoT & Automation Company in Sri Lanka`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: site.locale,
    url: SITE_URL,
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false },
};

export const viewport = {
  themeColor: "#071D49",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable}`}>
      <head>
        <Analytics />
      </head>
      <body>
        <GTMNoScript />
        <JsonLd data={organizationSchema()} />
        <JsonLd data={websiteSchema()} />
        <ChromeGate><Navbar /></ChromeGate>
        <main id="main" tabIndex={-1} className="outline-none">
          {children}
        </main>
        <ChromeGate>
          <Footer />
          <FloatingWhatsApp />
          <ChatWidget />
        </ChromeGate>
        <ConsentBanner />
        <LoginSignal />
      </body>
    </html>
  );
}
