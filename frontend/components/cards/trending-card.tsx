import Image from "next/image";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { RiVerifiedBadgeFill } from "react-icons/ri";
import { FaXTwitter } from "react-icons/fa6";

interface TrendingCardProps {
  profileImage: string;
  name: string;
  username: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  floorPrice: string;
  currentBid: string;
  // Enhanced props for modern design
  timeRemaining?: string;
  bidCount?: number;
  status?: 'active' | 'ending-soon' | 'hot' | 'new';
  category?: string;
  verified?: boolean;
  followers?: number;
  posts?: number;
  onBid?: () => void;
  bidderCount?: number;
  // Time calculation props
  endTime?: number; // Unix timestamp in milliseconds
  startTime?: number; // Unix timestamp in milliseconds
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
  followers = 0,
  posts = 0,
  onBid,
  bidderCount = 0,
  endTime,
  startTime,
}: TrendingCardProps) => {
  const [imageError, setImageError] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [timeLeft, setTimeLeft] = useState(timeRemaining);
  const [isEnded, setIsEnded] = useState(false);
  
  // Real-time time remaining calculation
  useEffect(() => {
    if (!endTime) {
      setTimeLeft(timeRemaining);
      return;
    }

    const calculateTimeRemaining = () => {
      const now = Date.now();
      const timeDiff = endTime - now;
      
      if (timeDiff <= 0) {
        setIsEnded(true);
        setTimeLeft("Ended");
        return;
      }

      const days = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((timeDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((timeDiff % (1000 * 60)) / 1000);

      let timeString = "";
      if (days > 0) {
        timeString = `${days}d ${hours}h ${minutes}m`;
      } else if (hours > 0) {
        timeString = `${hours}h ${minutes}m`;
      } else if (minutes > 0) {
        timeString = `${minutes}m ${seconds}s`;
      } else {
        timeString = `${seconds}s`;
      }

      setTimeLeft(timeString);
      setIsEnded(false);
    };

    // Calculate immediately
    calculateTimeRemaining();

    // Update every second
    const interval = setInterval(calculateTimeRemaining, 1000);

    return () => clearInterval(interval);
  }, [endTime, timeRemaining]);

  // Use fallback image if there's an error or if the image URL is invalid
  const imageSrc = imageError || !profileImage || profileImage === '' 
    ? "/assets/home-page/person.png" 
    : profileImage;

  // Dynamic status calculation based on real-time data
  const getDynamicStatus = () => {
    if (isEnded) return 'ended';
    
    if (endTime) {
      const now = Date.now();
      const timeDiff = endTime - now;
      const hoursRemaining = timeDiff / (1000 * 60 * 60);
      
      if (hoursRemaining <= 0.5) return 'ending-soon'; // Less than 30 minutes
      if (hoursRemaining <= 2) return 'hot'; // Less than 2 hours
    }
    
    return status; // Use passed status as fallback
  };

  // Status-based styling with modern dark theme
  const getStatusConfig = () => {
    const dynamicStatus = getDynamicStatus();
    
    switch (dynamicStatus) {
      case 'hot':
        return {
          border: 'border-orange-500/40',
          badge: 'bg-orange-500 text-white',
          text: 'text-orange-400',
          accent: 'bg-orange-500/20',
          button: 'bg-orange-500 text-white hover:bg-orange-600'
        };
      case 'ending-soon':
        return {
          border: 'border-red-500/40',
          badge: 'bg-red-500 text-white',
          text: 'text-red-400',
          accent: 'bg-red-500/20',
          button: 'bg-red-500 text-white hover:bg-red-600'
        };
      case 'ended':
        return {
          border: 'border-gray-500/40',
          badge: 'bg-gray-500 text-white',
          text: 'text-gray-400',
          accent: 'bg-gray-500/20',
          button: 'bg-gray-500 text-white hover:bg-gray-600'
        };
      case 'new':
        return {
          border: 'border-green-500/40',
          badge: 'bg-green-500 text-white',
          text: 'text-green-400',
          accent: 'bg-green-500/20',
          button: 'bg-green-500 text-white hover:bg-green-600'
        };
      default:
        return {
          border: 'border-gray-600/30',
          badge: 'bg-gray-600 text-white',
          text: 'text-gray-400',
          accent: 'bg-gray-600/20',
          button: 'bg-[#3A3A3A] text-white hover:bg-[#4A4A4A]'
        };
    }
  };

  const statusConfig = getStatusConfig();

  const handleBid = () => {
    if (onBid) {
      onBid();
    }
  };

  return (
    <motion.div
      className="relative group cursor-pointer"
      whileHover={{ y: -8, scale: 1.02 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      {/* Clean Card Container */}
      <div className={`
        relative overflow-hidden rounded-[35px]
        bg-[#222222]
        border border-gray-700/50
        shadow-lg shadow-black
      `}>
        
        {/* Profile Image Section */}
        <div className="relative w-full aspect-square p-2">
          <div className="w-full h-full rounded-[30px] overflow-hidden border-2 border-gray-700/30 shadow-lg shadow-black/40 ">
          <Image
              width={400}
              height={400}
            src={imageSrc}
            alt={`${name}'s profile`}
            className="w-full h-full object-cover"
            onError={() => setImageError(true)}
                unoptimized={imageSrc.startsWith('/assets/')}
          />
        </div>

          {/* Status Badge */}
          <div className="absolute top-4 right-4 z-10">
            <div className={`px-3 py-1.5 rounded-full text-xs font-bold ${statusConfig.badge}`}>
              {getDynamicStatus() === 'hot' ? '🔥 HOT' : 
               getDynamicStatus() === 'ending-soon' ? '⏰ ENDING' :
               getDynamicStatus() === 'ended' ? '⏹️ ENDED' :
               getDynamicStatus() === 'new' ? '✨ NEW' : '● LIVE'}
            </div>
          </div>

          
        </div>

        {/* Content Section */}
        <div className="p-6 space-y-4">
          {/* Name and Verification */}
          <div className="flex items-center gap-2">
            <h3 className="text-white text-xl font-bold">{name}</h3>
            
              <div className="">
                <RiVerifiedBadgeFill color="skyblue" />
              </div>
            {/* Twitter/X Icon */}
          <div className="flex items-center gap-2">
            <a 
              href={`https://x.com/${username}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-gray-400 hover:text-white transition-colors duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              <FaXTwitter className="w-4 h-4" />
             
            </a>
          </div>

            
      </div>

          

          {/* Event Title */}
          <h2 className="text-white text-lg font-semibold leading-tight">
        {eventTitle}
      </h2>

          {/* Event Details */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-gray-300">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span className="text-sm">{eventDate}</span>
            </div>
            <div className="flex items-center gap-2 text-gray-300">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-sm">{eventTime}</span>
            </div>
      </div>

          {/* Pricing Section */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-gray-800/50 rounded-xl p-3">
              <p className="text-xs text-gray-400 font-medium mb-1">Floor Price</p>
              <p className="text-white text-sm font-bold">{floorPrice}</p>
            </div>
            <div className="bg-gray-800/50 rounded-xl p-3">
              <p className="text-xs text-gray-400 font-medium mb-1">Current Bid</p>
              <p className="text-white text-sm font-bold">{currentBid}</p>
              {bidCount > 0 && (
                <p className="text-xs text-gray-400 mt-1">{bidCount} bid{bidCount !== 1 ? 's' : ''}</p>
              )}
          </div>
        </div>

          {/* Time Remaining */}
          <div className="flex items-center justify-between bg-gray-800/50 rounded-xl p-3">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-sm text-gray-300">Time Remaining</span>
            </div>
            <span className={`text-sm font-bold ${statusConfig.text} px-2 py-1 rounded-lg ${statusConfig.accent}`}>
              {timeLeft}
            </span>
          </div>
          
          {/* Metrics and Bid Button */}
          <div className="flex items-center justify-between">
            {/* Metrics Section */}
            <div className="flex items-center gap-4">
              {/* Bidders Count */}
              <div className="flex items-center gap-1">
                <div className="w-4 h-4 text-gray-400">
                  <svg fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
                  </svg>
                </div>
                <span className="text-gray-300 text-sm font-medium">{bidderCount}</span>
              </div>

              {/* Posts/Items Count */}
              <div className="flex items-center gap-1">
                <div className="w-4 h-4 text-gray-400">
                  <svg fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 0v12h8V4H6z" clipRule="evenodd" />
                  </svg>
                </div>
                <span className="text-gray-300 text-sm font-medium">{posts}</span>
              </div>
            </div>

            {/* Bid Now Button */}
            <motion.button
              onClick={handleBid}
              disabled={isEnded}
              className={`
                flex items-center gap-2 px-4 py-2 rounded-xl font-medium text-sm
                transition-all duration-200
                ${isEnded ? 'bg-gray-500 text-gray-300 cursor-not-allowed' : statusConfig.button}
              `}
              whileHover={!isEnded ? { scale: 1.05 } : {}}
              whileTap={!isEnded ? { scale: 0.95 } : {}}
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
              </svg>
              {isEnded ? 'Auction Ended' : 'Bid Now'}
            </motion.button>
          </div>
        </div>

      </div>
    </motion.div>
  );
};

export default TrendingCard;
