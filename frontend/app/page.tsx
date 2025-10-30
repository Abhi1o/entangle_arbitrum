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
import Testimonial from "@/components/home-page/Testimonial";
import StepsSection from "@/components/home-page/stepsSection";

export default function Home() {
  const { isLoggedIn, isHydrated } = useAuth();
  
  return (
    <main className="min-h-screen text-white font-sans bg-[#111]">
      {/* Hero Section */}
      <Hero />

      {/* Moments Section */}
      <MMSection />

      {/* Trending Section */}
      <Trending />

      {/* Steps Section - Futuristic Bento Grid */}
      <StepsSection />

      {/* Testimonial Section */}
      <Testimonial />
      {/* Features Showcase Section */}
      <FeaturesShowcase />
      {/* Security Trust Section */}
      <SecurityTrust />

      {/* FAQ Section */}
      <FAQ />

      {/* Login Status Display - Client only to prevent hydration issues */}
      
      <Footer />
    </main>
  )
}

