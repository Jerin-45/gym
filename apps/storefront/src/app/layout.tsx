import type { Metadata } from 'next';
import Script from 'next/script';
import { StorefrontProvider } from '../components/StorefrontProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'Olympia Fitness Solution (OFS) — Madurai | Sports Nutrition & Supplements',
  description:
    'Olympia Fitness Solution (OFS), Madurai — 100% authentic whey protein, creatine, pre-workouts, and performance supplements. 231H, Kamarajar Salai, Madurai – 625009.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const hasRazorpayKey = Boolean(
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim()
  );

  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-white text-[#101010] antialiased selection:bg-[#D90429] selection:text-white">
        <StorefrontProvider>{children}</StorefrontProvider>
        {hasRazorpayKey && (
          <Script
            src="https://checkout.razorpay.com/v1/checkout.js"
            strategy="lazyOnload"
          />
        )}
      </body>
    </html>
  );
}
