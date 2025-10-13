"use client";

import Image from "next/image"
import Link from "next/link"
import { useAuth } from "@/hooks/use-auth";
import { ClientOnly } from "@/components/auth/ClientOnly";
import React from "react";
import Footer from "@/components/layout/footer";
import Hero from "@/components/home-page/Hero"
import MMSection from "@/components/home-page/mm-section"
import Trending from "@/components/home-page/trending"
import FeaturesShowcase from "@/components/home-page/FeaturesShowcase"
import SecurityTrust from "@/components/home-page/SecurityTrust";   
import FAQ from "@/components/home-page/FAQ";

export default function Home() {
  const { isLoggedIn, isHydrated } = useAuth();
  
  return (
    <main className="min-h-screen text-white font-sans">
      {/* Hero Section */}
      <Hero />

      {/* Moments Section */}
      <MMSection />

      {/* Trending Section */}
      <Trending />

      {/* Steps Section - Futuristic Bento Grid */}
      <section className="mt-12 sm:mt-20 px-4 md:px-8 lg:px-16 xl:px-24">
        <div className="container mx-auto">
          <h2 className="mb-8 sm:mb-10 sm:text-d2 text-titlel font-[700] text-center text-gradient-headings">As easy as 1–2–3–4</h2>

          <div className="grid grid-cols-1 md:grid-cols-12 auto-rows-[160px] lg:auto-rows-[200px] gap-6">
            {/* 1. Create Auction (Form) */}
            <div className="group relative md:col-span-7 md:row-span-2 rounded-3xl p-[1px] bg-gradient-to-br from-[#FEDE9D33] via-white/10 to-[#3b82f633] shadow-[0_10px_40px_rgba(0,0,0,0.5)] hover:shadow-[0_20px_60px_rgba(0,0,0,0.7)] transition-all">
              <div className="relative rounded-3xl overflow-hidden bg-white/5 backdrop-blur-xl border border-white/10 h-full p-6">
                {/* Decorative grid overlay */}
                <div className="pointer-events-none absolute inset-0 opacity-10 bg-[radial-gradient(rgba(255,255,255,0.15)_1px,transparent_1px)] [background-size:16px_16px]"></div>
                {/* Cinematic background image */}
                <div className="absolute inset-0">
                  <Image src="/assets/hour_glass.png" alt="Create auction" fill priority className="object-cover opacity-25 mix-blend-screen" />
                  <div className="absolute inset-0 bg-gradient-to-br from-[#0b0b0c]/70 via-transparent to-[#0b0b0c]/80" />
                </div>
                <div className="relative z-[1] h-full flex flex-col justify-between">
                  <div>
                    <div className="text-xs tracking-widest text-white/60">Step 1</div>
                    <h3 className="mt-1 text-2xl font-semibold tracking-tight">Create An Auction</h3>
                    <p className="mt-3 text-sm text-white/75">Fill a sleek form with duration, reserve price, and details. No friction.</p>
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <Link href="/auctions" className="px-4 py-2 rounded-lg bg-[#FEDE9D] text-black text-sm font-medium shadow-[0_8px_30px_rgba(254,222,157,0.25)] group-hover:shadow-[0_12px_40px_rgba(254,222,157,0.35)] transition-all">Open Form</Link>
                    <span className="text-[11px] text-white/50">Minimal • Gas optimized</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Verify Details */}
            <div className="group relative md:col-span-5 md:row-span-1 rounded-3xl p-[1px] bg-gradient-to-tr from-white/10 via-transparent to-[#FEDE9D22] transition-all shadow-[0_8px_30px_rgba(0,0,0,0.45)] hover:shadow-[0_14px_44px_rgba(0,0,0,0.6)]">
              <div className="relative rounded-3xl overflow-hidden bg-white/5 backdrop-blur-xl border border-white/10 h-full p-6">
                {/* Subtle right-aligned visual */}
                <div className="absolute inset-y-0 right-0 w-1/2 opacity-20 pointer-events-none">
                  <Image src="/assets/home-page/hero-hand.png" alt="Verify details" fill className="object-cover object-center" />
                  <div className="absolute inset-0 bg-gradient-to-l from-[#0b0b0c] to-transparent" />
                </div>
                <div className="relative z-[1]">
                  <div className="text-xs tracking-widest text-white/60">Step 2</div>
                  <h3 className="mt-1 text-xl font-semibold">Verify Details</h3>
                  <p className="mt-2 text-sm text-white/70">Review parameters, schedule, and fees. Confirm when it feels right.</p>
                </div>
                <div className="mt-3 flex items-center justify-between relative z-[1]">
                  <div className="text-[11px] text-white/50">Human-readable • Transparent</div>
                  <div className="h-7 px-3 rounded-md bg-white/10 text-white/85 text-xs flex items-center group-hover:bg-white/15 transition-colors">Preview</div>
                </div>
              </div>
            </div>

            {/* 3. Auction Created Success */}
            <div className="group relative md:col-span-5 md:row-span-1 rounded-3xl p-[1px] bg-gradient-to-tr from-[#10b98122] via-transparent to-white/10 transition-all shadow-[0_8px_30px_rgba(0,0,0,0.45)] hover:shadow-[0_14px_44px_rgba(0,0,0,0.6)]">
              <div className="relative rounded-3xl overflow-hidden bg-white/5 backdrop-blur-xl border border-white/10 h-full p-6">
                {/* Animated accent */}
                <div className="absolute -bottom-4 -right-2 h-20 w-20 opacity-40 pointer-events-none">
                  <Image src="/assets/loading_hour.gif" alt="On-chain" fill className="object-contain" />
                </div>
                <div className="relative z-[1]">
                  <div className="text-xs tracking-widest text-white/60">Step 3</div>
                  <h3 className="mt-1 text-xl font-semibold">Auction Created</h3>
                  <p className="mt-2 text-sm text-white/70">Transaction confirmed. Your auction is immutable and ready.</p>
                </div>
                <div className="mt-3 flex items-center justify-between relative z-[1]">
                  <div className="flex items-center gap-2 text-emerald-400 text-xs">
                    <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                    Live on-chain
                  </div>
                  <div className="text-[11px] text-white/50">Tx finalized</div>
                </div>
              </div>
            </div>

            {/* 4. Live in Marketplace */}
            <div className="group relative md:col-span-12 md:row-span-2 rounded-3xl p-[1px] bg-gradient-to-br from-white/10 via-transparent to-[#FEDE9D22] shadow-[0_10px_40px_rgba(0,0,0,0.5)] hover:shadow-[0_20px_60px_rgba(0,0,0,0.7)] transition-all">
              <div className="relative rounded-3xl overflow-hidden bg-white/5 backdrop-blur-xl border border-white/10 h-full p-6">
                {/* Pattern backdrop */}
                <div className="absolute inset-0 opacity-30 pointer-events-none">
                  <Image src="/assets/home-page/hero-bg.svg" alt="Marketplace" fill className="object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-tr from-[#0b0b0c]/70 via-transparent to-[#0b0b0c]/60" />
                </div>
                <div className="relative z-[1]">
                  <div className="text-xs tracking-widest text-white/60">Step 4</div>
                  <h3 className="mt-1 text-2xl font-semibold tracking-tight">Live in Marketplace</h3>
                  <p className="mt-3 text-sm text-white/75">Your auction appears instantly in the marketplace. Share and start getting bids.</p>
                </div>
                <div className="mt-4 flex items-center justify-between relative z-[1]">
                  <Link href="/market-place" className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-white text-sm transition-all shadow-[0_8px_30px_rgba(255,255,255,0.08)]">Go to Marketplace</Link>
                  <div className="text-[11px] text-white/50">Realtime updates</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="mt-12 sm:mt-16 px-4 md:px-8 lg:px-16 xl:px-24">
        <div className="container mx-auto">
          <h2 className="mb-6 sm:mb-8 sm:text-d2 text-titlel font-[700] text-center text-gradient-headings">We're hot on X</h2>

          {/* Mobile: Horizontal scrolling testimonials */}
          <div className="flex overflow-x-auto pb-4 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 scrollbar-hide">
            {[
              { name: "Elon Musk", text: "I just tried Entangle for the first time on Entangle." },
              {
                name: "Sachin Matta",
                text: "OMG, I can't believe this just used our service! Go check out Entangle now!",
              },
              { name: "Akshay Khurana", text: "OMG, I can't believe Sachin's tweet. This is copy crazy." },
              { name: "John Doe", text: "John's tweet goes here" },
            ].map((testimonial, i) => (
              <div key={i} className="flex-shrink-0 w-[280px] sm:w-full rounded-lg p-8 sm:p-4 border-light bg-srf-l2">
                <div className="mb-2 sm:mb-4">
                  <Image
                    src={`/assets/home-page/person.png`}
                    alt={`${testimonial.name} avatar`}
                    width={64}
                    height={64}
                    className="rounded-full sm:w-10 sm:h-10 w-auto h-auto"
                  />
                  <div className="mt-4 sm:text-sm font-[700] text-titlem">{testimonial.name}</div>
                  <div className="mb-4 text-text-med text-bodys">@{testimonial.name}</div>
                </div>
                <p className="text-bodym text-text-med">{testimonial.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      {/* Features Showcase Section */}
      <FeaturesShowcase />
      {/* Security Trust Section */}
      <SecurityTrust />

      {/* FAQ Section */}
      <FAQ />

      {/* Login Status Display - Client only to prevent hydration issues */}
      <ClientOnly>
        <div className="mt-8 text-center">
          <p className="text-sm text-gray-400">
            {isLoggedIn ? "You are logged in!" : "You are not logged in."}
          </p>
        </div>
      </ClientOnly>
      <Footer />
    </main>
  )
}

