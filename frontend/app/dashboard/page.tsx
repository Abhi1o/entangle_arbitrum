"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Copy, Plus, Calendar, Clock, Users, Trophy, TrendingUp, ArrowRight, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMeetingApi } from "@/lib/api-service";
import { useAuth } from "@/hooks/use-auth";
import { MeetingAuctionService } from "@/lib/contract";
import { useAccount } from "@getpara/react-sdk";
import CancelAuctionModal from "@/components/ui/cancel-auction-modal";
import { toast } from "sonner";
import Link from "next/link";

export default function Dashboard() {
	const [isModalOpen, setIsModalOpen] = useState(false);
	const [myMeetings, setMyMeetings] = useState<any[]>([]);
	const [meetingsLoading, setMeetingsLoading] = useState(false);
	
	// Cancel auction modal state
	const [cancelModalOpen, setCancelModalOpen] = useState(false);
	const [cancelAuctionId, setCancelAuctionId] = useState<bigint | null>(null);
	const [cancelLoading, setCancelLoading] = useState(false);
	const [auctionModalData, setAuctionModalData] = useState<any>(null);
	
	// Active tab state
	const [activeTab, setActiveTab] = useState("host");
	const [myNFTs, setMyNFTs] = useState<any[]>([]);
	const [nftsLoading, setNftsLoading] = useState(false);
	
	// Contract service state
	const [contractService, setContractService] = useState<MeetingAuctionService | null>(null);
	const [hostDashboardData, setHostDashboardData] = useState<{
		upcomingEvents: any[];
		eventsInAuction: any[];
		pastEvents: any[];
	}>({
		upcomingEvents: [],
		eventsInAuction: [],
		pastEvents: []
	});
	const [userDashboardData, setUserDashboardData] = useState<{
		myBids: any[];
		myBidAuctions: any[];
		pastEvents: any[];
		pastEventAuctions: any[];
	}>({
		myBids: [],
		myBidAuctions: [],
		pastEvents: [],
		pastEventAuctions: []
	});
	const [dashboardLoading, setDashboardLoading] = useState(false);
	const [dataLoaded, setDataLoaded] = useState(false);
	
	const { getMyMeetings, getMyAuctionNFTs } = useMeetingApi();
	const { isLoggedIn } = useAuth();
	const account = useAccount();

	// Initialize contract service
	useEffect(() => {
		const initContractService = async () => {
			try {
				const service = new MeetingAuctionService();
				await service.initializeReadOnly();
				setContractService(service);
			} catch (error) {
				console.error('Failed to initialize contract service:', error);
			}
		};
		
		initContractService();
	}, []);

	// Load user's meetings and NFTs when component mounts
	useEffect(() => {
		if (isLoggedIn) {
			loadMyMeetings();
			loadMyNFTs();
		}
	}, [isLoggedIn]);

	const loadDashboardData = useCallback(async () => {
		if (!contractService || !account?.embedded?.wallets?.[0]?.address || dataLoaded) return;
		
		try {
			setDashboardLoading(true);
			const userAddress = account.embedded.wallets[0].address as `0x${string}`;
			
			// Load host dashboard data
			const hostData = await contractService.getHostDashboardCategorized(userAddress);
			setHostDashboardData(hostData);
			
			// Load user dashboard data
			const userData = await contractService.getUserDashboardCategorized(userAddress);
			setUserDashboardData(userData);
			
			console.log('Dashboard data loaded:', { hostData, userData });
			setDataLoaded(true);
		} catch (error) {
			console.error('Failed to load dashboard data:', error);
		} finally {
			setDashboardLoading(false);
		}
	}, [contractService, account?.embedded?.wallets?.[0]?.address, dataLoaded]);

	// Load dashboard data when contract service is ready
	useEffect(() => {
		if (contractService && account?.embedded?.wallets?.[0]?.address && !dataLoaded && !dashboardLoading) {
			loadDashboardData();
		}
	}, [contractService, account?.embedded?.wallets?.[0]?.address, dataLoaded, dashboardLoading, loadDashboardData]);

	const handleCancelAuction = async (auctionId: bigint) => {
		setCancelAuctionId(auctionId);
		setCancelModalOpen(true);
		
		// Load auction data for the modal
		try {
			const auctionData = await getAuctionDataAsync(auctionId);
			setAuctionModalData(auctionData);
		} catch (error) {
			console.error('Error loading auction data:', error);
			setAuctionModalData(null);
		}
	};

	// Get auction data for the modal (async version)
	const getAuctionDataAsync = async (auctionId: bigint) => {
		// Find the auction in the eventsInAuction array
		const auction = hostDashboardData.eventsInAuction.find(event => event.id === auctionId);
		if (!auction) return undefined;

		// Calculate time left using endBlock
		let timeLeftText = "Unknown";
		
		// Check if auction has ended
		if (auction.ended) {
			timeLeftText = "Expired";
		} else {
			try {
				// Get current block number to calculate accurate time remaining
				if (contractService) {
					const currentBlock = await contractService.getCurrentBlockNumber();
					const endBlock = Number(auction.endBlock);
					const blocksRemaining = endBlock - Number(currentBlock);
					
					if (blocksRemaining > 0) {
						// Assuming ~2 seconds per block on Avalanche
						const timeLeftMs = blocksRemaining * 2000;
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
					// Fallback to using event date if no contract service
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
				// Fallback to using event date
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
		}

		// Format current bid
		const currentBid = auction.highestBid ? `${Number(auction.highestBid) / 1e18} AVAX` : `${Number(auction.reservePrice) / 1e18} AVAX`;

		return {
			id: auction.id.toString(),
			title: auction.eventName || auction.sellerName || `Auction #${auction.id}`,
			currentBid: currentBid,
			bidCount: auction.bidCount || 0,
			timeLeft: timeLeftText
		};
	};

	const handleConfirmCancel = async () => {
		if (!contractService || !cancelAuctionId) return;
		
		setCancelLoading(true);
		try {
			await contractService.cancelAuction(cancelAuctionId);
			setDataLoaded(false);
			await loadDashboardData();
			
			toast.success('Auction cancelled successfully');
			console.log('Auction cancelled successfully');
		} catch (error) {
			console.error('Failed to cancel auction:', error);
			toast.error('Failed to cancel auction');
		} finally {
			setCancelLoading(false);
			setCancelModalOpen(false);
			setCancelAuctionId(null);
		}
	};

	const refreshDashboardData = useCallback(async () => {
		setDataLoaded(false);
		await loadDashboardData();
	}, [loadDashboardData]);

	const loadMyMeetings = async () => {
		try {
			setMeetingsLoading(true);
			const result = await getMyMeetings();
			
			if (result?.success && result.meetings) {
				const meetingsData = result.meetings.map((meeting: any) => [
					meeting.title || meeting.eventName || 'Untitled Meeting',
					meeting.eventDate ? new Date(meeting.eventDate).toLocaleDateString() : 'TBD',
					meeting.eventStartTime ? new Date(meeting.eventStartTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'TBD',
					meeting.winnerName || 'Pending',
					`$${meeting.winningBid || meeting.reservePrice || '0'}`
				]);
				setMyMeetings(meetingsData);
			} else {
				setMyMeetings([]);
			}
		} catch (error) {
			console.error('Failed to load meetings:', error);
			setMyMeetings([]);
		} finally {
			setMeetingsLoading(false);
		}
	};

	const loadMyNFTs = async () => {
		try {
			setNftsLoading(true);
			const result = await getMyAuctionNFTs();
			
			if (result?.success && result.nfts) {
				setMyNFTs(result.nfts);
			} else {
				setMyNFTs([]);
			}
		} catch (error) {
			console.error('Failed to load NFTs:', error);
			setMyNFTs([]);
		} finally {
			setNftsLoading(false);
		}
	};

	// Format date for display
	const formatDate = (timestamp: bigint) => {
		return new Date(Number(timestamp) * 1000).toLocaleDateString('en-US', {
			month: 'short',
			day: 'numeric',
			year: 'numeric'
		});
	};

	// Format time for display
	const formatTime = (timestamp: bigint) => {
		return new Date(Number(timestamp) * 1000).toLocaleTimeString('en-US', {
			hour: '2-digit',
			minute: '2-digit'
		});
	};

	// Format price for display
	const formatPrice = (price: bigint) => {
		return `$${(Number(price) / 1e18).toFixed(2)}`;
	};

	// Format address for display
	const formatAddress = (address: string) => {
		return `${address.slice(0, 6)}...${address.slice(-4)}`;
	};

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
	const EventCard = ({ event, type, onAction }: { event: any; type: string; onAction?: () => void }) => {
		const isUpcoming = type === 'upcoming';
		const isInAuction = type === 'auction';
		const isPast = type === 'past';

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

				{isInAuction && onAction && (
					<div className="mt-4 pt-4 border-t border-white/10">
						<button
							onClick={(e) => {
								e.stopPropagation();
								onAction();
							}}
							className="text-red-400 hover:text-red-300 text-sm font-medium transition-colors"
						>
							Cancel Auction
						</button>
					</div>
				)}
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
			<div className="container mx-auto px-4 sm:px-6 py-8 sm:py-12 dashboard-scroll">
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
									disabled={dashboardLoading}
									className="border-[#FEDE9D] text-white hover:bg-white/10 px-6 py-3 rounded-[20px] transition-all duration-200 whitespace-nowrap"
								>
									<RefreshCw className={`w-5 h-5 mr-2 ${dashboardLoading ? 'animate-spin' : ''}`} />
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
									disabled={dashboardLoading}
									className="border-[#FEDE9D] text-white hover:bg-white/10 px-6 py-3 rounded-[20px] transition-all duration-200 whitespace-nowrap"
								>
									<RefreshCw className={`w-5 h-5 mr-2 ${dashboardLoading ? 'animate-spin' : ''}`} />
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
									{hostDashboardData.eventsInAuction.length} active
								</div>
							</div>

							{dashboardLoading ? (
								<LoadingSpinner />
							) : hostDashboardData.eventsInAuction.length > 0 ? (
								<div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 dashboard-grid">
									{hostDashboardData.eventsInAuction.map((event, index) => (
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
									{hostDashboardData.upcomingEvents.length} upcoming
								</div>
							</div>

							{dashboardLoading ? (
								<LoadingSpinner />
							) : hostDashboardData.upcomingEvents.length > 0 ? (
								<div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 dashboard-grid">
									{hostDashboardData.upcomingEvents.map((event, index) => (
										<div key={event.id} className="animate-fade-in" style={{ animationDelay: `${index * 100}ms` }}>
											<EventCard event={event} type="upcoming" />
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
									{hostDashboardData.pastEvents.length} completed
								</div>
							</div>

							{dashboardLoading ? (
								<LoadingSpinner />
							) : hostDashboardData.pastEvents.length > 0 ? (
								<div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 dashboard-grid">
									{hostDashboardData.pastEvents.map((event, index) => (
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
									{userDashboardData.myBids.length} bids
								</div>
							</div>

							{dashboardLoading ? (
								<LoadingSpinner />
							) : userDashboardData.myBids.length > 0 ? (
								<div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 dashboard-grid">
									{userDashboardData.myBids.map((bid, index) => {
										const auction = userDashboardData.myBidAuctions.find(a => a.id === bid.auctionId);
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
										<p className="text-white/60">Events you've successfully won</p>
									</div>
								</div>
								<div className="text-sm text-white/40">
									{userDashboardData.pastEventAuctions.length} won
								</div>
							</div>

							{dashboardLoading ? (
								<LoadingSpinner />
							) : userDashboardData.pastEventAuctions.length > 0 ? (
								<div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 dashboard-grid">
									{userDashboardData.pastEventAuctions.map((event, index) => (
										<div key={event.id} className="animate-fade-in" style={{ animationDelay: `${index * 100}ms` }}>
											<EventCard event={event} type="past" />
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
								<Button
										onClick={() => window.location.href = "/nfts"}
										className="bg-white text-black hover:bg-white/90 px-6 py-3 rounded-xl font-medium transition-all duration-200 hover:scale-105"
								>
									Go to NFTs Page
								</Button>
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
		</>
	);
}