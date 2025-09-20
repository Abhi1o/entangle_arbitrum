import Image from "next/image";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";

interface TrendingCardProps {
  profileImage: string;
  name: string;
  username: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  floorPrice: string;
  currentBid: string;
  // Enhanced props for futuristic design
  timeRemaining?: string;
  bidCount?: number;
  status?: 'active' | 'ending-soon' | 'hot' | 'new';
  category?: string;
  verified?: boolean;
}

const TrendingCard = ({
  profileImage,
  name,
  username,
  eventTitle,
  eventDate,
  eventTime,
  floorPrice,
  currentBid,
  timeRemaining = "2h 15m",
  bidCount = 0,
  status = 'active',
  category = "Meeting",
  verified = false,
}: TrendingCardProps) => {
  const [imageError, setImageError] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [timeLeft, setTimeLeft] = useState(timeRemaining);
  
  // Use fallback image if there's an error or if the image URL is invalid
  const imageSrc = imageError || !profileImage || profileImage === '' 
    ? "/assets/home-page/person.png" 
    : profileImage;

  // Status-based styling with black/yellow theme
  const getStatusConfig = () => {
    switch (status) {
      case 'hot':
        return {
          gradient: 'from-yellow-500/10 via-yellow-400/5 to-yellow-600/10',
          border: 'border-yellow-500/40',
          glow: 'shadow-yellow-500/30',
          badge: 'bg-gradient-to-r from-yellow-500 to-yellow-400 text-black',
          text: 'text-yellow-400',
          accent: 'bg-yellow-500/20',
          button: 'bg-gradient-to-r from-yellow-500 to-yellow-400 text-black hover:from-yellow-400 hover:to-yellow-300'
        };
      case 'ending-soon':
        return {
          gradient: 'from-yellow-600/15 via-yellow-500/10 to-orange-500/15',
          border: 'border-yellow-500/50',
          glow: 'shadow-yellow-500/40',
          badge: 'bg-gradient-to-r from-yellow-600 to-orange-500 text-white',
          text: 'text-yellow-300',
          accent: 'bg-yellow-500/30',
          button: 'bg-gradient-to-r from-yellow-600 to-orange-500 text-white hover:from-yellow-500 hover:to-orange-400'
        };
      case 'new':
        return {
          gradient: 'from-yellow-400/8 via-yellow-500/5 to-yellow-600/8',
          border: 'border-yellow-400/35',
          glow: 'shadow-yellow-400/25',
          badge: 'bg-gradient-to-r from-yellow-400 to-yellow-500 text-black',
          text: 'text-yellow-300',
          accent: 'bg-yellow-400/20',
          button: 'bg-gradient-to-r from-yellow-400 to-yellow-500 text-black hover:from-yellow-300 hover:to-yellow-400'
        };
      default:
        return {
          gradient: 'from-gray-900/20 via-black/10 to-gray-800/20',
          border: 'border-yellow-500/25',
          glow: 'shadow-yellow-500/20',
          badge: 'bg-gradient-to-r from-gray-700 to-gray-600 text-yellow-400',
          text: 'text-yellow-400',
          accent: 'bg-yellow-500/15',
          button: 'bg-gradient-to-r from-gray-700 to-gray-600 text-yellow-400 hover:from-gray-600 hover:to-gray-500'
        };
    }
  };

  const statusConfig = getStatusConfig();

  return (
    <motion.div
      className="relative group cursor-pointer"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      whileHover={{ y: -8 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
    >
      {/* Dark professional background with yellow accents */}
      <div className={`
        relative overflow-hidden rounded-2xl p-6
        bg-gradient-to-br from-black/90 via-gray-900/80 to-black/90
        backdrop-blur-xl border ${statusConfig.border}
        shadow-2xl ${isHovered ? statusConfig.glow : 'shadow-black/50'}
        transition-all duration-500 ease-out
        ${isHovered ? 'scale-105' : 'scale-100'}
        group-hover:border-yellow-500/60
      `}>
        
        {/* Animated background pattern with yellow accents */}
        <div className="absolute inset-0 opacity-20">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-yellow-500/10 to-transparent transform -skew-x-12 animate-pulse"></div>
        </div>
        
        {/* Subtle yellow grid pattern */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute inset-0" style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, rgba(255, 255, 0, 0.3) 1px, transparent 0)`,
            backgroundSize: '20px 20px'
          }}></div>
        </div>

        {/* Status badge */}
        <div className="absolute top-4 right-4 z-10">
          <motion.div
            className={`px-3 py-1.5 rounded-full text-xs font-bold ${statusConfig.badge} shadow-lg border border-yellow-500/20`}
            animate={{ scale: isHovered ? 1.1 : 1 }}
            transition={{ duration: 0.2 }}
          >
            {status === 'hot' ? '🔥 HOT' : 
             status === 'ending-soon' ? '⏰ ENDING' :
             status === 'new' ? '✨ NEW' : '● LIVE'}
          </motion.div>
        </div>

        {/* Category badge */}
        <div className="absolute top-4 left-4 z-10">
          <div className="px-3 py-1.5 rounded-lg bg-black/40 backdrop-blur-sm text-xs font-medium text-yellow-400 border border-yellow-500/30">
            {category}
          </div>
        </div>

        {/* Profile section with enhanced styling */}
        <div className="flex items-center mb-6 mt-8">
          <motion.div 
            className="relative"
            animate={{ scale: isHovered ? 1.05 : 1 }}
            transition={{ duration: 0.3 }}
          >
            <div className="relative rounded-full overflow-hidden w-16 h-16 border-2 border-yellow-500/30 group-hover:border-yellow-400/60 transition-all duration-300">
              <Image
                width={64}
                height={64}
                src={imageSrc}
                alt={`${name}'s profile`}
                className="w-full h-full object-cover"
                onError={() => setImageError(true)}
                unoptimized={imageSrc.startsWith('/assets/')}
              />
              {/* Verified badge */}
              {verified && (
                <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-yellow-500 rounded-full flex items-center justify-center border-2 border-black">
                  <svg className="w-3 h-3 text-black" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                </div>
              )}
            </div>
            {/* Glow effect behind profile */}
            <div className={`absolute inset-0 rounded-full ${statusConfig.glow} blur-xl opacity-0 group-hover:opacity-60 transition-opacity duration-300`}></div>
          </motion.div>
          
          <div className="ml-4 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="text-white text-lg font-bold">{name}</h3>
              {verified && (
                <svg className="w-4 h-4 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 00-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              )}
            </div>
            <p className="text-yellow-400/70 text-sm font-medium">@{username}</p>
          </div>
        </div>

        {/* Event title with enhanced typography */}
        <motion.h2 
          className="text-white text-xl font-bold mb-4 leading-tight"
          animate={{ y: isHovered ? -2 : 0 }}
          transition={{ duration: 0.3 }}
        >
          {eventTitle}
        </motion.h2>

        {/* Event details with yellow accent icons */}
        <div className="space-y-3 mb-6">
          <div className="flex items-center gap-3 text-white/90">
            <div className="w-8 h-8 rounded-lg bg-yellow-500/20 flex items-center justify-center border border-yellow-500/30">
              <svg className="w-4 h-4 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <span className="text-sm font-medium">{eventDate}</span>
          </div>
          <div className="flex items-center gap-3 text-white/90">
            <div className="w-8 h-8 rounded-lg bg-yellow-500/20 flex items-center justify-center border border-yellow-500/30">
              <svg className="w-4 h-4 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <span className="text-sm font-medium">{eventTime}</span>
          </div>
        </div>

        {/* Enhanced pricing section with yellow accents */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <motion.div 
            className="bg-black/40 backdrop-blur-sm rounded-xl p-4 border border-yellow-500/20 group-hover:border-yellow-400/40 transition-all duration-300"
            animate={{ scale: isHovered ? 1.02 : 1 }}
            transition={{ duration: 0.2 }}
          >
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse"></div>
              <p className="text-xs text-yellow-400/80 font-bold uppercase tracking-wide">FLOOR PRICE</p>
            </div>
            <p className="text-white text-lg font-bold">{floorPrice}</p>
          </motion.div>
          
          <motion.div 
            className="bg-black/40 backdrop-blur-sm rounded-xl p-4 border border-yellow-500/20 group-hover:border-yellow-400/40 transition-all duration-300"
            animate={{ scale: isHovered ? 1.02 : 1 }}
            transition={{ duration: 0.2, delay: 0.1 }}
          >
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse"></div>
              <p className="text-xs text-yellow-400/80 font-bold uppercase tracking-wide">CURRENT BID</p>
            </div>
            <p className="text-white text-lg font-bold">{currentBid}</p>
            {bidCount > 0 && (
              <p className="text-xs text-yellow-400/70 mt-1 font-medium">{bidCount} bid{bidCount !== 1 ? 's' : ''}</p>
            )}
          </motion.div>
        </div>

        {/* Time remaining with animated countdown */}
        <motion.div 
          className="flex items-center justify-between bg-black/50 backdrop-blur-sm rounded-xl p-4 border border-yellow-500/20 group-hover:border-yellow-400/40 transition-all duration-300 mb-4"
          animate={{ y: isHovered ? -2 : 0 }}
          transition={{ duration: 0.3 }}
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-yellow-500/20 flex items-center justify-center border border-yellow-500/30">
              <svg className="w-4 h-4 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <span className="text-sm text-yellow-400/90 font-medium">Time Remaining</span>
          </div>
          <span className={`text-sm font-bold ${statusConfig.text} px-2 py-1 rounded-lg ${statusConfig.accent}`}>{timeLeft}</span>
        </motion.div>

        {/* Professional Action Button */}
        <motion.button
          className={`w-full py-3 px-4 rounded-xl font-bold text-sm transition-all duration-300 ${statusConfig.button} shadow-lg hover:shadow-xl`}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          {status === 'hot' ? '🔥 Place Bid' : 
           status === 'ending-soon' ? '⏰ Bid Now' :
           status === 'new' ? '✨ Join Auction' : 'View Details'}
        </motion.button>

        {/* Hover effect overlay */}
        <motion.div
          className="absolute inset-0 bg-gradient-to-r from-transparent via-yellow-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"
          initial={{ x: '-100%' }}
          animate={{ x: isHovered ? '100%' : '-100%' }}
          transition={{ duration: 0.8, ease: "easeInOut" }}
        />
      </div>
    </motion.div>
  );
};

export default TrendingCard;
