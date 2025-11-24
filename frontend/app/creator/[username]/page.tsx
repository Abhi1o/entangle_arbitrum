"use client"

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import CreatorProfileHeader from '@/components/creator/CreatorProfileHeader';
import DashHeader from '@/components/layout/DashHeader';
import Footer from '@/components/layout/footer';
import Container from '@/components/layout/container';
import dynamic from 'next/dynamic';
import type { TwitterUserData } from '@/lib/metadata-service';

// Loading component
const LoadingCard = () => (
  <div className="bg-gradient-to-br from-white/[0.08] to-white/[0.02] backdrop-blur-xl rounded-3xl border border-white/10 p-6 shadow-2xl h-96 flex items-center justify-center">
    <div className="w-8 h-8 border-4 border-[#FEDE9D] border-t-transparent rounded-full animate-spin" />
  </div>
);

// Dynamically import components to avoid SSR issues
const CreatorTokenChart = dynamic(() => import('@/components/creator/CreatorTokenChart'), {
  ssr: false,
  loading: () => <LoadingCard />
});

const CreatorTokenSwap = dynamic(() => import('@/components/creator/CreatorTokenSwap'), {
  ssr: false,
  loading: () => <LoadingCard />
});

const CreatorUpcomingEvents = dynamic(() => import('@/components/creator/CreatorUpcomingEvents'), {
  ssr: false,
  loading: () => <LoadingCard />
});

const CreatorTelegramAccess = dynamic(() => import('@/components/creator/CreatorTelegramAccess'), {
  ssr: false,
  loading: () => <LoadingCard />
});

const CreatorTokenHolders = dynamic(() => import('@/components/creator/CreatorTokenHolders'), {
  ssr: false,
  loading: () => <LoadingCard />
});

const CreatorRecentActivity = dynamic(() => import('@/components/creator/CreatorRecentActivity'), {
  ssr: false,
  loading: () => <LoadingCard />
});

export default function CreatorProfilePage() {
  const params = useParams();
  const username = params?.username as string;
  const { twitterData } = useAuth();

  const [creatorData, setCreatorData] = useState<TwitterUserData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'trading' | 'events' | 'community'>('overview');

  useEffect(() => {
    // Load creator data from localStorage or API
    const loadCreatorData = () => {
      try {
        // First, check if this is the current user's profile
        if (twitterData && twitterData.username === username) {
          setCreatorData(twitterData);
          setIsLoading(false);
          return;
        }

        // Try to load from localStorage (cached profiles)
        const cachedProfiles = localStorage.getItem('cached_creator_profiles');
        if (cachedProfiles) {
          const profiles = JSON.parse(cachedProfiles);
          const profile = profiles[username];
          if (profile) {
            setCreatorData(profile);
            setIsLoading(false);
            return;
          }
        }

        // If not found, create a placeholder using the correct TwitterUserData structure
        // In production, you'd fetch from your backend API
        setCreatorData({
          username: username,
          displayName: username,
          profileImageUrl: '/assets/home-page/person.png',
          followersCount: 0,
          followingCount: 0,
          tweetCount: 0,
          bio: 'Creator profile',
          verified: false,
          twitterId: username,
          source: 'cache',
          timestamp: new Date().toISOString(),
          rawJson: {}
        });
        setIsLoading(false);
      } catch (error) {
        console.error('Failed to load creator data:', error);
        setIsLoading(false);
      }
    };

    loadCreatorData();
  }, [username, twitterData]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black">
        <DashHeader />
        <div className="flex items-center justify-center py-20">
          <div className="flex flex-col items-center space-y-4">
            <div className="w-12 h-12 border-4 border-[#FEDE9D] border-t-transparent rounded-full animate-spin" />
            <p className="text-white/60 text-sm">Loading creator profile...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!creatorData) {
    return (
      <div className="min-h-screen bg-black">
        <DashHeader />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-white mb-2">Creator Not Found</h1>
            <p className="text-white/60">The creator profile you're looking for doesn't exist.</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black">
      <DashHeader />

      {/* Background gradient */}
      <div className="fixed inset-0 bg-gradient-to-br from-[#FEDE9D]/5 via-transparent to-transparent pointer-events-none" />

      <Container className="py-8 sm:py-10">
        {/* Profile Header */}
        <CreatorProfileHeader creatorData={creatorData} />

        {/* Navigation Tabs */}
        <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
          {[
            { id: 'overview', label: 'Overview', icon: '📊' },
            { id: 'trading', label: 'Trading', icon: '💱' },
            { id: 'events', label: 'Events', icon: '📅' },
            { id: 'community', label: 'Community', icon: '👥' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-6 py-3 rounded-xl font-semibold text-sm whitespace-nowrap transition-all ${
                activeTab === tab.id
                  ? 'bg-gradient-to-r from-[#FEDE9D] to-[#E5C784] text-black shadow-lg'
                  : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white border border-white/10'
              }`}
            >
              <span className="mr-2">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column - Main Content */}
            <div className="lg:col-span-2 space-y-8">
              <CreatorTokenChart username={username} />
              <CreatorRecentActivity username={username} />
            </div>

            {/* Right Column - Sidebar */}
            <div className="lg:col-span-1 space-y-8">
              <CreatorTokenSwap username={username} creatorData={creatorData} />
              <CreatorTokenHolders username={username} />
            </div>
          </div>
        )}

        {activeTab === 'trading' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              <CreatorTokenChart username={username} />
              <CreatorRecentActivity username={username} />
              <CreatorTokenHolders username={username} />
            </div>
            <div className="lg:col-span-1 space-y-8">
              <CreatorTokenSwap username={username} creatorData={creatorData} />
            </div>
          </div>
        )}

        {activeTab === 'events' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              <CreatorUpcomingEvents username={username} />
            </div>
            <div className="lg:col-span-1 space-y-8">
              <CreatorTelegramAccess username={username} creatorData={creatorData} />
              <CreatorTokenSwap username={username} creatorData={creatorData} />
            </div>
          </div>
        )}

        {activeTab === 'community' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              <CreatorTokenHolders username={username} />
              <CreatorRecentActivity username={username} />
            </div>
            <div className="lg:col-span-1 space-y-8">
              <CreatorTelegramAccess username={username} creatorData={creatorData} />
            </div>
          </div>
        )}
      </Container>

      <Footer />
    </div>
  );
}
