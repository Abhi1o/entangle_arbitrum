import type React from "react"
import type { Metadata } from "next"
import { DM_Sans } from 'next/font/google';
import "./critical.css"
import "./globals.css"
// Import Para CSS - Required for proper styling
import "@getpara/react-sdk/styles.css"
// import '../lib/wdyr' // Disabled for performance optimization

import { Providers } from "@/components/providers/para-provider";
import { ProfessionalAuthProvider } from "@/contexts/ProfessionalAuthContext";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "sonner";
import { OptimizedFontLoader } from "@/components/optimized-font-loader";

const dm_sans = DM_Sans({ 
  subsets: ["latin"],  
  variable: '--font-dm-sans',
  display: 'swap', // Optimize font loading
  preload: true,
  fallback: ['system-ui', 'arial']
})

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
        
        {/* Resource hints for performance */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://lottie.host" />
        <link rel="dns-prefetch" href="https://api.avax-test.network" />
        
        {/* Optimized font loading */}
        <link 
          href="https://fonts.googleapis.com/css2?family=Caveat:wght@400..700&family=DM+Sans:ital,opsz,wght@0,9..40,100..1000;1,9..40,100..1000&display=swap" 
          rel="stylesheet"
        />
        
        {/* Preload critical resources */}
        <link rel="preload" href="/assets/logos/hero_logo.svg" as="image" type="image/svg+xml" />
        <link rel="preload" href="/assets/logo_animation_loading.mp4" as="fetch" type="video/mp4" crossOrigin="anonymous" />
        
        {/* Favicon */}
        <link rel="icon" type="image/svg+xml" href="/assets/logos/hero_logo.svg" />
        <link rel="icon" type="image/png" href="/favicon-16x16.png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        
        {/* Manifest */}
        <link rel="manifest" href="/site.webmanifest" />
        
        {/* Critical CSS inlined for faster rendering */}
        <style dangerouslySetInnerHTML={{
          __html: `
            body { margin: 0; padding: 0; font-family: 'DM Sans', system-ui, sans-serif; background: #000; color: #fff; }
            .loading-container { min-height: 100vh; background: #000; color: #fff; display: flex; align-items: center; justify-content: center; }
          `
        }} />
      </head>
      <body className={dm_sans.variable}>
        <OptimizedFontLoader />
        <Providers>
          <ProfessionalAuthProvider>
            <ThemeProvider
              attribute="class"
              defaultTheme="dark"
              enableSystem
              disableTransitionOnChange
            >
              {children}
              <Toaster 
                position="bottom-right"
                expand={false}
                richColors={true}
                closeButton={true}
              />
            </ThemeProvider>
          </ProfessionalAuthProvider>
        </Providers>
      </body>
    </html>
  )
}
