import Image from "next/image";
import { useState } from "react";
import { motion } from "framer-motion";

interface ProfileCardProps {
  profileImage: string;
  name: string;
  username: string;
  bio: string;
  followers: number;
  posts: number;
  verified?: boolean;
  onFollow?: () => void;
  isFollowing?: boolean;
  className?: string;
}

const ProfileCard = ({
  profileImage,
  name,
  username,
  bio,
  followers,
  posts,
  verified = false,
  onFollow,
  isFollowing = false,
  className = "",
}: ProfileCardProps) => {
  const [imageError, setImageError] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  // Use fallback image if there's an error or if the image URL is invalid
  const imageSrc = imageError || !profileImage || profileImage === '' 
    ? "/assets/home-page/person.png" 
    : profileImage;

  // Check if it's an external URL (Twitter, etc.) that needs special handling
  const isExternalUrl = imageSrc.startsWith('http') && !imageSrc.startsWith('/');

  const handleFollow = () => {
    if (onFollow) {
      onFollow();
    }
  };

  return (
    <motion.div
      className={`relative group cursor-pointer ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
    >
      {/* Clean Card Container */}
      <div className={`
        relative overflow-hidden rounded-2xl
        bg-gradient-to-br from-gray-800 to-gray-900
        border border-gray-700/50
        shadow-lg 
      `}>
        
        {/* Profile Image Section - 1:1 Square Ratio */}
        <div className="relative w-full aspect-square p-3">
          <div className="w-full h-full rounded-[30px] overflow-hidden">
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
                unoptimized={imageSrc.startsWith('/assets/')}
              />
            )}
          </div>
        </div>

        {/* Content Section - Bottom Half */}
        <div className="p-6 space-y-4">
          {/* Name and Verification */}
          <div className="flex items-center gap-2">
            <h3 className="text-white text-xl font-bold">{name}</h3>
            {verified && (
              <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              </div>
            )}
          </div>

          {/* Bio/Description */}
          <p className="text-gray-300 text-sm leading-relaxed line-clamp-2">
            {bio}
          </p>

          {/* Metrics and Follow Button */}
          <div className="flex items-center justify-between">
            {/* Metrics Section */}
            <div className="flex items-center gap-6">
              {/* Followers */}
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 text-gray-400">
                  <svg fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
                  </svg>
                </div>
                <span className="text-gray-300 text-sm font-medium">{followers}</span>
              </div>

              {/* Posts */}
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 text-gray-400">
                  <svg fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 0v12h8V4H6z" clipRule="evenodd" />
                  </svg>
                </div>
                <span className="text-gray-300 text-sm font-medium">{posts}</span>
              </div>
            </div>

            {/* Follow Button */}
            <motion.button
              onClick={handleFollow}
              className={`
                flex items-center gap-2 px-4 py-2 rounded-xl font-medium text-sm
                transition-all duration-200
                ${isFollowing 
                  ? 'bg-gray-600 text-white hover:bg-gray-500' 
                  : 'bg-[#3A3A3A] text-white hover:bg-[#4A4A4A] hover:shadow-md'
                }
              `}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              {isFollowing ? (
                <>
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                  Following
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
                  </svg>
                  Follow
                </>
              )}
            </motion.button>
          </div>
        </div>

        {/* Hover effect overlay */}
        <motion.div
          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"
          initial={{ x: '-100%' }}
          animate={{ x: isHovered ? '100%' : '-100%' }}
          transition={{ duration: 0.8, ease: "easeInOut" }}
        />
      </div>
    </motion.div>
  );
};

export default ProfileCard;
