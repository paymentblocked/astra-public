import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter, Fraunces, Noto_Serif_Display, Plus_Jakarta_Sans, DM_Serif_Display } from "next/font/google";
import { Toaster } from 'sonner';
import { SITE_URL } from '@/lib/site-url';
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Store template fonts
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

const notoSerifDisplay = Noto_Serif_Display({
  variable: "--font-noto-serif-display",
  subsets: ["latin"],
});

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
});

const dmSerifDisplay = DM_Serif_Display({
  variable: "--font-dm-serif-display",
  subsets: ["latin"],
  weight: ["400"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Astra",
    template: "%s | Astra",
  },
  description: "Sell digital products, collect emails, and share your links — all from one beautiful page.",
  openGraph: {
    images: [
      {
        url: '/logo.png',
        width: 2000,
        height: 2000,
        alt: 'Astra',
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${inter.variable} ${fraunces.variable} ${notoSerifDisplay.variable} ${plusJakartaSans.variable} ${dmSerifDisplay.variable} antialiased`}
      >
        {children}
        <Toaster position="bottom-right" richColors closeButton />
      </body>
    </html>
  );
}
