"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Share2, Copy, Check, X, Twitter, Facebook, Linkedin, Link as LinkIcon, Calendar } from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  auctionData?: {
    id: number;
    eventTitle: string;
    sellerName: string;
    eventDate: string;
    eventTime: string;
    floorPrice: string;
    currentBid: string;
    profileImage: string;
  };
}

export default function ShareModal({ isOpen, onClose, auctionData }: ShareModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  // Generate share URL
  const shareUrl = `${window.location.origin}/event/${auctionData?.id}`;
  
  // Generate share text
  const shareText = auctionData 
    ? `Check out "${auctionData.eventTitle}" by ${auctionData.sellerName} on Entangle! Current bid: ${auctionData.currentBid} | Floor: ${auctionData.floorPrice}`
    : "Check out this amazing auction on Entangle!";

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success("Link copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast.error("Failed to copy link");
    }
  };

  const handleSocialShare = (platform: string) => {
    const encodedUrl = encodeURIComponent(shareUrl);
    const encodedText = encodeURIComponent(shareText);
    
    let shareUrl_platform = "";
    
    switch (platform) {
      case "twitter":
        shareUrl_platform = `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`;
        break;
      case "facebook":
        shareUrl_platform = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
        break;
      case "linkedin":
        shareUrl_platform = `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`;
        break;
    }
    
    if (shareUrl_platform) {
      window.open(shareUrl_platform, "_blank", "width=600,height=400");
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-black bg-opacity-70" 
            onClick={onClose}
          />
          
          {/* Enhanced Animated Background Effects */}
          <motion.div 
            className="absolute inset-0 overflow-hidden bg-nutral-700 backdrop-blur-xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            </motion.div>
          
          {/* Enhanced Glass Effect Modal */}
          <motion.div 
            className="relative font-sans w-full max-w-[600px] mx-auto rounded-3xl max-h-[85vh] overflow-y-auto no-scrollbar
              bg-nutral-700  border border-neutral-600/40 
              shadow-2xl shadow-black/90
              before:absolute before:inset-0 before:rounded-3xl before:from-neutral-800/20 before:via-transparent before:to-transparent before:pointer-events-none
              after:absolute after:inset-0 after:rounded-3xl after:bg-gradient-to-tl after:from-transparent after:via-transparent after:to-neutral-700/10 after:pointer-events-none
              hover:shadow-3xl hover:shadow-black/95 transition-all duration-500"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            {/* Enhanced shine effect overlay */}
            <div className="absolute inset-0 rounded-3xl bg-gradient-to-r from-transparent via-white/8 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-1000 pointer-events-none"></div>
            
            
            {/* Content */}
            <div className="relative z-10 p-8 md:p-12">
              {/* Enhanced Header */}
              <div className="flex items-center justify-between mb-10">
                <div className="flex items-center gap-4">
                  
                  <div>
                    <h2 className="text-3xl font-bold text-white mb-2">Share Auction</h2>
                    <p className="text-neutral-400 text-base">Spread the word about this event</p>
                  </div>
                </div>
                <motion.div
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={onClose}
                    className="text-neutral-400 hover:text-white p-4 bg-neutral-800/60 hover:bg-neutral-700/60 border border-neutral-600/40 hover:border-neutral-500/60 transition-all duration-300 rounded-full"
                  >
                    <X className="w-6 h-6" />
                  </Button>
                </motion.div>
              </div>

              {/* Enhanced Auction Preview */}
              {auctionData && (
                <motion.div 
                  className="mb-10 p-8 bg-neutral-800/60 rounded-2xl border border-neutral-600/40 backdrop-blur-sm shadow-xl relative overflow-hidden"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                >
                  {/* Subtle background pattern */}
                  <div className="absolute inset-0 bg-gradient-to-br from-neutral-700/20 to-transparent"></div>
                  
                  <div className="relative z-10">
                    <div className="flex items-start gap-6 mb-6">
                      <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-neutral-600/50 shadow-lg">
                        <Image
                          src={auctionData.profileImage}
                          alt="Profile"
                          width={64}
                          height={64}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-white font-bold text-xl mb-2">{auctionData.eventTitle}</h3>
                        <p className="text-neutral-400 text-base mb-3">by {auctionData.sellerName}</p>
                        <div className="flex items-center gap-3 text-base text-neutral-300">
                          <span><Calendar className="w-4 h-4" /></span>
                          <span>{auctionData.eventDate} at {auctionData.eventTime}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between pt-6 border-t border-neutral-600/40">
                      <div>
                        <p className="text-neutral-400 text-sm uppercase tracking-wider mb-2">Current Bid</p>
                        <p className="text-white font-bold text-xl">{auctionData.currentBid} AVAX</p>
                      </div>
                      <div className="text-right">
                        <p className="text-neutral-400 text-sm uppercase tracking-wider mb-2">Floor Price</p>
                        <p className="text-white font-semibold text-lg">{auctionData.floorPrice} AVAX</p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
<p className="text-white font-semibold text-lg mb-2">Copy Direct Link</p>
              {/* Enhanced Share Options */}
              <div className="space-y-6">
                {/* Copy Link - Enhanced */}
                <motion.div 
                  className="flex items-center gap-6 p-6 bg-neutral-800/60 rounded-2xl border border-neutral-600/40 backdrop-blur-sm shadow-lg hover:shadow-xl transition-all duration-300 group"
                  whileHover={{ scale: 1.02 }}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  <div className="flex-1">
                    
                    <p className="text-neutral-400 text-sm truncate font-mono">{shareUrl}</p>
                  </div>
                  <motion.div
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleCopyLink}
                      className="text-neutral-400 hover:text-white p-4 rounded-xl border border-neutral-600/40 hover:border-neutral-500/60 transition-all duration-300"
                    >
                      {copied ? (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ duration: 0.2 }}
                        >
                          <Check className="w-6 h-6 text-white" />
                        </motion.div>
                      ) : (
                        <Copy className="w-6 h-6" />
                      )}
                    </Button>
                  </motion.div>
                </motion.div>

                {/* Social Share Buttons - Minimalistic */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                  >
                    <Button
                      variant="outline"
                      onClick={() => handleSocialShare("twitter")}
                      className="w-full flex items-center justify-center gap-4 p-6 rounded-2xl border border-neutral-600/40 hover:border-neutral-500/60 hover:bg-neutral-700/20 bg-neutral-800/40 backdrop-blur-sm transition-all duration-300 group"
                    >
                      <motion.div
                        whileHover={{ rotate: 360 }}
                        transition={{ duration: 0.5 }}
                      >
                        <Twitter className="w-6 h-6 text-white" />
                      </motion.div>
                      <span className="font-semibold text-white text-lg">Twitter</span>
                    </Button>
                  </motion.div>
                  
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                  >
                    <Button
                      variant="outline"
                      onClick={() => handleSocialShare("facebook")}
                      className="w-full flex items-center justify-center gap-4 p-6 rounded-2xl border border-neutral-600/40 hover:border-neutral-500/60 hover:bg-neutral-700/20 bg-neutral-800/40 backdrop-blur-sm transition-all duration-300 group"
                    >
                      <motion.div
                        whileHover={{ scale: 1.1 }}
                        transition={{ duration: 0.2 }}
                      >
                        <Facebook className="w-6 h-6 text-white" />
                      </motion.div>
                      <span className="font-semibold text-white text-lg">Facebook</span>
                    </Button>
                  </motion.div>
                  
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                  >
                    <Button
                      variant="outline"
                      onClick={() => handleSocialShare("linkedin")}
                      className="w-full flex items-center justify-center gap-4 p-6 rounded-2xl border border-neutral-600/40 hover:border-neutral-500/60 hover:bg-neutral-700/20 bg-neutral-800/40 backdrop-blur-sm transition-all duration-300 group"
                    >
                      <motion.div
                        whileHover={{ scale: 1.1 }}
                        transition={{ duration: 0.2 }}
                      >
                        <Linkedin className="w-6 h-6 text-white" />
                      </motion.div>
                      <span className="font-semibold text-white text-lg">LinkedIn</span>
                    </Button>
                  </motion.div>
                </div>
              </div>

              {/* Enhanced Footer */}
              <motion.div 
                className="mt-12 pt-8 border-t border-neutral-600/40"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6 }}
              >
                <div className="text-center">
                  <p className="text-neutral-400 text-base mb-4">
                    Share this auction with your network to get more bidders!
                  </p>
                 
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
