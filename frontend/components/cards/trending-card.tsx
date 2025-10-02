import Image from "next/image";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { RiVerifiedBadgeFill } from "react-icons/ri";
import { HiOutlineSlash } from "react-icons/hi2";
import { FaXTwitter } from "react-icons/fa6";
import Link from "next/link";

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
  status?: "active" | "ending-soon" | "hot" | "new";
  category?: string;
  verified?: boolean;
  followers?: number;
  posts?: number;
  onBid?: () => void;
  bidderCount?: number;
  // Time calculation props
  endTime?: number; // Unix timestamp in milliseconds
  startTime?: number; // Unix timestamp in milliseconds
  // Navigation prop
  auctionId?: number;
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
  status = "active",
  category = "Meeting",
  verified = false,
  followers = 0,
  posts = 0,
  onBid,
  bidderCount = 0,
  endTime,
  startTime,
  auctionId,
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
      const hours = Math.floor(
        (timeDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
      );
      const minutes = Math.floor((timeDiff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((timeDiff % (1000 * 60)) / 1000);

      let timeString = "";
      if (days > 0) {
        timeString = `${days}d ${hours}h ${minutes}m`;
      } else if (hours > 0) {
        timeString = `${hours}h ${minutes}m`;
      } else if (minutes > 0) {
        timeString = `${minutes}m`;
      } else {
        timeString = "Less than 1m";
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
  const imageSrc =
    imageError || !profileImage || profileImage === ""
    ? "/assets/home-page/person.png" 
    : profileImage;

  // Check if it's an external URL (Twitter, etc.) that needs special handling
  const isExternalUrl = imageSrc.startsWith('http') && !imageSrc.startsWith('/');

  // Dynamic status calculation based on real-time data
  const getDynamicStatus = () => {
    if (isEnded) return "ended";
    
    if (endTime) {
      const now = Date.now();
      const timeDiff = endTime - now;
      const hoursRemaining = timeDiff / (1000 * 60 * 60);
      
      if (hoursRemaining <= 0.5) return "ending-soon"; // Less than 30 minutes
      if (hoursRemaining <= 2) return "hot"; // Less than 2 hours
    }
    
    return status; // Use passed status as fallback
  };

  // Status-based styling with modern dark theme
  const getStatusConfig = () => {
    const dynamicStatus = getDynamicStatus();
    
    switch (dynamicStatus) {
      case "hot":
        return {
          border: "border-orange-500/40",
          badge: "bg-orange-500 text-white",
          text: "text-orange-400",
          accent: "bg-orange-500/20",
          button: "bg-orange-500 text-white",
        };
      case "ending-soon":
        return {
          border: "border-red-500/40",
          badge: "bg-red-500 text-white",
          text: "text-red-400",
          accent: "bg-red-500/20",
          button: "bg-red-500 text-white",
        };
      case "ended":
        return {
          border: "border-gray-500/40",
          badge: "bg-gray-500 text-white",
          text: "text-gray-400",
          accent: "bg-gray-500/20",
          button: "bg-gray-500 text-white",
        };
      case "new":
        return {
          border: "border-green-500/40",
          badge: "bg-green-500 text-white",
          text: "text-green-400",
          accent: "bg-green-500/20",
          button: "bg-green-500 text-white",
        };
      default:
        return {
          border: "border-gray-600/30",
          badge: "bg-gray-600 text-white",
          text: "text-gray-400",
          accent: "bg-gray-600/20",
          button: "bg-[#3A3A3A] text-white",
        };
    }
  };

  const statusConfig = getStatusConfig();

  const handleBid = () => {
    if (onBid) {
      onBid();
    }
  };

  const CardContent = () => (
    <motion.div
      className="relative group cursor-pointer overflow-hidden"
    >
      {/* Futuristic Card Container */}
      <div
        className={`
        relative overflow-hidden rounded-[35px]
        bg-[#222222]
        backdrop-blur-xl
        border border-white/10 hover:border-[#614b27] transition-all duration-300
        shadow-2xl shadow-black/50
        before:absolute before:inset-0 before:rounded-[35px]  
        hover:before:bg-gradient-to-t from-transparent via-[#171717] to-[#1a1a1a]
      `}
      >
        {/* Enhanced Profile Image Section */}
        <div className="relative w-full aspect-square p-2">
          <div className="relative w-full h-full rounded-[30px] overflow-hidden border border-gray-700/20 shadow-2xl shadow-black/60">
            {/* Gradient overlay for depth */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/60 z-10" />

          {isExternalUrl ? (
            <img
              src={imageSrc}
              alt={`${name}'s profile`}
              className="w-full h-full object-cover"
              onError={() => setImageError(true)}
              loading="lazy"
            />
          ) : (
            <Image
              width={400}
              height={400}
              src={imageSrc}
              alt={`${name}'s profile`}
              className="w-full h-full object-cover"
              onError={() => setImageError(true)}
              unoptimized={imageSrc.startsWith("/assets/")}
            />
          )}

            {/* Subtle inner glow effect */}
            <div className="absolute inset-0 rounded-[30px] shadow-inner shadow-white/5" />
        </div>

          {/* Enhanced Status Badge */}
          <div className="absolute top-4 right-4 z-20">
            <motion.div
              className={`px-3 py-1 rounded-full text-xs font-semibold  bg-white/10 border border-white/10 shadow-lg ${statusConfig.badge}`}
              transition={{ duration: 0.2 }}
            >
              <div className="flex items-center gap-1.5">
                {getDynamicStatus() === "hot" ? (
                  <>
                    <motion.span
                      animate={{ rotate: [0, 10, -10, 0] }}
                      transition={{ duration: 1, repeat: Infinity }}
                    >
                      🔥
                    </motion.span>
                    <span>HOT</span>
                  </>
                ) : getDynamicStatus() === "ending-soon" ? (
                  <>
                    <motion.span
                      animate={{ scale: [1, 1.1, 1] }}
                      transition={{ duration: 1, repeat: Infinity }}
                    >
                      ⏰
                    </motion.span>
                    <span>ENDING</span>
                  </>
                ) : getDynamicStatus() === "ended" ? (
                  <>
                    <span>⏹️</span>
                    <span>ENDED</span>
                  </>
                ) : getDynamicStatus() === "new" ? (
                  <>
                    <motion.span
                      animate={{ rotate: [0, 360] }}
                      transition={{
                        duration: 2,
                        repeat: Infinity,
                        ease: "linear",
                      }}
                    >
                      ✨
                    </motion.span>
                    <span>NEW</span>
                  </>
                ) : (
                  <>
                    <motion.span
                      animate={{ opacity: [0.5, 1, 0.5] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                    >
                      ●
                    </motion.span>
                    <span>LIVE</span>
                  </>
                )}
            </div>
            </motion.div>
          </div>
        </div>
        {/* <div className="absolute top-0 left-0 right-0 h-full z-10 bg-gradient-to-t from-black/50 via-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-600 ease-out "></div> */}

        {/* Enhanced Content Section */}
        <div className="p-6 space-y-4 relative z-30 group-hover:transform group-hover:-translate-y-16 transition-all duration-600 ease-out group-hover:backdrop-blur-md group-hover:bg-gradient-to-t from-transparent via-[#171717] to-transparent">
          {/* Enhanced Name and Verification */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <h3 className="text-white text-xl font-bold">
                {name}
              </h3>

              <motion.div>
                <RiVerifiedBadgeFill
                  color="#2BA4F3"
                  className="w-5 h-5 drop-shadow-lg"
                />
              </motion.div>
              </div>

            {/* Enhanced Twitter/X Icon */}
            <motion.button
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                window.open(
                  `https://x.com/${username}`,
                  "_blank",
                  "noopener,noreferrer"
                );
              }}
              className="flex items-center gap-1.5 text-gray-400 cursor-pointer p-2 rounded-full"
            >
              <FaXTwitter className="w-4 h-4" />
            </motion.button>
          </div>

          {/* Enhanced Event Title */}
          <motion.h2
            className="text-white text-lg font-semibold leading-tight"
            transition={{ duration: 0.2 }}
          >
        {eventTitle}
          </motion.h2>

          {/* Enhanced Event Details - Compact Format */}
          <motion.div
            className="flex items-center gap-3 text-gray-300"
            transition={{ duration: 0.2 }}
          >
            <div className="p-1.5 rounded-lg bg-white/5">
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </div>
            <span className="text-sm font-medium">
              {(() => {
                try {
                  const date = new Date(eventDate);
                  const dayName = date.toLocaleDateString("en-US", {
                    weekday: "short",
                  });
                  const day = date.getDate();
                  const month = date.toLocaleDateString("en-US", {
                    month: "short",
                  });
                  const time = eventTime;
                  return `${dayName}, ${day} ${month} at ${time}`;
                } catch (error) {
                  return `${eventDate} at ${eventTime}`;
                }
              })()}
            </span>
          </motion.div>

          {/* Price and Time - Horizontal Line */}
          <div className="flex items-center justify-between py-3 border-t border-gray-700/30">
            <div className="flex flex-col">
              <div className="text-white text-lg font-bold">
                {(() => {
                  // Show current bid if there are actual bids, otherwise show floor price
                  if (
                    currentBid &&
                    currentBid !== "0.000 USDC" &&
                    currentBid !== "No bids yet"
                  ) {
                    return currentBid;
                  } else {
                    return floorPrice;
                  }
                })()}
              </div>
              <div className="text-gray-400 text-xs mt-1">
                {(() => {
                  // Show if it's floor price or highest bid
                  if (
                    currentBid &&
                    currentBid !== "0.000 USDC" &&
                    currentBid !== "No bids yet"
                  ) {
                    return "Highest Bid";
                  } else {
                    return "Floor Price";
                  }
                })()}
              </div>
            </div>

            

            <div className="flex flex-col items-end">
              <div
                className={`text-lg font-bold ${statusConfig.text}`}
              >
                {timeLeft}
              </div>
              <div className="text-gray-400 text-xs mt-1">Time Left</div>
            </div>
          </div>

      
          {/* Bid Button - Appears in space created by content moving up */}
          <div className="absolute -bottom-16 left-0 right-0 p-6 opacity-0 group-hover:opacity-100 transform translate-y-full group-hover:translate-y-0 transition-all duration-600 ease-out">
            <button
              onClick={handleBid}
              className={`
                w-full flex items-center justify-center  px-8 py-4 rounded-[23px]  text-black font-semibold 
                transition-all duration-300  border-1 shadow-2xl hover:shadow-3xl bg-gradient-to-t from-[#FFDF9E]  via-[#FFDF9E] to-[#c9ab73] backdrop-blur-xl border-white/70
                ${isEnded 
                  ? 'bg-gray-500/50 text-black cursor-not-allowed border-gray-600/50' 
                  : `${statusConfig.button} border-white/30 shadow-2xl hover:shadow-3xl`
                }
              `}
            >
              <div className="flex items-center">
                
                <span className="font-semibold text-black">
                  {isEnded ? "Auction Ended" : "Place Bid"}
                </span>
              </div>
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );

  // If auctionId is provided, wrap with Link for navigation
  if (auctionId) {
    return (
      <Link href={`/event/${auctionId}?auctionId=${auctionId}`}>
        <CardContent />
      </Link>
    );
  }

  // Otherwise, return the card content directly
  return <CardContent />;
};

export default TrendingCard;
