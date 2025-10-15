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
      
      const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/meetings/access-creator`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ auctionId })
      });
      
      const data = await response.json();
      
      if (!response.ok) {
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

