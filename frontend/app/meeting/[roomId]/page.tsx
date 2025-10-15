'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import MeetingRoom from '@/components/meeting/MeetingRoom';
import { useAuth } from '@/hooks/use-auth';

export default function MeetingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated, user } = useAuth() as any;
  const [meetingData, setMeetingData] = useState<{
    meetingUrl: string;
    token: string;
    meeting: any;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Get meeting data from URL parameters or localStorage
    const meetingUrl = searchParams.get('url');
    const token = searchParams.get('token');
    const meeting = searchParams.get('meeting');

    if (meetingUrl && token) {
      setMeetingData({
        meetingUrl,
        token,
        meeting: meeting ? JSON.parse(decodeURIComponent(meeting)) : null
      });
      setLoading(false);
    } else {
      // Try to get from localStorage (fallback)
      const storedData = localStorage.getItem('meetingData');
      if (storedData) {
        try {
          const data = JSON.parse(storedData);
          setMeetingData(data);
          setLoading(false);
        } catch (error) {
          console.error('Failed to parse stored meeting data:', error);
          setError('Invalid meeting data');
          setLoading(false);
        }
      } else {
        setError('No meeting data found');
        setLoading(false);
      }
    }
  }, [searchParams]);

  const handleExitMeeting = () => {
    // Clear meeting data from localStorage
    localStorage.removeItem('meetingData');
    
    // Redirect to dashboard
    router.push('/dashboard');
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Authentication Required
          </h2>
          <p className="text-gray-600 mb-6">
            Please authenticate to access the meeting.
          </p>
          <button
            onClick={() => router.push('/')}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Go to Home
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4">
            <div className="relative">
              <div className="w-16 h-16 border-4 border-blue-200 rounded-full animate-spin"></div>
              <div className="absolute top-0 left-0 w-16 h-16 border-4 border-transparent border-t-blue-600 rounded-full animate-spin"></div>
            </div>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            Loading Meeting...
          </h3>
          <p className="text-gray-600">
            Please wait while we prepare your meeting room.
          </p>
        </div>
      </div>
    );
  }

  if (error || !meetingData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 mx-auto bg-red-100 rounded-full flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Meeting Access Error
          </h2>
          <p className="text-gray-600 mb-6">
            {error || 'Unable to load meeting data. Please try again.'}
          </p>
          <div className="space-y-3">
            <button
              onClick={() => window.location.reload()}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Try Again
            </button>
            <button
              onClick={handleExitMeeting}
              className="w-full px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <MeetingRoom
      meetingUrl={meetingData.meetingUrl}
      token={meetingData.token}
      userName={user?.email || 'User'}
      userEmail={user?.email || 'user@example.com'}
      onExit={handleExitMeeting}
    />
  );
}
