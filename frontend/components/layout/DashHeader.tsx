"use client";

import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { useModal } from "@getpara/react-sdk";
import Container from "@/components/layout/container";
import { UserAccountMenu, UserMetadataFetcher } from "@/components/auth";
import { useAuth } from "@/hooks/use-auth";
import { ClientOnly } from "@/components/auth/ClientOnly";

// Temporary debug component
const AuthFlowDebug = () => {
  const { isLoggedIn, backendSession, isSessionSyncing } = useAuth();
  
  if (!isLoggedIn) return null;
  
  return (
    <div className="fixed top-20 right-4 bg-black/80 text-white p-3 rounded-lg text-xs z-50">
      <div>🔐 Logged In: {isLoggedIn ? 'Yes' : 'No'}</div>
      <div>🔄 Session Syncing: {isSessionSyncing ? 'Yes' : 'No'}</div>
      <div>✅ Backend Session: {backendSession?.success ? 'Yes' : 'No'}</div>
      <div>📊 Metadata Fetcher: Active</div>
    </div>
  );
};

const DashHeader = () => {
  const { openModal } = useModal();
  const { isLoggedIn } = useAuth();

  const handleLoginClick = (e: React.MouseEvent) => {
    e.preventDefault();
    openModal();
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
              {isLoggedIn ? (
                <>
                  <Link
                    href="/dashboard"
                    className="text-lblm hover:text-white transition-colors"
                  >
                    Dashboard
                  </Link>
                  <UserAccountMenu />
                  
                  {/* UserMetadataFetcher runs in background after login */}
                  <UserMetadataFetcher />
                  
                  {/* Temporary debug component */}
                  <AuthFlowDebug />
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
            {/* Mobile menu button would go here */}
            <Button
              variant="ghost"
              size="icon"
              className="text-white bg-surface-level1"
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
          </div>
        </header>
      </Container>
      
      {/* Debug component outside nav for visibility */}
      {isLoggedIn && <AuthFlowDebug />}
    </div>
  );
};

export default DashHeader;
