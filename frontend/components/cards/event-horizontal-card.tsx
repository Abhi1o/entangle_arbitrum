import Image from "next/image";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { RiVerifiedBadgeFill } from "react-icons/ri";
import { FaXTwitter } from "react-icons/fa6";

interface EventHorizontalCardProps {
  name: string;
  username: string;
  profileImage: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  floorPrice: string;
  currentBid: string;
  endTime: number | undefined;
  startTime: number | undefined;
  status?: "active" | "ending-soon" | "hot" | "new";
  biddingDuration?: string;
}

export default function EventHorizontalCard({
  name,
  username,
  profileImage,
  eventTitle,
  eventDate,
  eventTime,
  floorPrice,
  currentBid,
  endTime,
  startTime,
  status,
  biddingDuration,
}: EventHorizontalCardProps) {
  const [imageError, setImageError] = useState(false);
  const [isEnded, setIsEnded] = useState(false);

  // Real-time time remaining calculation
  useEffect(() => {
    if (!endTime) {
      setIsEnded(true);
      return;
    }

    // Check immediately if auction has already ended
    const now = Date.now();
    if (now >= endTime) {
      setIsEnded(true);
      return;
    }

    const interval = setInterval(() => {
      const now = Date.now();
      if (now >= endTime) {
        setIsEnded(true);
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [endTime]);

  // Use fallback image if there's an error or if the image URL is invalid
  const imageSrc = imageError || !profileImage || profileImage === "" 
    ? "/assets/home-page/person.png" 
    : profileImage;

  // Check if it's an external URL (Twitter, etc.) that needs special handling
  const isExternalUrl = imageSrc.startsWith('http') && !imageSrc.startsWith('/');

  // Dynamic status calculation based on real-time data
  const getDynamicStatus = () => {
    if (isEnded) return "ended";

    if (endTime && endTime.toString().includes("h") && parseInt(endTime.toString().split("h")[0]) < 2) {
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
        };
      case "ending-soon":
        return {
          border: "border-red-500/40",
          badge: "bg-red-500 text-white",
          text: "text-red-400",
          accent: "bg-red-500/20",
        };
      case "ended":
        return {
          border: "border-gray-500/40",
          badge: "bg-gray-500 text-white",
          text: "text-gray-400",
          accent: "bg-gray-500/20",
        };
      case "new":
        return {
          border: "border-green-500/40",
          badge: "bg-green-500 text-white",
          text: "text-green-400",
          accent: "bg-green-500/20",
        };
      default:
        return {
          border: "border-gray-600/30",
          badge: "bg-gray-600 text-white",
          text: "text-gray-400",
          accent: "bg-gray-600/20",
        };
    }
  };

  const statusConfig = getStatusConfig();

  // Calculate time remaining
  const getTimeRemaining = () => {
    if (!endTime || isEnded) return "Ended";
    
    const now = Date.now();
    const timeLeft = endTime - now;
    
    if (timeLeft <= 0) return "Ended";
    
    const hours = Math.floor(timeLeft / (1000 * 60 * 60));
    const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
    
    return `${hours}h ${minutes}m`;
  };

  return (
    <div className="relative group  overflow-hidden">
      {/* Futuristic Card Container */}
      <div
        className={`
        relative overflow-hidden rounded-[25px]
        bg-neutral-700/50
        backdrop-blur-xl
        border border-white/10
        shadow-2xl shadow-black/50
      `}
      >
        {/* Compact Layout - Profile Row at Top, Content Below */}
        <div className="p-6 space-y-5">
          {/* Top Row - Profile Image, Username, Blue Tick, X, Twitter ID */}
          <div className="flex items-center gap-4">
            {/* Profile Image */}
            <div className="relative w-16 h-16 flex-shrink-0">
              <div className="relative w-full h-full rounded-[12px] overflow-hidden border border-gray-700/20 shadow-2xl shadow-black/60">
                {/* Gradient overlay for depth */}
                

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
                    width={80}
                    height={80}
                    src={imageSrc}
                    alt={`${name}'s profile`}
                    className="w-full h-full object-cover"
                    onError={() => setImageError(true)}
                    unoptimized={true}
                    priority={false}
                  />
                )}

                {/* Subtle inner glow effect */}
                <div className="absolute inset-0 rounded-[12px] shadow-inner shadow-white/5" />

              </div>
            </div>

            {/* Username, Blue Tick, X in one row, Twitter ID below */}
            <div className="flex-1">
              <div className="flex items-center gap-2 justify-between">
                <div className="flex items-center gap-2">  
                <h3 className="text-white text-2xl font-bold">
                  {name}
                </h3>
                <RiVerifiedBadgeFill className="w-4 h-4 text-blue-400" />
                </div>
                <div className="flex items-center gap-2 justify-end">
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
                  className="flex items-center gap-1.5 text-gray-400 hover:text-white cursor-pointer p-2 rounded-full transition-colors duration-200"
                >
                  <FaXTwitter className="w-4 h-4" />
                </motion.button>
                </div>
              </div>
              {/* Twitter ID below username */}
              <div className="mt-1">
                <span className="text-xs text-gray-400">@{username}</span>
              </div>
            </div>
          </div>

          {/* Content Below Profile Row */}
          <div className="space-y-4">

            {/* Event Title */}
            <h2 className="text-white text-lg font-semibold leading-tight">
              {eventTitle}
            </h2>

            {/* Event Details - Compact Format */}
            <div className="flex items-center gap-3 text-gray-300">
              <div className="p-2 rounded-lg bg-white/5">
                <svg
                  className="w-5 h-5"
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
              <span className="text-base font-medium">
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
            </div>

            {/* Price and Time - Horizontal Layout */}
            <div className="flex items-center justify-between py-3 border-t border-gray-700/30">
              <div className="flex flex-col">
                <div className="text-white text-xl font-bold">
                  {(() => {
                    // Show current bid if there are actual bids, otherwise show floor price
                    if (
                      currentBid &&
                      currentBid !== "0.000 USDC" &&
                      currentBid !== "No bids yet" &&
                      currentBid !== floorPrice
                    ) {
                      return currentBid;
                    } else {
                      return floorPrice;
                    }
                  })()}
                </div>
                <div className="text-gray-400 text-base mt-1">
                  {/* Convert AVAX to USD (approximate rate) */}
                  {(() => {
                    // Use the displayed price (either current bid or floor price) for USD calculation
                    const displayedPrice = (() => {
                      if (
                        currentBid &&
                        currentBid !== "0.000 USDC" &&
                        currentBid !== "No bids yet" &&
                        currentBid !== floorPrice
                      ) {
                        return currentBid;
                      } else {
                        return floorPrice;
                      }
                    })();
                    
                    const avaxAmount = parseFloat(
                      displayedPrice.replace(" USDC", "")
                    );
                    const usdValue = (avaxAmount * 25).toFixed(2); // Approximate $25 per AVAX
                    return `$${usdValue} USD`;
                  })()}
                </div>
              </div>

              
              <div className="flex flex-col items-end">
                <div className={`text-xl font-bold ${statusConfig.text}`}>
                  {biddingDuration || getTimeRemaining()}
                </div>
                <div className="text-gray-400 text-base mt-1">
                  {biddingDuration ? "Bidding Duration" : "Time Left"}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
