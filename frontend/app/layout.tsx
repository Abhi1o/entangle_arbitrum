import type React from "react"
import type { Metadata } from "next"
import { DM_Sans } from 'next/font/google';
import "./globals.css"
// Import Para CSS - Required for proper styling
import "@getpara/react-sdk/styles.css"
// import '../lib/wdyr' // Disabled for performance optimization

import { Providers } from "@/components/providers/para-provider";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/toaster";

const dm_sans = DM_Sans({ subsets: ["latin"],  variable: '--font-dm-sans', })

export const metadata: Metadata = {
  title: "Carpe Tempus - Trade Your Time",
  description: "Entangle makes it possible to trade your time on the open market using blockchain technology.",
  keywords: ["blockchain", "time trading", "NFT", "decentralized", "meetings", "auctions"],
  authors: [{ name: "Entangle Team" }],
  creator: "Entangle",
  publisher: "Entangle",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL('https://entangle.club'),
  openGraph: {
    title: "Carpe Tempus - Trade Your Time",
    description: "Entangle makes it possible to trade your time on the open market using blockchain technology.",
    url: 'https://entangle.club',
    siteName: 'Carpe Tempus',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: "Carpe Tempus - Trade Your Time",
    description: "Entangle makes it possible to trade your time on the open market using blockchain technology.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
        <meta name="theme-color" content="#000000" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Carpe Tempus" />
        <meta name="msapplication-TileColor" content="#000000" />
        <meta name="msapplication-config" content="/browserconfig.xml" />
        
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Caveat:wght@400..700&family=DM+Sans:ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000&display=swap" rel="stylesheet" />
        
        {/* Favicon */}
        <link rel="icon" type="image/svg+xml" href="/assets/logos/hero_logo.svg" />
        <link rel="icon" type="image/png" href="/favicon.png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        
        {/* Manifest */}
        <link rel="manifest" href="/site.webmanifest" />
        
        {/* Para wallet initialization script */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                console.log('🔧 Para wallet initialization script loaded');
                
                // Function to check and dispatch para-ready event
                function checkParaWallet() {
                  if (window.para) {
                    console.log('🎯 Para wallet detected, dispatching ready event');
                    window.dispatchEvent(new CustomEvent('para-ready'));
                    return true;
                  }
                  return false;
                }
                
                // Check immediately
                if (!checkParaWallet()) {
                  // Check periodically until found
                  const interval = setInterval(function() {
                    if (checkParaWallet()) {
                      clearInterval(interval);
                    }
                  }, 100);
                  
                  // Also check after a longer delay as fallback
                  setTimeout(function() {
                    clearInterval(interval);
                    if (!window.para) {
                      console.warn('⚠️ Para wallet not detected after timeout');
                    }
                  }, 10000);
                }
              })();
            `
          }}
        />
      </head>
      <body className={dm_sans.variable}>
        <Providers>
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem
            disableTransitionOnChange
          >
            {children}
            <Toaster />
          </ThemeProvider>
        </Providers>
      </body>
    </html>
  )
}
