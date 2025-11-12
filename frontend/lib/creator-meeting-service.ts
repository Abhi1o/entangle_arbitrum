/**
 * 🎬 CREATOR MEETING ACCESS SERVICE
 * 
 * This service handles meeting access for auction creators/hosts
 * Following the flow from COMPLETE_MEETING_ACCESS_FLOW.md - Creator Flow
 */

export interface CreatorMeetingAccess {
  success: boolean;
  meetingExists: boolean;
  meeting?: {
    roomId: string;
    url: string;
    token: string;
    expiresAt: string;
    duration: number;
    role: string;
  };
  winnerInfo?: {
    wallet: string;
    name: string;
    hasBurned: boolean;
  };
  nftTokenId?: string;
  message?: string;
  error?: string;
}

class CreatorMeetingService {
  private static instance: CreatorMeetingService;

  private constructor() {}

  public static getInstance(): CreatorMeetingService {
    if (!CreatorMeetingService.instance) {
      CreatorMeetingService.instance = new CreatorMeetingService();
    }
    return CreatorMeetingService.instance;
  }

  /**
   * Check meeting status for creator
   * Following COMPLETE_MEETING_ACCESS_FLOW.md - Creator Flow Step 1
   */
  public async checkCreatorMeetingAccess(auctionId: string): Promise<CreatorMeetingAccess> {
    try {
      console.log(`🔍 CreatorMeetingService: Checking meeting access for creator, auction ${auctionId}...`);

      const authToken = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
      const { env } = require('./env-config');
      const backendUrl = env.getBackendUrl();

      const response = await fetch(`${backendUrl}/api/meetings/access-creator`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ auctionId })
      });

      const data = await response.json();

      if (!response.ok) {
        // Handle 403 errors - if meeting is already scheduled, try fallback
        if (response.status === 403 && (data.error?.includes('Invalid') || data.error?.includes('expired'))) {
          console.log('⚠️ CreatorMeetingService: Got 403 error, checking for existing scheduled meeting...');

          // Try to get meeting info from alternative endpoint (scheduled meetings)
          const fallbackResult = await this.checkScheduledMeeting(auctionId);
          if (fallbackResult.success && fallbackResult.meetingExists) {
            console.log('✅ CreatorMeetingService: Found existing scheduled meeting via fallback');
            return fallbackResult;
          }
        }

        throw new Error(data.error || 'Failed to check creator access');
      }

      console.log('✅ CreatorMeetingService: Access check complete:', data);

      return {
        success: data.success || false,
        meetingExists: data.meetingExists || false,
        meeting: data.meeting,
        winnerInfo: data.winnerInfo,
        nftTokenId: data.nftTokenId,
        message: data.message
      };

    } catch (error: any) {
      console.error('❌ CreatorMeetingService: Failed to check creator access:', error);
      return {
        success: false,
        meetingExists: false,
        error: error.message || 'Failed to check creator access'
      };
    }
  }

  /**
   * Fallback: Check for scheduled meeting when token verification fails
   * This allows hosts to access already scheduled meetings despite auth errors
   */
  private async checkScheduledMeeting(auctionId: string): Promise<CreatorMeetingAccess> {
    try {
      console.log(`🔍 CreatorMeetingService: Checking scheduled meetings (fallback)...`);

      const authToken = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;

      // Try to get meeting from scheduled meetings endpoint
      const { env } = require('./env-config');
      const backendUrl = env.getBackendUrl();
      
      const response = await fetch(`${backendUrl}/api/meetings/scheduled/${auctionId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        }
      });

      if (response.ok) {
        const data = await response.json();

        if (data.success && data.meeting) {
          console.log('✅ CreatorMeetingService: Found scheduled meeting via fallback');
          return {
            success: true,
            meetingExists: true,
            meeting: data.meeting,
            message: 'Meeting is already scheduled and ready to join'
          };
        }
      }

      // If fallback also fails, return error
      return {
        success: false,
        meetingExists: false,
        error: 'Meeting not found. Please try again or contact support.'
      };

    } catch (error: any) {
      console.error('❌ CreatorMeetingService: Fallback check failed:', error);
      return {
        success: false,
        meetingExists: false,
        error: 'Failed to check scheduled meeting'
      };
    }
  }

  /**
   * Poll for meeting creation (when winner hasn't burned NFT yet)
   * Following COMPLETE_MEETING_ACCESS_FLOW.md - Creator Flow Step 2b
   */
  public async pollForMeetingCreation(
    auctionId: string,
    onMeetingCreated: (meeting: any) => void,
    onStatusUpdate?: (status: string) => void,
    intervalMs: number = 10000 // 10 seconds default
  ): Promise<() => void> {
    console.log(`🔄 CreatorMeetingService: Starting to poll for meeting creation...`);
    
    const checkMeeting = async () => {
      try {
        const result = await this.checkCreatorMeetingAccess(auctionId);
        
        if (result.success && result.meetingExists && result.meeting) {
          console.log('✅ Meeting created! Stopping poll.');
          clearInterval(pollInterval);
          onMeetingCreated(result.meeting);
        } else if (result.winnerInfo) {
          const status = result.winnerInfo.hasBurned 
            ? 'Winner has burned NFT, meeting being created...'
            : `Waiting for ${result.winnerInfo.name} to burn NFT...`;
          onStatusUpdate?.(status);
        }
      } catch (error) {
        console.error('Error polling for meeting:', error);
      }
    };
    
    // Initial check
    await checkMeeting();
    
    // Set up polling
    const pollInterval = setInterval(checkMeeting, intervalMs);
    
    // Return cleanup function
    return () => {
      console.log('🛑 Stopping meeting poll');
      clearInterval(pollInterval);
    };
  }

  /**
   * Join meeting directly (when meeting already exists)
   * Following COMPLETE_MEETING_ACCESS_FLOW.md - Creator Flow Step 3
   */
  public joinMeeting(meetingUrl: string): void {
    console.log(`🚀 CreatorMeetingService: Joining meeting at ${meetingUrl}`);
    
    if (typeof window !== 'undefined') {
      window.location.href = meetingUrl;
    }
  }
}

// Export singleton instance
export const creatorMeetingService = CreatorMeetingService.getInstance();

