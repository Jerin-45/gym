import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'OFS Admin Portal — Olympia Fitness Solution, Madurai',
  description:
    'Private inventory, order fulfillment, batch verification, and analytics portal for Olympia Fitness Solution (OFS).',
};

export default function AdminRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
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
      <body className="bg-[#F5F5F5] text-[#101010] antialiased selection:bg-[#D90429] selection:text-white">
        {children}
      </body>
    </html>
  );
}
