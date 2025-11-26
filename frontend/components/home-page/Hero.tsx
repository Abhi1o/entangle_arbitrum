'use client';
import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import Container from "@/components/layout/container";
import { OptimizedImage } from "@/components/shared/OptimizedImage";


const Hero = () => {
  const { isLoggedIn } = useAuth();

  return (
    <section className="w-full relative min-h-screen px-4 md:px-8 lg:px-16 xl:px-24  ">
      {/* Background image with proper fallback */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat  opacity-90 "
        style={{
          backgroundImage: "url('/assets/home-page/hero-bg.svg')",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      
      <Container className="h-screen relative container mx-auto">
        <div className="flex flex-col md:flex-row md:items-center h-full">
          <div className="mb-8 md:mb-0 md:max-w-[560px] px-4 pr-0 md:pr-24 md:px-0">
            <div className="mb-4 md:mb-6 mt-24 md:mt-0">
              <OptimizedImage
                src="/assets/logos/hero_logo.svg"
                alt="Carpe Tempus Logo"
                width={120}
                height={120}
                className="mb-4 md:mb-6 w-[80px] h-[80px] md:w-[120px] md:h-[120px]"
                priority
                fallbackSrc="/assets/logos/hero_logo.svg"
              />
              <h1 className="font-sans mb-2 text-[44px] font-[700] md:text-[62px]  text-gradient-headings tracking-tight">
                Carpe Tempus
              </h1>
              <p className="text-base md:text-[20px] font-[200] text-[#F9F9F9A8] leading-7 md:leading-8">
                <i>Seize time</i>, your ultimate asset.
                <br className="hidden md:block" />
                Entangle opens the door for you to trade your time on the open
                market, turning every moment into an opportunity.
              </p>

              {isLoggedIn ? (
                <div className="mt-8 space-y-4">
                  <Link
                    href="/market-place"
                    className="bg-action-primary inline-flex items-center rounded-full px-4 md:px-9 py-2 md:py-4 text-sm md:text-base font-medium text-black transition-transform hover:scale-105"
                  >
                    Go to app
                  </Link>
                  
                  
                </div>
              ) : (
                <Link
                  href="/market-place"
                  className="mt-6 bg-action-primary inline-flex items-center rounded-full px-4 md:px-6 py-2 text-sm font-medium text-black transition-transform hover:scale-105"
                >
                  Go to app
                </Link>
              )}
            </div>
          </div>
          <div className="flex-1"></div>
          <div className="absolute right-0 md:-right-24 lg:-right-32 md:-bottom-20 bottom-0 top-auto md:top-auto">
            <OptimizedImage
              src="/assets/home-page/hero-hand.png"
              alt="Hand holding hourglass"
              width={800}
              height={800}
              className="ml-auto hidden md:block"
              priority
              fallbackSrc="/assets/home-page/hero-hand.png"
            />
            <OptimizedImage
              src="/assets/home-page/hero-hand.png"
              alt="Hand holding hourglass"
              width={400}
              height={400}
              className="ml-auto md:hidden max-w-[80%] w-auto h-auto object-contain"
              priority
              fallbackSrc="/assets/home-page/hero-hand.png"
            />
          </div>
        </div>
        
      </Container>
    </section>
  );
};

export default Hero;
