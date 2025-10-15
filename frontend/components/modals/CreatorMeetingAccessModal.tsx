'use client';

import React, { useState, useEffect } from 'react';
import { X, Clock, Users, Video, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { creatorMeetingService } from '@/lib/creator-meeting-service';
import { toast } from 'sonner';

interface CreatorMeetingAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  auctionId: string;
  auctionTitle: string;
}

export default function CreatorMeetingAccessModal({ 
  isOpen, 
  onClose, 
  auctionId,
  auctionTitle
}: CreatorMeetingAccessModalProps) {
  const [status, setStatus] = useState<'checking' | 'waiting' | 'ready' | 'error'>('checking');
  const [meeting, setMeeting] = useState<any>(null);
  const [winnerInfo, setWinnerInfo] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('Checking meeting status...');

  useEffect(() => {
    if (!isOpen) return;

    let cleanup: (() => void) | null = null;

    const checkMeetingStatus = async () => {
      try {
        setStatus('checking');
        setError(null);

        const result = await creatorMeetingService.checkCreatorMeetingAccess(auctionId);

        if (!result.success) {
          throw new Error(result.error || 'Failed to check meeting status');
        }

        if (result.meetingExists && result.meeting) {
          // Meeting exists, ready to join
          setMeeting(result.meeting);
          setWinnerInfo(result.winnerInfo);
          setStatus('ready');
          setStatusMessage('Meeting is ready!');
        } else {
          // Meeting not created yet, start polling
          setWinnerInfo(result.winnerInfo);
          setStatus('waiting');
          setStatusMessage(result.message || 'Waiting for winner to burn NFT...');

          // Start polling for meeting creation
          cleanup = await creatorMeetingService.pollForMeetingCreation(
            auctionId,
            (createdMeeting) => {
              setMeeting(createdMeeting);
              setStatus('ready');
              setStatusMessage('Meeting created! You can now join.');
              toast.success('Winner has joined! Meeting is ready.');
            },
            (pollStatus) => {
              setStatusMessage(pollStatus);
            }
          );
        }
      } catch (err: any) {
        console.error('Error checking meeting status:', err);
        setError(err.message || 'Failed to check meeting status');
        setStatus('error');
      }
    };

    checkMeetingStatus();

    // Cleanup on unmount or modal close
    return () => {
      if (cleanup) {
        cleanup();
      }
    };
  }, [isOpen, auctionId]);

  const handleJoinMeeting = () => {
    if (meeting && meeting.url) {
      creatorMeetingService.joinMeeting(meeting.url);
    }
  };

  const handleClose = () => {
    setStatus('checking');
    setMeeting(null);
    setWinnerInfo(null);
    setError(null);
    setStatusMessage('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-semibold text-gray-900">
            {status === 'checking' && 'Checking Meeting Status'}
            {status === 'waiting' && 'Waiting for Winner'}
            {status === 'ready' && 'Meeting Ready'}
            {status === 'error' && 'Error'}
          </h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Auction Info */}
          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <h3 className="font-medium text-gray-900 mb-2">Auction Details</h3>
            <p className="text-sm text-gray-600">{auctionTitle}</p>
            <p className="text-xs text-gray-500 mt-1">Auction ID: #{auctionId}</p>
          </div>

          {status === 'checking' && (
            <div className="text-center space-y-4">
              <div className="w-16 h-16 mx-auto">
                <div className="relative">
                  <div className="w-16 h-16 border-4 border-blue-200 rounded-full animate-spin"></div>
                  <div className="absolute top-0 left-0 w-16 h-16 border-4 border-transparent border-t-blue-600 rounded-full animate-spin"></div>
                </div>
              </div>
              <p className="text-sm text-gray-600">{statusMessage}</p>
            </div>
          )}

          {status === 'waiting' && (
            <div className="space-y-4">
              {/* Winner Info */}
              {winnerInfo && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-start">
                    <Users className="w-5 h-5 text-blue-500 mt-0.5 mr-3 flex-shrink-0" />
                    <div className="flex-1">
                      <h4 className="text-sm font-medium text-blue-900 mb-1">
                        Winner Information
                      </h4>
                      <p className="text-sm text-blue-700">
                        <strong>Name:</strong> {winnerInfo.name || 'Anonymous'}
                      </p>
                      <p className="text-xs text-blue-600 mt-1 font-mono">
                        {winnerInfo.wallet}
                      </p>
                      <div className="mt-2">
                        {winnerInfo.hasBurned ? (
                          <span className="inline-flex items-center text-xs text-green-700 bg-green-100 px-2 py-1 rounded">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            NFT Burned
                          </span>
                        ) : (
                          <span className="inline-flex items-center text-xs text-yellow-700 bg-yellow-100 px-2 py-1 rounded">
                            <Clock className="w-3 h-3 mr-1" />
                            Waiting for NFT Burn
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Status Message */}
              <div className="text-center">
                <div className="w-12 h-12 mx-auto mb-3">
                  <Clock className="w-12 h-12 text-gray-400 animate-pulse" />
                </div>
                <p className="text-sm text-gray-600 mb-2">{statusMessage}</p>
                <p className="text-xs text-gray-500">
                  The meeting will be created automatically when the winner burns their NFT.
                  We're checking every 10 seconds for updates.
                </p>
              </div>

              {/* Manual Refresh Button */}
              <Button
                variant="outline"
                onClick={() => window.location.reload()}
                className="w-full"
              >
                Refresh Status
              </Button>
            </div>
          )}

          {status === 'ready' && meeting && (
            <div className="space-y-4">
              {/* Success Icon */}
              <div className="text-center">
                <div className="w-16 h-16 mx-auto bg-green-100 rounded-full flex items-center justify-center mb-3">
                  <Video className="w-8 h-8 text-green-600" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-1">
                  Meeting is Ready!
                </h3>
                <p className="text-sm text-gray-600">
                  {statusMessage}
                </p>
              </div>

              {/* Winner Info */}
              {winnerInfo && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                  <p className="text-sm text-green-800">
                    <strong>Meeting with:</strong> {winnerInfo.name || 'Winner'}
                  </p>
                  <p className="text-xs text-green-700 mt-1 font-mono">
                    {winnerInfo.wallet}
                  </p>
                </div>
              )}

              {/* Meeting Details */}
              <div className="bg-gray-50 rounded-lg p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Room ID:</span>
                  <span className="font-mono text-gray-900">{meeting.roomId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Duration:</span>
                  <span className="text-gray-900">{meeting.duration} minutes</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Your Role:</span>
                  <span className="text-gray-900 capitalize">{meeting.role}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Expires:</span>
                  <span className="text-gray-900">
                    {new Date(meeting.expiresAt).toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Join Button */}
              <Button
                onClick={handleJoinMeeting}
                className="w-full bg-green-600 hover:bg-green-700 text-white"
              >
                <Video className="w-4 h-4 mr-2" />
                Join Meeting as Host
              </Button>
            </div>
          )}

          {status === 'error' && (
            <div className="text-center space-y-4">
              <div className="w-16 h-16 mx-auto bg-red-100 rounded-full flex items-center justify-center">
                <X className="w-8 h-8 text-red-600" />
              </div>
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-1">
                  Error
                </h3>
                <p className="text-sm text-gray-600">
                  {error || 'Something went wrong while checking meeting status.'}
                </p>
              </div>
              <div className="flex space-x-3">
                <Button
                  variant="outline"
                  onClick={handleClose}
                  className="flex-1"
                >
                  Close
                </Button>
                <Button
                  onClick={() => window.location.reload()}
                  className="flex-1"
                >
                  Try Again
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

