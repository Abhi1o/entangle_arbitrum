"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useModal } from "@getpara/react-sdk";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import Container from "@/components/layout/container";
import { UserAccountMenu } from "@/components/auth";
import { useAuth } from "@/hooks/use-auth";
import { ClientOnly } from "@/components/auth/ClientOnly";



const DashHeader = () => {
  const { openModal } = useModal();
  const { isLoggedIn, isInitializing, isInitialized } = useAuth();
  const isMobile = useIsMobile();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLoginClick = (e: React.MouseEvent) => {
    e.preventDefault();
    openModal();
  };

  const handleMobileMenuToggle = () => {
    setMobileMenuOpen(!mobileMenuOpen);
  };

  const handleMobileLinkClick = () => {
    setMobileMenuOpen(false);
  };

  return (
    <div className="navbar-bg h-[80px] bg-surface-level4 border-b border-border-light rounded-b-[24px]">
      <Container className="h-full">
        <header className="flex items-center justify-between h-full">
          <div>
            <Link href="/">
              <Image
                src="/assets/logos/hero_logo.svg"
                alt="Logo"
                width={30}
                height={30}
                className="h-10 w-auto"
              />
            </Link>
          </div>
          
          <nav className="hidden md:flex items-center space-x-6 font-[700] font-sans text-high-emphasis">
           
            <Link
              href="/market-place"
              className="text-lblm hover:text-white transition-colors"
            >
              Marketplace
            </Link>
            
            
            
            {/* Authentication Components - Client only to prevent hydration issues */}
            <ClientOnly>
              {isInitializing || !isInitialized ? (
                // Show loading state while authentication is initializing
                <div className="flex items-center space-x-2">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-white"></div>
                </div>
              ) : isLoggedIn ? (
                <>
                  <Link
                    href="/dashboard"
                    className="text-lblm hover:text-white transition-colors"
                  >
                    Dashboard
                  </Link>
                  <UserAccountMenu />




                </>
              ) : (
                <Button
                  onClick={handleLoginClick}
                  variant="ghost"
                  className="text-lblm hover:text-white transition-colors"
                >
                  Login
                </Button>
              )}
            </ClientOnly>
          </nav>
          
          <div className="md:hidden">
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-white bg-surface-level1"
                  onClick={handleMobileMenuToggle}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-6 w-6"
                  >
                    <line x1="4" y1="12" x2="20" y2="12" />
                    <line x1="4" y1="6" x2="20" y2="6" />
                    <line x1="4" y1="18" x2="20" y2="18" />
                  </svg>
                </Button>
              </SheetTrigger>
              
              <SheetContent side="right" className="w-[300px] bg-surface-level4 border-l border-border-light">
                <div className="flex flex-col h-full">
                  {/* Mobile Menu Header */}
                  <div className="flex items-center justify-between p-4 border-b border-border-light">
                    <Image
                      src="/assets/logos/hero_logo.svg"
                      alt="Logo"
                      width={30}
                      height={30}
                      className="h-8 w-auto"
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setMobileMenuOpen(false)}
                      className="text-white hover:bg-surface-level1"
                    >
                      
                    </Button>
                  </div>

                  {/* Mobile Navigation Links */}
                  <nav className="flex-1 p-4 space-y-6">
                    <div className="space-y-4">
                      <Link
                        href="/market-place"
                        className="block text-lblm hover:text-white transition-colors font-[700] text-lg"
                        onClick={handleMobileLinkClick}
                      >
                        Marketplace
                      </Link>
                      
                      {/* <Link
                        href="/auctions"
                        className="block text-lblm hover:text-white transition-colors font-[700] text-lg"
                        onClick={handleMobileLinkClick}
                      >
                        Auctions
                      </Link>
                      
                      <Link
                        href="/nfts"
                        className="block text-lblm hover:text-white transition-colors font-[700] text-lg"
                        onClick={handleMobileLinkClick}
                      >
                        NFTs
                      </Link> */}
                    </div>

                    {/* Mobile Authentication Section */}
                    <div className="pt-4 border-t border-border-light">
                      <ClientOnly>
                        {isInitializing || !isInitialized ? (
                          // Show loading state while authentication is initializing
                          <div className="flex items-center justify-center py-4">
                            <div className="h-6 w-6 animate-spin rounded-full border-2 border-gray-300 border-t-white"></div>
                          </div>
                        ) : isLoggedIn ? (
                          <div className="space-y-4">
                            <Link
                              href="/dashboard"
                              className="block text-lblm hover:text-white transition-colors font-[700] text-lg"
                              onClick={handleMobileLinkClick}
                            >
                              Dashboard
                            </Link>
                            <div className="pt-2">
                              <UserAccountMenu />
                            </div>
                          </div>
                        ) : (
                          <Button
                            onClick={(e) => {
                              handleLoginClick(e);
                              handleMobileLinkClick();
                            }}
                            variant="ghost"
                            className="w-full justify-start text-lblm hover:text-white transition-colors font-[700] text-lg p-0 h-auto"
                          >
                            Login
                          </Button>
                        )}
                      </ClientOnly>
                    </div>
                  </nav>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </header>
      </Container>
      
    
    </div>
  );
};

export default DashHeader;
