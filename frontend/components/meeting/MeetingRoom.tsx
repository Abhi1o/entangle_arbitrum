'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Users, Clock, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface MeetingRoomProps {
  meetingUrl: string;
  token: string;
  userName?: string;
  userEmail?: string;
  onExit?: () => void;
}

export default function MeetingRoom({ 
  meetingUrl, 
  token, 
  userName = 'User',
  userEmail = 'user@example.com',
  onExit 
}: MeetingRoomProps) {
  const jitsiContainerRef = useRef<HTMLDivElement>(null);
  const jitsiApiRef = useRef<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (meetingUrl && token) {
      initializeJitsi();
    }

    return () => {
      if (jitsiApiRef.current) {
        try {
          jitsiApiRef.current.dispose();
        } catch (error) {
          console.warn('Error disposing Jitsi:', error);
        }
      }
    };
  }, [meetingUrl, token]);

  const initializeJitsi = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Dynamically import JitsiMeetExternalAPI
      const JitsiMeetExternalAPI = (await import('@jitsi/react-sdk')).default;
      
      const domain = process.env.NEXT_PUBLIC_JITSI_DOMAIN || 'meet.jit.si';
      const roomName = extractRoomName(meetingUrl);
      
      console.log('🎥 Initializing Jitsi meeting:', { domain, roomName });

      const options = {
        roomName: roomName,
        width: '100%',
        height: '100%',
        parentNode: jitsiContainerRef.current,
        userInfo: {
          displayName: userName,
          email: userEmail
        },
        configOverwrite: {
          startWithAudioMuted: true,
          startWithVideoMuted: true,
          enableWelcomePage: false,
          prejoinPageEnabled: false,
          disableModeratorIndicator: false,
          startScreenSharing: false,
          enableEmailInStats: false
        },
        interfaceConfigOverwrite: {
          TOOLBAR_BUTTONS: [
            'microphone', 'camera', 'closedcaptions', 'desktop', 'fullscreen',
            'fodeviceselection', 'hangup', 'profile', 'chat', 'recording',
            'livestreaming', 'etherpad', 'sharedvideo', 'settings', 'raisehand',
            'videoquality', 'filmstrip', 'invite', 'feedback', 'stats', 'shortcuts',
            'tileview', 'videobackgroundblur', 'download', 'help', 'mute-everyone'
          ],
          SHOW_JITSI_WATERMARK: false,
          SHOW_WATERMARK_FOR_GUESTS: false,
          SHOW_POWERED_BY: false
        }
      };

      jitsiApiRef.current = new JitsiMeetExternalAPI(domain, options);

      // Add event listeners
      jitsiApiRef.current.addEventListeners({
        readyToClose: () => {
          console.log('🎥 Meeting ended');
          if (onExit) {
            onExit();
          }
        },
        participantLeft: (participant: any) => {
          console.log('👤 Participant left:', participant);
        },
        participantJoined: (participant: any) => {
          console.log('👤 Participant joined:', participant);
        },
        videoConferenceJoined: () => {
          console.log('🎥 Video conference joined');
          setIsLoading(false);
        },
        videoConferenceLeft: () => {
          console.log('🎥 Video conference left');
        },
        audioMuteStatusChanged: (audio: any) => {
          console.log('🔇 Audio mute status changed:', audio);
        },
        videoMuteStatusChanged: (video: any) => {
          console.log('📹 Video mute status changed:', video);
        }
      });

    } catch (error: any) {
      console.error('❌ Failed to initialize Jitsi:', error);
      setError(error.message || 'Failed to initialize meeting');
      setIsLoading(false);
    }
  };

  const extractRoomName = (url: string): string => {
    try {
      const urlParts = url.split('/');
      return urlParts[urlParts.length - 1] || 'meeting-room';
    } catch (error) {
      console.warn('Failed to extract room name:', error);
      return 'meeting-room';
    }
  };

  const handleExitMeeting = () => {
    if (jitsiApiRef.current) {
      try {
        jitsiApiRef.current.executeCommand('hangup');
      } catch (error) {
        console.warn('Error hanging up:', error);
      }
    }
    if (onExit) {
      onExit();
    }
  };

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 mx-auto bg-red-100 rounded-full flex items-center justify-center mb-4">
            <Shield className="w-8 h-8 text-red-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Meeting Access Error
          </h2>
          <p className="text-gray-600 mb-6">
            {error}
          </p>
          <div className="space-y-3">
            <Button
              onClick={() => window.location.reload()}
              className="w-full"
            >
              Try Again
            </Button>
            {onExit && (
              <Button
                variant="outline"
                onClick={onExit}
                className="w-full"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Go Back
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              {onExit && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExitMeeting}
                  className="flex items-center"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Exit Meeting
                </Button>
              )}
              <div>
                <h1 className="text-lg font-semibold text-gray-900">
                  Meeting Room
                </h1>
                <p className="text-sm text-gray-600">
                  NFT burned successfully - Meeting access granted
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-4 text-sm text-gray-600">
              <div className="flex items-center">
                <Users className="w-4 h-4 mr-1" />
                <span>Participants</span>
              </div>
              <div className="flex items-center">
                <Clock className="w-4 h-4 mr-1" />
                <span>Live</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Jitsi Container */}
      <div className="relative">
        {isLoading && (
          <div className="absolute inset-0 bg-gray-900 flex items-center justify-center z-10">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4">
                <div className="relative">
                  <div className="w-16 h-16 border-4 border-white/20 rounded-full animate-spin"></div>
                  <div className="absolute top-0 left-0 w-16 h-16 border-4 border-transparent border-t-white rounded-full animate-spin"></div>
                </div>
              </div>
              <h3 className="text-white text-lg font-medium mb-2">
                Loading Meeting...
              </h3>
              <p className="text-white/70 text-sm">
                Please wait while we connect you to the meeting room.
              </p>
            </div>
          </div>
        )}
        
        <div 
          ref={jitsiContainerRef} 
          className="w-full"
          style={{ height: 'calc(100vh - 80px)' }}
        />
      </div>
    </div>
  );
}


