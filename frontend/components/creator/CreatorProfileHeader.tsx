"use client"

import { useState } from 'react';
import { Twitter, CheckCircle, Globe, Link2, Bell, BellOff, Share2, Users, MessageCircle, TrendingUp, Award, Star } from 'lucide-react';
import type { TwitterUserData } from '@/lib/metadata-service';
import { toast } from 'sonner';

interface CreatorProfileHeaderProps {
  creatorData: TwitterUserData;
}

export default function CreatorProfileHeader({ creatorData }: CreatorProfileHeaderProps) {
  const [isFollowing, setIsFollowing] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  const handleFollow = () => {
    setIsFollowing(!isFollowing);
    toast.success(isFollowing ? 'Unfollowed creator' : 'Following creator');
  };

  const handleNotifications = () => {
    if (!isFollowing) {
      toast.error('Follow this creator to enable notifications');
      return;
    }
    setNotificationsEnabled(!notificationsEnabled);
    toast.success(notificationsEnabled ? 'Notifications disabled' : 'Notifications enabled');
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Profile link copied to clipboard');
    } catch (error) {
      toast.error('Failed to copy link');
    }
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  return (
    <div className="relative">
      {/* Cover Image with Gradient Overlay */}
      <div className="relative h-48 sm:h-64 -mx-4 sm:-mx-6 lg:-mx-8 mb-20 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#FEDE9D]/20 via-purple-500/10 to-blue-500/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />

        {/* Profile Image - Overlapping Cover */}
        <div className="absolute -bottom-16 left-4 sm:left-6 lg:left-8">
          <div className="relative">
            <div className="w-32 h-32 rounded-3xl bg-gradient-to-br from-[#FEDE9D] to-[#E5C784] p-1">
              <img
                src={creatorData.profileImageUrl || '/assets/home-page/person.png'}
                alt={creatorData.displayName}
                className="w-full h-full rounded-3xl object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/assets/home-page/person.png';
                }}
              />
            </div>
            {creatorData.verified && (
              <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center ring-4 ring-black shadow-lg">
                <CheckCircle className="w-6 h-6 text-white fill-current" />
              </div>
            )}
            {/* Achievement Badge */}
            <div className="absolute -top-2 -right-2 w-10 h-10 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center ring-4 ring-black shadow-lg">
              <Award className="w-5 h-5 text-white" />
            </div>
          </div>
        </div>

        {/* Action Buttons - Top Right */}
        <div className="absolute top-4 right-4 sm:right-6 lg:right-8 flex items-center gap-2">
          <button
            onClick={handleShare}
            className="w-10 h-10 bg-black/60 backdrop-blur-xl hover:bg-white/20 rounded-full flex items-center justify-center transition-all border border-white/10"
          >
            <Share2 className="w-4 h-4 text-white" />
          </button>
          <button
            onClick={handleNotifications}
            className={`w-10 h-10 backdrop-blur-xl rounded-full flex items-center justify-center transition-all border ${
              notificationsEnabled
                ? 'bg-[#FEDE9D]/20 border-[#FEDE9D] text-[#FEDE9D]'
                : 'bg-black/60 border-white/10 text-white hover:bg-white/20'
            }`}
          >
            {notificationsEnabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
          </button>
          <button
            onClick={handleFollow}
            className={`px-6 py-2 rounded-full font-semibold transition-all text-sm shadow-lg flex items-center gap-2 ${
              isFollowing
                ? 'bg-white/10 hover:bg-white/20 text-white border border-white/20'
                : 'bg-gradient-to-r from-[#FEDE9D] to-[#E5C784] hover:from-[#FFE5A8] hover:to-[#EDD094] text-black'
            }`}
          >
            <Users className="w-4 h-4" />
            {isFollowing ? 'Following' : 'Follow'}
          </button>
        </div>
      </div>

      {/* Profile Info */}
      <div className="space-y-6">
        {/* Name and Username */}
        <div>
          <div className="flex items-start justify-between gap-4 mb-2">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2 tracking-tight">
                {creatorData.displayName}
              </h1>
              <div className="flex items-center gap-3 text-white/60">
                <div className="flex items-center gap-2">
                  <Twitter className="w-4 h-4" />
                  <span className="text-sm">@{creatorData.username}</span>
                </div>
                {/* Social Links */}
                <div className="flex items-center gap-2">
                  <button className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all">
                    <Globe className="w-3.5 h-3.5 text-white/70" />
                  </button>
                  <button className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all">
                    <Link2 className="w-3.5 h-3.5 text-white/70" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Bio */}
          {creatorData.bio && (
            <p className="text-white/80 text-base leading-relaxed max-w-3xl mb-4">
              {creatorData.bio}
            </p>
          )}

          {/* Badges/Tags */}
          <div className="flex flex-wrap gap-2 mb-4">
            <span className="px-3 py-1 bg-gradient-to-r from-purple-500/20 to-blue-500/20 border border-purple-500/30 rounded-full text-purple-300 text-xs font-medium flex items-center gap-1.5">
              <Star className="w-3 h-3" />
              Top Creator
            </span>
            <span className="px-3 py-1 bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/30 rounded-full text-green-300 text-xs font-medium flex items-center gap-1.5">
              <TrendingUp className="w-3 h-3" />
              Trending
            </span>
            <span className="px-3 py-1 bg-gradient-to-r from-[#FEDE9D]/20 to-orange-500/20 border border-[#FEDE9D]/30 rounded-full text-[#FEDE9D] text-xs font-medium flex items-center gap-1.5">
              <MessageCircle className="w-3 h-3" />
              Active Community
            </span>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-gradient-to-br from-white/[0.08] to-white/[0.02] backdrop-blur-xl rounded-2xl border border-white/10 p-4 hover:border-white/20 transition-all">
            <div className="text-white/50 text-xs font-medium uppercase tracking-wider mb-1.5">Followers</div>
            <div className="text-white text-2xl font-bold">{formatNumber(creatorData.followersCount || 0)}</div>
            <div className="text-green-400 text-xs font-medium mt-1 flex items-center gap-1">
              <TrendingUp className="w-3 h-3" />
              +12.5%
            </div>
          </div>

          <div className="bg-gradient-to-br from-white/[0.08] to-white/[0.02] backdrop-blur-xl rounded-2xl border border-white/10 p-4 hover:border-white/20 transition-all">
            <div className="text-white/50 text-xs font-medium uppercase tracking-wider mb-1.5">Posts</div>
            <div className="text-white text-2xl font-bold">{formatNumber(creatorData.tweetCount || 0)}</div>
            <div className="text-white/40 text-xs mt-1">Total tweets</div>
          </div>

          <div className="bg-gradient-to-br from-white/[0.08] to-white/[0.02] backdrop-blur-xl rounded-2xl border border-white/10 p-4 hover:border-white/20 transition-all">
            <div className="text-white/50 text-xs font-medium uppercase tracking-wider mb-1.5">Token Holders</div>
            <div className="text-white text-2xl font-bold">{formatNumber(Math.floor(Math.random() * 1000 + 500))}</div>
            <div className="text-green-400 text-xs font-medium mt-1 flex items-center gap-1">
              <TrendingUp className="w-3 h-3" />
              +8.2%
            </div>
          </div>

          <div className="bg-gradient-to-br from-white/[0.08] to-white/[0.02] backdrop-blur-xl rounded-2xl border border-white/10 p-4 hover:border-white/20 transition-all">
            <div className="text-white/50 text-xs font-medium uppercase tracking-wider mb-1.5">Market Cap</div>
            <div className="text-white text-2xl font-bold">${formatNumber(Math.floor(Math.random() * 500000 + 100000))}</div>
            <div className="text-green-400 text-xs font-medium mt-1 flex items-center gap-1">
              <TrendingUp className="w-3 h-3" />
              +15.3%
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
