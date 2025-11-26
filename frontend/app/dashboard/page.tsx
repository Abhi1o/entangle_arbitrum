"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Copy, Plus, Calendar, Clock, Users, Trophy, TrendingUp, ArrowRight, RefreshCw, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMeetingApi } from "@/lib/api-service";
import { useAuth } from "@/hooks/use-auth";
import { MeetingAuctionService } from "@/lib/contract";
import { useAccount } from "@getpara/react-sdk";
import CancelAuctionModal from "@/components/ui/cancel-auction-modal";
import NFTBurnModal from "@/components/modals/NFTBurnModal";
import { nftBurnService, BurnableNFT } from "@/lib/nft-burn-service";
import { toast } from "sonner";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function Dashboard() {
	const router = useRouter();
	
	// Modal states
	const [cancelModalOpen, setCancelModalOpen] = useState(false);
	const [cancelAuctionId, setCancelAuctionId] = useState<bigint | null>(null);
	const [cancelLoading, setCancelLoading] = useState(false);
	const [auctionModalData, setAuctionModalData] = useState<any>(null);
	
	// NFT Burning states
	const [nftBurnModalOpen, setNftBurnModalOpen] = useState(false);
	const [selectedNFT, setSelectedNFT] = useState<BurnableNFT | null>(null);
	const [burnableNFTs, setBurnableNFTs] = useState<BurnableNFT[]>([]);
	const [loadingNFTs, setLoadingNFTs] = useState(false);
	const [burnedNFTs, setBurnedNFTs] = useState<Set<string>>(new Set()); // Track burned NFT token IDs
	const [burningNFT, setBurningNFT] = useState<string | null>(null); // Track currently burning NFT
	
	// Active tab state
	const [activeTab, setActiveTab] = useState("host");
	
	// Contract service state - use ref to prevent re-initialization
	const contractServiceRef = useRef<MeetingAuctionService | null>(null);
	const [contractService, setContractService] = useState<MeetingAuctionService | null>(null);
	
	// Dashboard data state - consolidated
	const [dashboardData, setDashboardData] = useState<{
		host: {
		upcomingEvents: any[];
		eventsInAuction: any[];
		pastEvents: any[];
		};
		user: {
		myBids: any[];
		myBidAuctions: any[];
		pastEvents: any[];
		pastEventAuctions: any[];
		};
		myMeetings: any[];
		myNFTs: any[];
	}>({
		host: {
			upcomingEvents: [],
			eventsInAuction: [],
			pastEvents: []
		},
		user: {
		myBids: [],
		myBidAuctions: [],
		pastEvents: [],
		pastEventAuctions: []
		},
		myMeetings: [],
		myNFTs: []
	});
	
	// Loading states - consolidated
	const [loading, setLoading] = useState<{
		dashboard: boolean;
		meetings: boolean;
		nfts: boolean;
	}>({
		dashboard: false,
		meetings: false,
		nfts: false
	});
	
	const [dataLoaded, setDataLoaded] = useState(false);
	
	const { getMyMeetings, getMyAuctionNFTs } = useMeetingApi();
	const { isLoggedIn, isAuthenticated, isHydrated } = useAuth();
	const account = useAccount();

	// Initialize contract service - memoized to prevent re-initialization
	const initializeContractService = useCallback(async () => {
		if (contractServiceRef.current) return contractServiceRef.current;
		
		try {
			const service = MeetingAuctionService.getInstance();
				await service.initializeReadOnly();
			contractServiceRef.current = service;
				setContractService(service);
			return service;
			} catch (error) {
				console.error('Failed to initialize contract service:', error);
			return null;
			}
	}, []);

	// Initialize contract service once
	useEffect(() => {
		initializeContractService();
	}, [initializeContractService]);

	// Memoize user address to prevent unnecessary re-renders
	const userAddress = useMemo(() => {
		return account?.embedded?.wallets?.[0]?.address as `0x${string}`;
	}, [account?.embedded?.wallets?.[0]?.address]);

	// Cache for preventing duplicate API calls
	const dataCacheRef = useRef<{
		lastLoadTime: number;
		cacheKey: string;
		data: any;
	}>({
		lastLoadTime: 0,
		cacheKey: '',
		data: null
	});

	// Load all data in one optimized function with caching
	const loadAllData = useCallback(async (forceRefresh = false) => {
		if (!contractService || !userAddress) return;

		// Wait for authentication to complete before making API calls
		if (!isHydrated || !isAuthenticated) {
			console.log('⏳ Dashboard: Waiting for authentication to complete...');
			console.log('isHydrated:', isHydrated, 'isAuthenticated:', isAuthenticated);
			return;
		}

		const cacheKey = `${userAddress}-${dataLoaded}`;
		const now = Date.now();
		const CACHE_DURATION = 30000; // 30 seconds cache

		// Check cache first
		if (!forceRefresh &&
			dataCacheRef.current.cacheKey === cacheKey &&
			now - dataCacheRef.current.lastLoadTime < CACHE_DURATION &&
			dataLoaded) {
			console.log('Using cached data');
			return;
		}

		try {
			setLoading(prev => ({ ...prev, dashboard: true }));

			console.log('🔐 Dashboard: Making authenticated API calls...');

			// Load all data in parallel
			const [hostData, userData, meetingsResult, nftsResult] = await Promise.allSettled([
				contractService.getHostDashboardCategorized(userAddress),
				contractService.getUserDashboardCategorized(userAddress),
				getMyMeetings(),
				getMyAuctionNFTs()
			]);
			
			// Update dashboard data with all results
			const newData = {
				host: hostData.status === 'fulfilled' ? hostData.value : dashboardData.host,
				user: userData.status === 'fulfilled' ? userData.value : dashboardData.user,
				myMeetings: meetingsResult.status === 'fulfilled' && meetingsResult.value?.success 
					? meetingsResult.value.meetings.map((meeting: any) => [
						meeting.title || meeting.eventName || 'Untitled Meeting',
						meeting.eventDate ? new Date(meeting.eventDate).toLocaleDateString() : 'TBD',
						meeting.eventStartTime ? new Date(meeting.eventStartTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'TBD',
						meeting.winnerName || 'Pending',
						`$${meeting.winningBid || meeting.reservePrice || '0'}`
					]) : dashboardData.myMeetings,
				myNFTs: nftsResult.status === 'fulfilled' && nftsResult.value?.success 
					? nftsResult.value.nfts : dashboardData.myNFTs
			};
			
			setDashboardData(newData);
			
			// Update cache
			dataCacheRef.current = {
				lastLoadTime: now,
				cacheKey,
				data: newData
			};
			
			setDataLoaded(true);
		} catch (error) {
			console.error('Failed to load dashboard data:', error);
		} finally {
			setLoading(prev => ({ ...prev, dashboard: false }));
		}
	}, [contractService, userAddress, dataLoaded, getMyMeetings, getMyAuctionNFTs, dashboardData, isHydrated, isAuthenticated]);

	// Load burnable NFTs for auction winners
	const loadBurnableNFTs = useCallback(async () => {
		if (!userAddress) return;
		
		setLoadingNFTs(true);
		try {
			console.log('🔍 Loading burnable NFTs for wallet:', userAddress);
			const nfts = await nftBurnService.getBurnableNFTs(userAddress);
			setBurnableNFTs(nfts);
			console.log(`✅ Found ${nfts.length} burnable NFTs`);
		} catch (error) {
			console.error('❌ Failed to load burnable NFTs:', error);
			toast.error('Failed to load burnable NFTs');
		} finally {
			setLoadingNFTs(false);
		}
	}, [userAddress]);

	// Load data when contract service is ready - optimized dependencies
	useEffect(() => {
		if (contractService && userAddress && !dataLoaded && isHydrated && isAuthenticated) {
			console.log('✅ Dashboard: All conditions met, loading data...');
			loadAllData();
			loadBurnableNFTs(); // Load burnable NFTs for winners
		}
	}, [contractService, userAddress, dataLoaded, loadAllData, loadBurnableNFTs, isHydrated, isAuthenticated]);

	// Memoized auction data getter
	const getAuctionDataAsync = useCallback(async (auctionId: bigint) => {
		const auction = dashboardData.host.eventsInAuction.find(event => event.id === auctionId);
		if (!auction) return undefined;

		let timeLeftText = "Unknown";
		
		if (auction.ended) {
			timeLeftText = "Expired";
		} else {
			try {
				if (contractService) {
					const currentBlock = await contractService.getCurrentBlockNumber();
					const endBlock = Number(auction.endBlock);
					const blocksRemaining = endBlock - Number(currentBlock);

					if (blocksRemaining > 0) {
						// Block time: 12 seconds per block (12000ms)
						const timeLeftMs = blocksRemaining * 12000;
						const days = Math.floor(timeLeftMs / (1000 * 60 * 60 * 24));
						const hours = Math.floor((timeLeftMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
						const minutes = Math.floor((timeLeftMs % (1000 * 60 * 60)) / (1000 * 60));
						
						if (days > 0) {
							timeLeftText = `${days} day${days > 1 ? 's' : ''}`;
						} else if (hours > 0) {
							timeLeftText = `${hours} hour${hours > 1 ? 's' : ''}`;
						} else if (minutes > 0) {
							timeLeftText = `${minutes} minute${minutes > 1 ? 's' : ''}`;
						} else {
							timeLeftText = "Less than 1 minute";
						}
					} else {
						timeLeftText = "Expired";
					}
				} else {
					const eventDate = Number(auction.eventDate) * 1000;
					const now = Date.now();
					
					if (eventDate > now) {
						const timeUntilEvent = eventDate - now;
						const days = Math.floor(timeUntilEvent / (1000 * 60 * 60 * 24));
						const hours = Math.floor((timeUntilEvent % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
						const minutes = Math.floor((timeUntilEvent % (1000 * 60 * 60)) / (1000 * 60));
						
						if (days > 0) {
							timeLeftText = `${days} day${days > 1 ? 's' : ''}`;
						} else if (hours > 0) {
							timeLeftText = `${hours} hour${hours > 1 ? 's' : ''}`;
						} else if (minutes > 0) {
							timeLeftText = `${minutes} minute${minutes > 1 ? 's' : ''}`;
						} else {
							timeLeftText = "Less than 1 minute";
						}
					} else {
						timeLeftText = "Expired";
					}
				}
			} catch (error) {
				console.error('Error calculating time left:', error);
				timeLeftText = "Unknown";
			}
		}

		const currentBid = auction.highestBid ? `${Number(auction.highestBid) / 1e18} ETH` : `${Number(auction.reservePrice) / 1e18} ETH`;

		return {
			id: auction.id.toString(),
			title: auction.eventName || auction.sellerName || `Auction #${auction.id}`,
			currentBid: currentBid,
			bidCount: auction.bidCount || 0,
			timeLeft: timeLeftText
		};
	}, [dashboardData.host.eventsInAuction, contractService]);

	const handleCancelAuction = useCallback(async (auctionId: bigint) => {
		setCancelAuctionId(auctionId);
		setCancelModalOpen(true);
		
		try {
			const auctionData = await getAuctionDataAsync(auctionId);
			setAuctionModalData(auctionData);
		} catch (error) {
			console.error('Error loading auction data:', error);
			setAuctionModalData(null);
		}
	}, [getAuctionDataAsync]);

	const handleConfirmCancel = useCallback(async () => {
		if (!contractService || !cancelAuctionId) return;
		
		setCancelLoading(true);
		try {
			await contractService.cancelAuction(cancelAuctionId);
			setDataLoaded(false);
			await loadAllData();
			
			toast.success('Auction cancelled successfully');
		} catch (error) {
			console.error('Failed to cancel auction:', error);
			toast.error('Failed to cancel auction');
		} finally {
			setCancelLoading(false);
			setCancelModalOpen(false);
			setCancelAuctionId(null);
		}
	}, [contractService, cancelAuctionId, loadAllData]);

	// Handle NFT burn for meeting access
	const handleBurnNFTForMeeting = useCallback((nft: BurnableNFT) => {
		setSelectedNFT(nft);
		setNftBurnModalOpen(true);
	}, []);

	// Handle successful NFT burn and meeting access
	const handleMeetingAccessSuccess = useCallback((meetingUrl: string, token: string, meeting: any) => {
		// Mark NFT as burned
		if (selectedNFT) {
			setBurnedNFTs(prev => new Set(prev).add(selectedNFT.tokenId));
		}

		// Store meeting data in localStorage for the meeting page
		const meetingData = {
			meetingUrl,
			token,
			meeting
		};
		localStorage.setItem('meetingData', JSON.stringify(meetingData));

		// Close modal
		setNftBurnModalOpen(false);
		setSelectedNFT(null);

		// Show success message with join meeting button
		toast.success('NFT burned successfully! You can now join the meeting.');

		// Reload burnable NFTs to update the list
		loadBurnableNFTs();
	}, [router, selectedNFT, loadBurnableNFTs]);

	// Handle join meeting for hosts (direct meeting creation)
	const handleJoinMeeting = useCallback(async (event: any, userRole: 'host' | 'attendee' = 'host') => {
		try {
			// Determine user details based on role
			const isHost = userRole === 'host';
			const hostName = isHost ? 'Host' : 'Guest';
			const hostEmail = isHost ? 'host@example.com' : 'guest@example.com';
			const guestName = isHost ? 'Guest' : 'Host';
			const guestEmail = isHost ? 'guest@example.com' : 'host@example.com';

			// Prepare request body
			const requestBody = {
				hostName: isHost ? hostName : guestName,
				hostEmail: isHost ? hostEmail : guestEmail,
				guestName: isHost ? guestName : hostName,
				guestEmail: isHost ? guestEmail : hostEmail,
				meetingName: event.eventName || 'Meeting',
				duration: 60
			};

			// Call the meeting creation API
			const response = await fetch('https://saigreen.cloud/api/meetings/create-direct', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify(requestBody)
			});

			if (!response.ok) {
				throw new Error('Failed to create meeting');
			}

			const data = await response.json();

			if (data.success) {
				// Get the appropriate URL based on user role
				const meetingUrl = isHost ? data.participants.host.url : data.participants.guest.url;

				// Open meeting link in new tab
				window.open(meetingUrl, '_blank');

				toast.success('Opening meeting...');
			} else {
				throw new Error('Failed to create meeting');
			}
		} catch (error) {
			console.error('Failed to join meeting:', error);
			toast.error('Failed to join meeting');
		}
	}, []);

	// Handle direct join meeting after NFT burn
	const handleJoinMeetingAfterBurn = useCallback(async (event: any) => {
		try {
			// Get meeting data from the burned NFT
			const meetingData = localStorage.getItem('meetingData');
			if (meetingData) {
				const { meetingUrl } = JSON.parse(meetingData);
				window.open(meetingUrl, '_blank');
				toast.success('Opening meeting...');
			} else {
				// Fallback: try to join meeting directly
				await handleJoinMeeting(event, 'attendee');
			}
		} catch (error) {
			console.error('Failed to join meeting:', error);
			toast.error('Failed to join meeting');
		}
	}, [handleJoinMeeting]);



	// Handle NFT burn for meeting access (for attendees)
	const handleNFTBurnForMeeting = useCallback((nftOrEvent: BurnableNFT | any) => {
		// Check if it's a BurnableNFT or an event
		if ('tokenId' in nftOrEvent && 'auctionId' in nftOrEvent) {
			// It's a BurnableNFT, use it directly
			setSelectedNFT(nftOrEvent as BurnableNFT);
			setNftBurnModalOpen(true);
		} else {
			// It's an event, find the corresponding NFT
			const eventNFT = burnableNFTs.find(nft => nft.auctionId === nftOrEvent.id?.toString());

			if (eventNFT) {
				setSelectedNFT(eventNFT);
				setNftBurnModalOpen(true);
			} else {
				toast.error('No NFT available for this event. Please ensure you have won the auction and received an NFT.');
			}
		}
	}, [burnableNFTs]);

	const refreshDashboardData = useCallback(async () => {
		setDataLoaded(false);
		await loadAllData(true); // Force refresh
	}, [loadAllData]);

	// Memoized utility functions
	const formatDate = useCallback((timestamp: bigint) => {
		return new Date(Number(timestamp) * 1000).toLocaleDateString('en-US', {
			month: 'short',
			day: 'numeric',
			year: 'numeric'
		});
	}, []);

	const formatTime = useCallback((timestamp: bigint) => {
		return new Date(Number(timestamp) * 1000).toLocaleTimeString('en-US', {
			hour: '2-digit',
			minute: '2-digit'
		});
	}, []);

	const formatPrice = useCallback((price: bigint) => {
		return `$${(Number(price) / 1e18).toFixed(2)}`;
	}, []);

	const formatAddress = useCallback((address: string) => {
		return `${address.slice(0, 6)}...${address.slice(-4)}`;
	}, []);

	// Loading component
	const LoadingSpinner = () => (
		<div className="flex items-center justify-center py-12">
			<div className="relative">
				<div className="w-8 h-8 border-2 border-white/20 rounded-full animate-spin"></div>
				<div className="absolute top-0 left-0 w-8 h-8 border-2 border-transparent border-t-white rounded-full animate-spin"></div>
			</div>
		</div>
	);

	// Empty state component
	const EmptyState = ({ title, description, icon: Icon }: { title: string; description: string; icon: any }) => (
		<div className="flex flex-col items-center justify-center py-16 px-8 text-center">
			<div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-6">
				<Icon className="w-8 h-8 text-white/40" />
			</div>
			<h3 className="text-lg font-medium text-white/60 mb-2">{title}</h3>
			<p className="text-sm text-white/40 max-w-sm">{description}</p>
		</div>
	);

	// Event card component
	const EventCard = ({ event, type, onAction, onJoinMeeting, onBurnNFT, isWinner = false }: {
		event: any;
		type: string;
		onAction?: () => void;
		onJoinMeeting?: () => void;
		onBurnNFT?: () => void;
		isWinner?: boolean;
	}) => {
		const isUpcoming = type === 'upcoming';
		const isInAuction = type === 'auction';
		const isPast = type === 'past';

		// Check if user is the winner (for attendee dashboard)
		const isUserWinner = isWinner || (event.highestBidder?.toLowerCase() === userAddress?.toLowerCase());

		// Find if this event has a burnable NFT
		const eventNFT = burnableNFTs.find(nft => nft.auctionId === event.id?.toString());
		const hasNFT = !!eventNFT;
		const nftBurned = eventNFT ? burnedNFTs.has(eventNFT.tokenId) : false;
		const isCurrentlyBurning = eventNFT ? burningNFT === eventNFT.tokenId : false;

		// Check if the event is ready for joining
		const canJoinMeeting = (isUpcoming || (isPast && nftBurned));
		const needsBurn = isPast && isUserWinner && hasNFT && !nftBurned;

		return (
			<div
				className="group relative glass-card hover-lift rounded-2xl p-6 cursor-pointer"
				onClick={() => window.location.href = `/event/${event.id}`}
			>
				<div className="flex items-start justify-between mb-4">
					<div className="flex-1">
						<h3 className="text-lg font-semibold text-white mb-2 group-hover:text-white/90 transition-colors">
							{event.eventName || 'Untitled Event'}
						</h3>
						<div className="flex items-center space-x-4 text-sm text-white/60">
							<div className="flex items-center space-x-1">
								<Calendar className="w-4 h-4" />
								<span>{formatDate(event.eventDate)}</span>
							</div>
							<div className="flex items-center space-x-1">
								<Clock className="w-4 h-4" />
								<span>{formatTime(event.eventStartTime)}</span>
							</div>
						</div>
					</div>
					<div className="flex items-center space-x-2">
						{isInAuction && (
							<div className="px-3 py-1 bg-yellow-500/20 text-yellow-400 rounded-full text-xs font-medium status-indicator animate-pulse-glow">
								Live Auction
							</div>
						)}
						{isUpcoming && (
							<div className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-xs font-medium status-indicator">
								Upcoming
							</div>
						)}
						{isPast && (
							<div className="px-3 py-1 bg-gray-500/20 text-gray-400 rounded-full text-xs font-medium status-indicator">
								Completed
							</div>
						)}
					</div>
				</div>

				<div className="flex items-center justify-between">
					<div className="flex items-center space-x-4">
						<div className="text-sm text-white/60">
							<span className="block">Highest Bid</span>
							<span className="text-lg font-semibold text-white">
								{formatPrice(event.highestBid)}
							</span>
						</div>
						{event.highestBidder && (
							<div className="text-sm text-white/60">
								<span className="block">Winner</span>
								<span className="text-white font-medium">
									{formatAddress(event.highestBidder)}
								</span>
							</div>
						)}
					</div>
					<ArrowRight className="w-5 h-5 text-white/40 group-hover:text-white/60 group-hover:translate-x-1 transition-all duration-200" />
				</div>

				{/* Action buttons section */}
				<div className="mt-4 pt-4 border-t border-white/10 space-y-2">
					{isInAuction && onAction && (
						<button
							onClick={(e) => {
								e.stopPropagation();
								onAction();
							}}
							className="text-red-400 hover:text-red-300 text-sm font-medium transition-colors"
						>
							Cancel Auction
						</button>
					)}

					{/* Burn NFT button for winners who haven't burned yet */}
					{needsBurn && onBurnNFT && (
						<button
							onClick={(e) => {
								e.stopPropagation();
								onBurnNFT();
							}}
							disabled={isCurrentlyBurning}
							className="w-full bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-xl font-medium transition-all duration-200 hover:scale-105 text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
						>
							<Flame className="w-4 h-4" />
							{isCurrentlyBurning ? 'Joining...' : 'Join Meeting'}
						</button>
					)}

					{/* Join meeting button - shown after NFT is burned or for hosts */}
					{canJoinMeeting && onJoinMeeting && (
						<button
							onClick={(e) => {
								e.stopPropagation();
								onJoinMeeting();
							}}
							className="w-full bg-[#FEDE9D] text-black hover:bg-white/90 px-4 py-2 rounded-xl font-medium transition-all duration-200 hover:scale-105 text-sm"
						>
							Join Meeting
						</button>
					)}

					{/* NFT Status indicator */}
					{isPast && isUserWinner && hasNFT && (
						<div className="flex items-center gap-2 text-xs">
							{nftBurned ? (
								<span className="text-green-400 flex items-center gap-1">
									<svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
										<path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"/>
									</svg>
									NFT Burned - Ready to Join
								</span>
							) : (
								<span className="text-yellow-400 flex items-center gap-1">
									<Flame className="w-4 h-4" />
									NFT Required to Join
								</span>
							)}
						</div>
					)}
				</div>
			</div>
		);
	};

	// Bid card component
	const BidCard = ({ bid, auction }: { bid: any; auction: any }) => (
		<Link href={`/event/${bid.auctionId}`}>
			<div className="group relative glass-card hover-lift rounded-2xl p-6 cursor-pointer">
			<div className="flex items-start justify-between mb-4">
				<div className="flex-1">
					<h3 className="text-lg font-semibold text-white mb-2 group-hover:text-white/90 transition-colors">
						{auction?.eventName || `Auction #${bid.auctionId}`}
					</h3>
					<div className="flex items-center space-x-4 text-sm text-white/60">
						<div className="flex items-center space-x-1">
							<Calendar className="w-4 h-4" />
							<span>{auction?.eventDate ? formatDate(auction.eventDate) : 'TBD'}</span>
						</div>
						<div className="flex items-center space-x-1">
							<Clock className="w-4 h-4" />
							<span>{auction?.eventStartTime ? formatTime(auction.eventStartTime) : 'TBD'}</span>
						</div>
					</div>
				</div>
				<div className="flex items-center space-x-2">
					{bid.isWinning ? (
						<div className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-xs font-medium status-indicator animate-pulse-glow">
							Winning
						</div>
					) : (
						<div className="px-3 py-1 bg-red-500/20 text-red-400 rounded-full text-xs font-medium status-indicator">
							Outbid
						</div>
					)}
				</div>
			</div>

			<div className="flex items-center justify-between">
				<div className="flex items-center space-x-6">
					<div className="text-sm text-white/60">
						<span className="block">Your Bid</span>
						<span className="text-lg font-semibold text-white">
							{formatPrice(bid.highestBidAmount)}
						</span>
					</div>
					<div className="text-sm text-white/60">
						<span className="block">Total Bids</span>
						<span className="text-white font-medium">
							{bid.totalBidsPlaced}
						</span>
					</div>
				</div>
				<ArrowRight className="w-5 h-5 text-white/40 group-hover:text-white/60 group-hover:translate-x-1 transition-all duration-200" />
			</div>
			</div>
		</Link>
	);

	return (
		<>
		<div className="min-h-screen ">
			<div className="container mx-auto px-4 sm:px-6 py-8 sm:py-12 dashboard-scroll ">
				{/* Header */}
				<div className="mb-8">
					<h1 className="text-4xl font-bold text-white mb-4">Dashboard</h1>
					<p className="text-white/60 text-lg">Manage your events and track your bids</p>
				</div>

				{/* Tabs and Quick Actions Row */}
				<div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 mb-8">
					{/* Tabs - Left Side */}
					<div className="flex-shrink-0">
						<div className="bg-white/5 backdrop-blur-sm border-2 border-[#FEDE9D] rounded-[30px] p-1 w-full lg:w-auto">
							<div className="flex gap-2">
								<button
									onClick={() => setActiveTab("host")}
									className={`flex-1 lg:flex-none py-1.5 px-6 rounded-[20px] transition-all duration-200 ${
										activeTab === "host" 
											? "bg-[#FEDE9D] text-black rounded-[20px] font-semibold" 
											: "hover:bg-white/10"
									}`}
								>
									Host Dashboard
								</button>
								<button
									onClick={() => setActiveTab("attendee")}
									className={`flex-1 lg:flex-none py-1.5 px-6 rounded-[20px] transition-all duration-200 ${
										activeTab === "attendee" 
											? "bg-[#FEDE9D] text-black rounded-[20px] font-semibold" 
											: "hover:bg-white/10"
									}`}
								>
									Attendee Dashboard
								</button>
							</div>
						</div>
					</div>

					{/* Quick Actions - Right Side */}
					<div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 lg:flex-shrink-0">
						{/* Host Actions */}
						{activeTab === "host" && (
							<div className="flex  flex-row gap-3 justify-between">
								<Button
									variant="outline"
									onClick={refreshDashboardData}
									disabled={loading.dashboard}
									className="border-[#FEDE9D] text-white hover:bg-white/10 px-6 py-3 rounded-[20px] transition-all duration-200 whitespace-nowrap"
								>
									<RefreshCw className={`w-5 h-5 mr-2 ${loading.dashboard ? 'animate-spin' : ''}`} />
									Refresh
								</Button>
								<Button
									onClick={() => window.location.href = "/create-event"}
									className="bg-[#FEDE9D] text-black hover:bg-white/90 px-6 py-3 rounded-[20px] font-medium transition-all duration-200 hover:scale-105 whitespace-nowrap"
								>
									<Plus className="w-5 h-5 mr-2" />
									Create Event
								</Button>
							</div>
						)}

						{/* Attendee Actions */}
						{activeTab === "attendee" && (
							<div className="flex flex-row gap-3">
								<Button
									variant="outline"
									onClick={refreshDashboardData}
									disabled={loading.dashboard}
									className="border-[#FEDE9D] text-white hover:bg-white/10 px-6 py-3 rounded-[20px] transition-all duration-200 whitespace-nowrap"
								>
									<RefreshCw className={`w-5 h-5 mr-2 ${loading.dashboard ? 'animate-spin' : ''}`} />
									Refresh
								</Button>
								<Button
									onClick={() => window.location.href = "/market-place"}
									className="bg-[#FEDE9D] text-black hover:bg-white/90 px-6 py-3 rounded-[20px] font-medium transition-all duration-200 hover:scale-105 whitespace-nowrap"
								>
									<Users className="w-5 h-5 mr-2" />
									Browse Events
								</Button>
							</div>
						)}
					</div>
				</div>

				{/* Tab Content */}
				<div className="space-y-8">
					{/* Host Dashboard */}
					{activeTab === "host" && (
						<div className="space-y-12">

						{/* Events In Auction */}
						<section>
							<div className="flex items-center justify-between mb-8">
								<div className="flex items-center space-x-3">
									<div className="w-10 h-10 rounded-xl bg-yellow-500/20 flex items-center justify-center">
										<TrendingUp className="w-5 h-5 text-yellow-400" />
									</div>
									<div>
										<h2 className="text-2xl font-bold text-white">Events In Auction</h2>
										<p className="text-white/60">Live auctions that are currently active</p>
									</div>
								</div>
								<div className="text-sm text-white/40">
									{dashboardData.host.eventsInAuction.length} active
								</div>
							</div>

							{loading.dashboard ? (
								<LoadingSpinner />
							) : dashboardData.host.eventsInAuction.length > 0 ? (
								<div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 dashboard-grid">
									{dashboardData.host.eventsInAuction.map((event, index) => (
										<div key={event.id} className="animate-fade-in" style={{ animationDelay: `${index * 100}ms` }}>
											<EventCard 
												event={event} 
												type="auction" 
												onAction={() => handleCancelAuction(event.id)}
											/>
										</div>
									))}
								</div>
							) : (
								<EmptyState 
									title="No Active Auctions" 
									description="Create an event to start an auction and begin receiving bids."
									icon={TrendingUp}
								/>
							)}
						</section>

						{/* Upcoming Events */}
						<section>
							<div className="flex items-center justify-between mb-8">
								<div className="flex items-center space-x-3">
									<div className="w-10 h-10 rounded-xl bg-green-500/20 flex items-center justify-center">
										<Calendar className="w-5 h-5 text-green-400" />
									</div>
									<div>
										<h2 className="text-2xl font-bold text-white">Upcoming Events</h2>
										<p className="text-white/60">Events with completed auctions, meetings scheduled</p>
									</div>
								</div>
								<div className="text-sm text-white/40">
									{dashboardData.host.upcomingEvents.length} upcoming
								</div>
							</div>

							{loading.dashboard ? (
								<LoadingSpinner />
							) : dashboardData.host.upcomingEvents.length > 0 ? (
								<div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 dashboard-grid">
									{dashboardData.host.upcomingEvents.map((event, index) => (
										<div key={event.id} className="animate-fade-in" style={{ animationDelay: `${index * 100}ms` }}>
											<EventCard 
												event={event} 
												type="upcoming" 
												onJoinMeeting={() => handleJoinMeeting(event, 'host')}
											/>
										</div>
									))}
								</div>
							) : (
								<EmptyState 
									title="No Upcoming Events" 
									description="Events with completed auctions will appear here once they're scheduled."
									icon={Calendar}
								/>
							)}
						</section>

						{/* Past Events */}
						<section>
							<div className="flex items-center justify-between mb-8">
								<div className="flex items-center space-x-3">
									<div className="w-10 h-10 rounded-xl bg-gray-500/20 flex items-center justify-center">
										<Trophy className="w-5 h-5 text-gray-400" />
									</div>
									<div>
										<h2 className="text-2xl font-bold text-white">Past Events</h2>
										<p className="text-white/60">Completed events and meetings</p>
									</div>
								</div>
								<div className="text-sm text-white/40">
									{dashboardData.host.pastEvents.length} completed
								</div>
							</div>

							{loading.dashboard ? (
								<LoadingSpinner />
							) : dashboardData.host.pastEvents.length > 0 ? (
								<div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 dashboard-grid">
									{dashboardData.host.pastEvents.map((event, index) => (
										<div key={event.id} className="animate-fade-in" style={{ animationDelay: `${index * 100}ms` }}>
											<EventCard event={event} type="past" />
										</div>
									))}
								</div>
							) : (
								<EmptyState 
									title="No Past Events" 
									description="Completed events and meetings will appear here."
									icon={Trophy}
								/>
							)}
						</section>
						</div>
					)}

					{/* Attendee Dashboard */}
					{activeTab === "attendee" && (
						<div className="space-y-12">

						{/* My Bids */}
						<section>
							<div className="flex items-center justify-between mb-8">
								<div className="flex items-center space-x-3">
									<div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center">
										<TrendingUp className="w-5 h-5 text-blue-400" />
									</div>
									<div>
										<h2 className="text-2xl font-bold text-white">My Bids</h2>
										<p className="text-white/60">Track your active bids and their status</p>
									</div>
								</div>
								<div className="text-sm text-white/40">
									{dashboardData.user.myBids.length} bids
								</div>
							</div>

							{loading.dashboard ? (
								<LoadingSpinner />
							) : dashboardData.user.myBids.length > 0 ? (
								<div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 dashboard-grid">
									{dashboardData.user.myBids.map((bid, index) => {
										const auction = dashboardData.user.myBidAuctions.find(a => a.id === bid.auctionId);
										return (
											<div key={bid.auctionId} className="animate-fade-in" style={{ animationDelay: `${index * 100}ms` }}>
												<BidCard bid={bid} auction={auction} />
											</div>
										);
									})}
								</div>
							) : (
								<EmptyState 
									title="No Active Bids" 
									description="Start bidding on events to see your bids here."
									icon={TrendingUp}
								/>
							)}
						</section>

						{/* Won Auctions */}
						<section>
							<div className="flex items-center justify-between mb-8">
								<div className="flex items-center space-x-3">
									<div className="w-10 h-10 rounded-xl bg-green-500/20 flex items-center justify-center">
										<Trophy className="w-5 h-5 text-green-400" />
									</div>
									<div>
										<h2 className="text-2xl font-bold text-white">Won Auctions</h2>
										<p className="text-white/60">Events you&apos;ve successfully won</p>
									</div>
								</div>
								<div className="text-sm text-white/40">
									{dashboardData.user.pastEventAuctions.length} won
								</div>
							</div>

							{loading.dashboard ? (
								<LoadingSpinner />
							) : dashboardData.user.pastEventAuctions.length > 0 ? (
								<div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 dashboard-grid">
									{dashboardData.user.pastEventAuctions.map((event, index) => (
										<div key={event.id} className="animate-fade-in" style={{ animationDelay: `${index * 100}ms` }}>
											<EventCard
												event={event}
												type="past"
												isWinner={true}
												onBurnNFT={() => handleNFTBurnForMeeting(event)}
												onJoinMeeting={() => handleJoinMeetingAfterBurn(event)}
											/>
										</div>
									))}
								</div>
							) : (
								<EmptyState 
									title="No Won Auctions" 
									description="Win an auction to receive an NFT for meeting access."
									icon={Trophy}
								/>
							)}
						</section>

						{/* NFT Burning for Meeting Access */}
						{burnableNFTs.length > 0 && (
							<section>
								<div className="flex items-center justify-between mb-8">
									<div className="flex items-center space-x-3">
										<div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center">
											<Flame className="w-5 h-5 text-purple-400" />
										</div>
										<div>
											<h2 className="text-2xl font-bold text-white">NFT Meeting Access</h2>
											<p className="text-white/60">Burn your NFTs to access meetings</p>
										</div>
									</div>
									<div className="text-sm text-white/40">
										{burnableNFTs.length} available
									</div>
								</div>

								{loadingNFTs ? (
									<LoadingSpinner />
								) : (
									<div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 dashboard-grid">
										{burnableNFTs.map((nft, index) => (
											<div key={nft.tokenId} className="animate-fade-in" style={{ animationDelay: `${index * 100}ms` }}>
												<div className="glass-card rounded-2xl p-6 hover:scale-105 transition-all duration-200">
													<div className="flex items-center justify-between mb-4">
														<div className="flex items-center space-x-3">
															<div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center">
																<Flame className="w-5 h-5 text-purple-400" />
															</div>
															<div>
																<h3 className="font-semibold text-white">NFT #{nft.tokenId}</h3>
																<p className="text-sm text-white/60">Auction #{nft.auctionId}</p>
															</div>
														</div>
														<span className={`px-3 py-1 rounded-full text-xs font-medium ${
															nft.meetingReady 
																? 'bg-green-500/20 text-green-400' 
																: 'bg-yellow-500/20 text-yellow-400'
														}`}>
															{nft.meetingReady ? '✅ Ready' : '⏳ Pending'}
														</span>
													</div>

													<div className="space-y-3">
														<div className="flex justify-between text-sm">
															<span className="text-white/60">Contract:</span>
															<span className="text-white font-mono text-xs">
																{nft.contract.slice(0, 6)}...{nft.contract.slice(-4)}
															</span>
														</div>
													</div>

													<div className="mt-6">
														<Button
															onClick={() => handleBurnNFTForMeeting(nft)}
															disabled={!nft.meetingReady}
															className="w-full bg-red-600 hover:bg-red-700 text-white disabled:bg-gray-600 disabled:cursor-not-allowed"
														>
															<Flame className="w-4 h-4 mr-2" />
															{nft.meetingReady ? 'Burn NFT for Meeting' : 'Meeting Not Ready'}
														</Button>
													</div>
												</div>
											</div>
										))}
									</div>
								)}
							</section>
						)}

						{/* Meeting Access Guide */}
						<section>
							<div className="glass-card rounded-2xl p-8">
								<div className="flex items-center space-x-3 mb-6">
									<div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center">
										<Users className="w-5 h-5 text-blue-400" />
									</div>
									<div>
										<h3 className="text-xl font-bold text-white">How to Access Meetings</h3>
										<p className="text-white/60">Follow these steps to join your won meetings</p>
									</div>
								</div>

								<div className="grid md:grid-cols-3 gap-6">
									<div className="flex items-start space-x-4">
										<div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0">
											<span className="text-sm font-bold text-blue-400">1</span>
										</div>
										<div>
											<h4 className="font-semibold text-white mb-2">Win an Auction</h4>
											<p className="text-sm text-white/60">Bid and win an auction to receive an NFT</p>
										</div>
									</div>
									<div className="flex items-start space-x-4">
										<div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0">
											<span className="text-sm font-bold text-blue-400">2</span>
										</div>
										<div>
											<h4 className="font-semibold text-white mb-2">Go to NFTs Page</h4>
											<p className="text-sm text-white/60">Visit the NFTs page to see your won auctions</p>
										</div>
									</div>
									<div className="flex items-start space-x-4">
										<div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0">
											<span className="text-sm font-bold text-blue-400">3</span>
										</div>
										<div>
											<h4 className="font-semibold text-white mb-2">Burn NFT for Access</h4>
											<p className="text-sm text-white/60">Burn your NFT to get meeting access link</p>
										</div>
									</div>
								</div>

								<div className="mt-8 pt-6 border-t border-white/10">
								<div className="flex space-x-4">
									<Button
										onClick={() => window.location.href = "/nfts"}
										className="bg-white text-black hover:bg-white/90 px-6 py-3 rounded-xl font-medium transition-all duration-200 hover:scale-105"
									>
										Go to NFTs Page
									</Button>
									<Button
										onClick={() => window.location.href = "/test-integration"}
										className="bg-blue-600 text-white hover:bg-blue-700 px-6 py-3 rounded-xl font-medium transition-all duration-200 hover:scale-105"
									>
										Test Integration
									</Button>
								</div>
								</div>
							</div>
						</section>
						</div>
					)}
				</div>
			</div>
		</div>

		{/* Cancel Auction Modal */}
		<CancelAuctionModal
			isOpen={cancelModalOpen}
			onClose={() => {
				setCancelModalOpen(false);
				setCancelAuctionId(null);
				setAuctionModalData(null);
			}}
			onConfirm={handleConfirmCancel}
			auctionData={auctionModalData}
			isLoading={cancelLoading}
		/>

		{/* NFT Burn Modal */}
		<NFTBurnModal
			isOpen={nftBurnModalOpen}
			onClose={() => {
				setNftBurnModalOpen(false);
				setSelectedNFT(null);
			}}
			nft={selectedNFT}
			userWallet={userAddress || ''}
			onSuccess={handleMeetingAccessSuccess}
		/>
		</>
	);
}