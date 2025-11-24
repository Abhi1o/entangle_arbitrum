"use client"

import { useState, useEffect } from 'react';
import { Calendar, Clock, TrendingUp, Users, ExternalLink } from 'lucide-react';
import Link from 'next/link';

interface Event {
  id: string;
  title: string;
  description: string;
  date: string;
  startTime: string;
  endTime: string;
  highestBid: string;
  bidCount: number;
  status: 'upcoming' | 'live' | 'ended';
  reservePrice: string;
}

interface CreatorUpcomingEventsProps {
  username: string;
}

export default function CreatorUpcomingEvents({ username }: CreatorUpcomingEventsProps) {
  const [events, setEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Load events from API or localStorage
    const loadEvents = async () => {
      try {
        // Mock data - in production, fetch from your backend
        const mockEvents: Event[] = [
          {
            id: '1',
            title: '1-on-1 Strategy Session',
            description: 'Exclusive consultation about growth strategies and market insights',
            date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
            startTime: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
            endTime: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000 + 60 * 60 * 1000).toISOString(),
            highestBid: '0.5',
            bidCount: 12,
            status: 'upcoming',
            reservePrice: '0.1'
          },
          {
            id: '2',
            title: 'AMA Session',
            description: 'Ask me anything about my journey and experiences',
            date: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
            startTime: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
            endTime: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000 + 45 * 60 * 1000).toISOString(),
            highestBid: '0.3',
            bidCount: 8,
            status: 'upcoming',
            reservePrice: '0.05'
          },
          {
            id: '3',
            title: 'Portfolio Review',
            description: 'Get personalized feedback on your portfolio and projects',
            date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
            startTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
            endTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000 + 30 * 60 * 1000).toISOString(),
            highestBid: '0.2',
            bidCount: 5,
            status: 'upcoming',
            reservePrice: '0.08'
          }
        ];

        setEvents(mockEvents);
        setIsLoading(false);
      } catch (error) {
        console.error('Failed to load events:', error);
        setIsLoading(false);
      }
    };

    loadEvents();
  }, [username]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit'
    });
  };

  const getDuration = (start: string, end: string) => {
    const startDate = new Date(start);
    const endDate = new Date(end);
    const minutes = Math.floor((endDate.getTime() - startDate.getTime()) / (1000 * 60));
    
    if (minutes >= 60) {
      const hours = Math.floor(minutes / 60);
      const remainingMinutes = minutes % 60;
      return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
    }
    return `${minutes}m`;
  };

  if (isLoading) {
    return (
      <div className="bg-gradient-to-br from-white/[0.08] to-white/[0.02] backdrop-blur-xl rounded-3xl border border-white/10 p-6 shadow-2xl">
        <h2 className="text-xl font-bold text-white mb-6 tracking-tight">Upcoming Events</h2>
        <div className="flex items-center justify-center py-12">
          <div className="w-8 h-8 border-4 border-[#FEDE9D] border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <div className="bg-gradient-to-br from-white/[0.08] to-white/[0.02] backdrop-blur-xl rounded-3xl border border-white/10 p-6 shadow-2xl">
        <h2 className="text-xl font-bold text-white mb-6 tracking-tight">Upcoming Events</h2>
        <div className="text-center py-12">
          <Calendar className="w-12 h-12 text-white/20 mx-auto mb-3" />
          <p className="text-white/60 text-sm">No upcoming events</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-white/[0.08] to-white/[0.02] backdrop-blur-xl rounded-3xl border border-white/10 p-6 shadow-2xl">
      <h2 className="text-xl font-bold text-white mb-6 tracking-tight">Upcoming Events</h2>
      
      <div className="space-y-4">
        {events.map((event) => (
          <Link
            key={event.id}
            href={`/event/${event.id}`}
            className="block bg-gradient-to-br from-white/[0.05] to-white/[0.02] backdrop-blur-sm rounded-2xl p-5 border border-white/10 hover:border-white/20 transition-all duration-300 hover:scale-[1.01] group"
          >
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              {/* Event Info */}
              <div className="flex-1 space-y-3">
                <div className="flex items-start justify-between">
                  <h3 className="text-lg font-semibold text-white group-hover:text-[#FEDE9D] transition-colors">
                    {event.title}
                  </h3>
                  <ExternalLink className="w-4 h-4 text-white/40 group-hover:text-[#FEDE9D] transition-colors flex-shrink-0 ml-2" />
                </div>
                
                <p className="text-white/60 text-sm line-clamp-2">
                  {event.description}
                </p>

                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <div className="flex items-center space-x-2 text-white/70">
                    <Calendar className="w-4 h-4 text-[#FEDE9D]" />
                    <span>{formatDate(event.date)}</span>
                  </div>
                  
                  <div className="flex items-center space-x-2 text-white/70">
                    <Clock className="w-4 h-4 text-[#FEDE9D]" />
                    <span>{formatTime(event.startTime)} • {getDuration(event.startTime, event.endTime)}</span>
                  </div>

                  <div className="flex items-center space-x-2 text-white/70">
                    <Users className="w-4 h-4 text-[#FEDE9D]" />
                    <span>{event.bidCount} bids</span>
                  </div>
                </div>
              </div>

              {/* Bid Info */}
              <div className="flex md:flex-col items-center md:items-end gap-3 md:gap-2">
                <div className="flex-1 md:flex-none text-left md:text-right">
                  <div className="text-white/40 text-xs font-medium uppercase tracking-wide mb-1">
                    Highest Bid
                  </div>
                  <div className="flex items-center space-x-2 md:justify-end">
                    <TrendingUp className="w-4 h-4 text-green-400" />
                    <span className="text-white text-xl font-bold">
                      {event.highestBid} AVAX
                    </span>
                  </div>
                  <div className="text-white/40 text-xs mt-1">
                    Reserve: {event.reservePrice} AVAX
                  </div>
                </div>

                <button className="px-6 py-2 bg-gradient-to-r from-[#FEDE9D] to-[#E5C784] hover:from-[#FFE5A8] hover:to-[#EDD094] text-black font-semibold rounded-xl transition-all duration-300 text-sm shadow-lg hover:shadow-xl shadow-[#FEDE9D]/20 hover:scale-105 active:scale-95 whitespace-nowrap">
                  Place Bid
                </button>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
