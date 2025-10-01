"use client"
import { useState, useEffect, useCallback } from 'react';

interface TrendingCreator {
  id: string;
  name: string;
  symbol: string;
  price: string;
  change: number;
  changePercent: string;
  avatar: string;
  verified: boolean;
  rank?: number;
}

interface UseTrendingCreatorsReturn {
  trendingCreators: TrendingCreator[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export const useTrendingCreators = (limit: number = 7): UseTrendingCreatorsReturn => {
  const [trendingCreators, setTrendingCreators] = useState<TrendingCreator[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Mock data for trending creators
  const mockCreators: TrendingCreator[] = [
    {
      id: '1',
      name: 'Elon Musk',
      symbol: 'ELON',
      price: '$1,234.56',
      change: 12.5,
      changePercent: '+12.5%',
      avatar: '/assets/home-page/person.png',
      verified: true,
      rank: 1
    },
    {
      id: '2',
      name: 'Vitalik Buterin',
      symbol: 'VITALIK',
      price: '$987.65',
      change: -5.2,
      changePercent: '-5.2%',
      avatar: '/assets/home-page/person.png',
      verified: true,
      rank: 2
    },
    {
      id: '3',
      name: 'Naval Ravikant',
      symbol: 'NAVAL',
      price: '$756.43',
      change: 8.7,
      changePercent: '+8.7%',
      avatar: '/assets/home-page/person.png',
      verified: true,
      rank: 3
    },
    {
      id: '4',
      name: 'Tim Ferriss',
      symbol: 'TIM',
      price: '$543.21',
      change: 3.1,
      changePercent: '+3.1%',
      avatar: '/assets/home-page/person.png',
      verified: true,
      rank: 4
    },
    {
      id: '5',
      name: 'Gary Vaynerchuk',
      symbol: 'GARY',
      price: '$432.10',
      change: -2.8,
      changePercent: '-2.8%',
      avatar: '/assets/home-page/person.png',
      verified: true,
      rank: 5
    },
    {
      id: '6',
      name: 'Balaji Srinivasan',
      symbol: 'BALAJI',
      price: '$321.98',
      change: 15.3,
      changePercent: '+15.3%',
      avatar: '/assets/home-page/person.png',
      verified: true,
      rank: 6
    },
    {
      id: '7',
      name: 'Cathie Wood',
      symbol: 'CATHIE',
      price: '$210.87',
      change: 6.9,
      changePercent: '+6.9%',
      avatar: '/assets/home-page/person.png',
      verified: true,
      rank: 7
    }
  ];

  const fetchTrendingCreators = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Return mock data for now
      // In a real implementation, this would fetch from your smart contract or API
      const creators = mockCreators.slice(0, limit);
      setTrendingCreators(creators);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch trending creators');
    } finally {
      setIsLoading(false);
    }
  }, [limit]);

  const refetch = useCallback(() => {
    fetchTrendingCreators();
  }, [fetchTrendingCreators]);

  useEffect(() => {
    fetchTrendingCreators();
  }, [fetchTrendingCreators]);

  return {
    trendingCreators,
    isLoading,
    error,
    refetch
  };
};
