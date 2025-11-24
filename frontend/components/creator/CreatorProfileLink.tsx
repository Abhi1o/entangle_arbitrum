"use client"

import Link from 'next/link';
import { ExternalLink } from 'lucide-react';

interface CreatorProfileLinkProps {
  username: string;
  children?: React.ReactNode;
  className?: string;
}

/**
 * Helper component to link to creator profiles
 * 
 * Usage:
 * <CreatorProfileLink username="elonmusk">
 *   View Profile
 * </CreatorProfileLink>
 */
export default function CreatorProfileLink({ 
  username, 
  children, 
  className = '' 
}: CreatorProfileLinkProps) {
  return (
    <Link
      href={`/creator/${username}`}
      className={`inline-flex items-center space-x-2 text-[#FEDE9D] hover:text-[#FFE5A8] transition-colors ${className}`}
    >
      {children || (
        <>
          <span>View Profile</span>
          <ExternalLink className="w-4 h-4" />
        </>
      )}
    </Link>
  );
}
