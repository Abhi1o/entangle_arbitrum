import Image from "next/image";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { RiVerifiedBadgeFill } from "react-icons/ri";
import { FaXTwitter } from "react-icons/fa6";
import Link from "next/link";

interface HorizontalTrendingCardProps {
  name: string;
  username: string;
  profileImage: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  floorPrice: string;
  currentBid: string;
  timeLeft: string;
  status: string;
  onBid?: () => void;
  auctionId?: number;
}

export default function HorizontalTrendingCard({
  name,
  username,
  profileImage,
  eventTitle,
  eventDate,
  eventTime,
  floorPrice,
  currentBid,
  timeLeft,
  status,
  onBid,
  auctionId,
}: HorizontalTrendingCardProps) {
  const [imageError, setImageError] = useState(false);
  const [isEnded, setIsEnded] = useState(false);

  // Real-time time remaining calculation
  useEffect(() => {
    if (!timeLeft) {
      setIsEnded(true);
      return;
    }

    const interval = setInterval(() => {
      // This will be handled by parent component
      // Just update the ended state if needed
      if (timeLeft === "Ended" || timeLeft === "0h 0m") {
        setIsEnded(true);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [timeLeft]);

  // Use fallback image if there's an error or if the image URL is invalid
  const imageSrc = imageError || !profileImage || profileImage === "" 
    ? "/assets/placeholder.jpg" 
    : profileImage;

  // Check if it's an external URL (Twitter, etc.) that needs special handling
  const isExternalUrl = imageSrc.startsWith('http') && !imageSrc.startsWith('/');

  // Dynamic status calculation based on real-time data
  const getDynamicStatus = () => {
    if (isEnded) return "ended";

    if (timeLeft && timeLeft.includes("h") && parseInt(timeLeft.split("h")[0]) < 2) {
      return "ending-soon";
    }

    if (currentBid && currentBid !== "0.000 USDC" && currentBid !== "No bids yet") {
      return "hot";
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
      whileHover={{ y: -8, scale: 1.02 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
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
        {/* Horizontal Layout Container */}
        <div className="flex">
          {/* Left Side - Profile Image */}
          <div className="relative w-1/3 aspect-square p-4">
            <div className="relative w-full h-full rounded-[30px] overflow-hidden border border-gray-700/20 shadow-2xl shadow-black/60 group-hover:blur-[1px] transition-all duration-600 ease-out">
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
              <div className="absolute inset-0 rounded-[30px] shadow-inner shadow-black/20" />

              {/* Enhanced Status Badge */}
              <div className="absolute top-4 right-4 z-20">
                <motion.div
                  className={`px-3 py-1 rounded-full text-xs font-semibold bg-white/10 border border-white/10 shadow-lg ${statusConfig.badge}`}
                  transition={{ duration: 0.2 }}
                >
                  <div className="flex items-center gap-1.5">
                    {getDynamicStatus() === "hot" ? (
                      <>
                        <motion.span
                          className="w-2 h-2 bg-orange-400 rounded-full"
                          animate={{ scale: [1, 1.2, 1] }}
                          transition={{ duration: 1, repeat: Infinity }}
                        />
                        <span>HOT</span>
                      </>
                    ) : getDynamicStatus() === "ending-soon" ? (
                      <>
                        <motion.span
                          className="w-2 h-2 bg-red-400 rounded-full"
                          animate={{ scale: [1, 1.2, 1] }}
                          transition={{ duration: 0.8, repeat: Infinity }}
                        />
                        <span>ENDING</span>
                      </>
                    ) : getDynamicStatus() === "ended" ? (
                      <span>ENDED</span>
                    ) : (
                      <span>NEW</span>
                    )}
                  </div>
                </motion.div>
              </div>
            </div>
          </div>

          {/* Right Side - Content */}
          <div className="flex-1 p-6 space-y-4 relative z-30 group-hover:transform group-hover:-translate-y-4 transition-all duration-600 ease-out group-hover:backdrop-blur-md group-hover:bg-gradient-to-t from-transparent via-[#171717] to-transparent">
            {/* Name and Verification */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                <h3 className="text-white text-xl font-bold">
                  {name}
                </h3>
                <RiVerifiedBadgeFill className="w-5 h-5 text-blue-400" />
              </div>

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

            {/* Event Title */}
            <motion.h2
              className="text-white text-lg font-semibold leading-tight"
              transition={{ duration: 0.2 }}
            >
              {eventTitle}
            </motion.h2>

            {/* Event Details - Compact Format */}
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

            {/* Price and Time - Horizontal Layout */}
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

              {/* Forward Slash Separator */}
              <div className="flex items-center justify-center px-3">
                <svg className="w-6 h-6 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 4l8 16" />
                </svg>
              </div>

              <div className="flex flex-col items-end">
                <div className={`text-lg font-bold ${statusConfig.text}`}>
                  {timeLeft}
                </div>
                <div className="text-gray-400 text-xs mt-1">Time Left</div>
              </div>
            </div>

            {/* Bid Button - Appears in space created by content moving up */}
            <div className="opacity-0 group-hover:opacity-100 transform translate-y-4 group-hover:translate-y-0 transition-all duration-600 ease-out">
              <button
                onClick={handleBid}
                className={`
                  w-full flex items-center justify-center px-8 py-4 rounded-[23px] text-black font-semibold 
                  transition-all duration-300 border-1 shadow-2xl hover:shadow-3xl bg-gradient-to-t from-[#FFDF9E] via-[#FFDF9E] to-[#c9ab73] backdrop-blur-xl border-white/70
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
      </div>
    </motion.div>
  );

  // If auctionId is provided, wrap with Link for navigation
  if (auctionId) {
    return (
      <Link href={`/event/${auctionId}`} className="block">
        <CardContent />
      </Link>
    );
  }

  return <CardContent />;
}
