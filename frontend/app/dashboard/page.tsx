"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Copy, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import DivTable from "@/components/shared/div-table";
import EventPostingModal from "@/components/shared/event-posting-modal";
import TitleHeading from "@/components/shared/TextHeading";
import { UpgradedAuctionFeatures } from "@/components/auction/UpgradedAuctionFeatures";
import { useMeetingApi } from "@/lib/api-service";
import { useAuth } from "@/hooks/use-auth";
import { MeetingAuctionService } from "@/lib/contract";
import { useAccount } from "@getpara/react-sdk";

// Remove dummy data - will be replaced with real contract data

export default function Dashboard() {
	const [isModalOpen, setIsModalOpen] = useState(false);
	const [myMeetings, setMyMeetings] = useState<any[]>([]);
	const [meetingsLoading, setMeetingsLoading] = useState(false);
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

	// Format auction data for table display
	const formatAuctionForTable = (auction: any) => {
		const eventDate = auction.eventDate ? new Date(Number(auction.eventDate) * 1000) : new Date();
		const eventStartTime = auction.eventStartTime ? new Date(Number(auction.eventStartTime) * 1000) : new Date();
		
		return [
			auction.eventName || 'Untitled Event',
			eventDate.toLocaleDateString(),
			eventStartTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
			auction.highestBidder ? `${auction.highestBidder.slice(0, 6)}...${auction.highestBidder.slice(-4)}` : 'No bids',
			`$${Number(auction.highestBid) / 1e18}`
		];
	};

	const handleCancelAuction = async (auctionId: bigint) => {
		if (!contractService) return;
		
		try {
			// Show confirmation dialog
			const confirmed = window.confirm('Are you sure you want to cancel this auction? This action cannot be undone.');
			if (!confirmed) return;
			
			// Cancel the auction
			await contractService.cancelAuction(auctionId);
			
			// Reset data loaded state and refresh dashboard data
			setDataLoaded(false);
			await loadDashboardData();
			
			console.log('Auction cancelled successfully');
		} catch (error) {
			console.error('Failed to cancel auction:', error);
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
				// Transform API data to table format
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

	return (
		<main className="container mx-auto p-4 md:p-6">
			<Tabs defaultValue="host" className="mb-6">
				<TabsList className="bg-transparent p-0 h-auto rounded-md-med border-2 border-primary">
					<TabsTrigger
						value="host"
						className="text-lblm text-primary px-6 py-2 rounded-r-none rounded-l-md-med border-2 border-primary data-[state=active]:bg-primary data-[state=active]:text-black">
						Host
					</TabsTrigger>
					<TabsTrigger
						value="attendee"
						className="text-lblm text-primary px-6 py-2 border-2 border-primary data-[state=active]:bg-primary data-[state=active]:text-black">
						Attendee
					</TabsTrigger>
					<TabsTrigger
						value="features"
						className="text-lblm text-primary px-6 py-2 rounded-l-none rounded-r-md-med border-2 border-primary data-[state=active]:bg-primary data-[state=active]:text-black">
						New Features
					</TabsTrigger>
				</TabsList>
				<TabsContent value="host" className="mt-6">
					<div className="flex flex-col space-y-8">
						<div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
							<TitleHeading title="Host Dashboard" className="sm:text-h1" />
							<div className="flex flex-col sm:flex-row gap-2">
								<Button
									variant="outline"
									size="sm"
									className="rounded-md-med text-lblm border-action-primary bg-transparent text-action-primary px-4">
									Copy invite code
									<Copy className="h-4 w-4 mr-2" />
								</Button>
								<Button
									onClick={() => window.location.href = "/create-event"}
									size="sm"
									className="rounded-md-med px-4">
									<Plus className="h-4 w-4 mr-2" />
									Create a new event
								</Button>
							</div>
						</div>

						{/* My Upcoming Events */}
						<section>
							<div className="flex items-center justify-between mb-4">
								<TitleHeading title="My Upcoming Events" className="sm:text-h2" />
								<Button
									variant="outline"
									size="sm"
									onClick={refreshDashboardData}
									disabled={dashboardLoading}
									className="text-xs"
								>
									{dashboardLoading ? 'Loading...' : 'Refresh'}
								</Button>
							</div>
							<div className="overflow-x-auto">
								{meetingsLoading ? (
									<div className="p-8 text-center">
										<div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto mb-2"></div>
										<p className="text-sm text-gray-500">Loading your meetings...</p>
									</div>
								) : hostDashboardData.upcomingEvents.length > 0 ? (
									<DivTable
										columns={["Event Name", "Date", "Time", "Buyer", "Price (in USD)"]}
										rows={hostDashboardData.upcomingEvents.map(auction => formatAuctionForTable(auction))}
										onRowClick={(row) => {
											// Find the auction by matching the event name from the row data
											const eventName = row[0];
											const auction = hostDashboardData.upcomingEvents.find(a => a.eventName === eventName);
											if (auction) {
												window.location.href = `/event/${auction.id}`;
											}
										}}
									/>
								) : (
									<div className="p-8 text-center">
										{/* <p className="text-gray-500">No upcoming meetings found</p>
										<p className="text-sm text-gray-400 mt-1">Create an auction to start hosting meetings</p> */}
									</div>
								)}
							</div>
						</section>

						{/* Events In Auction */}
						<section>
						{dashboardLoading ? ( <TitleHeading title="Events In Auction" className="sm:text-h2 mb-4" />) : ""}
							{dashboardLoading ? (
								<div className="p-8 text-center">
									<div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto mb-2"></div>
									<p className="text-sm text-gray-500">Loading auction data...</p>
								</div>
							) : hostDashboardData.eventsInAuction.length > 0 ? (
								<DivTable
									columns={["Event Name", "URL", "Date", "Time", "Buyer", "Price (in USD)"]}
									rows={hostDashboardData.eventsInAuction.map(auction => [
										auction.eventName || 'Untitled Event',
										`event/${auction.id}`,
										auction.eventDate ? new Date(Number(auction.eventDate) * 1000).toLocaleDateString() : 'TBD',
										auction.eventStartTime ? new Date(Number(auction.eventStartTime) * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'TBD',
										auction.highestBidder ? `${auction.highestBidder.slice(0, 6)}...${auction.highestBidder.slice(-4)}` : 'No bids',
										`$${Number(auction.highestBid) / 1e18}`
									])}
									showActions={true}
									actionButtons={[
										{
											label: "Cancel event",
											onClick: (row) => {
												// Find the auction by matching the event name from the row data
												const eventName = row[0];
												const auction = hostDashboardData.eventsInAuction.find(a => a.eventName === eventName);
												if (auction && contractService) {
													handleCancelAuction(auction.id);
												}
											},
											className: "text-red-500 hover:text-red-400 bg-transparent"
										}
									]}
									hoverColor="hover:bg-surface-level1"
								/>
							) : (
								<div className="p-8 text-center">
									{/* <p className="text-gray-500">No events in auction</p>
									<p className="text-sm text-gray-400 mt-1">Create an auction to start hosting events</p> */}
								</div>
							)}
						</section>

						{/* Past Events */}
						<section>
							 {dashboardLoading ? ( <TitleHeading title="Past Events" className="sm:text-h2 mb-4" /> ) :""}
							<div className="overflow-x-auto">
								{dashboardLoading ? (
									<div className="p-8 text-center">
										<div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto mb-2"></div>
										<p className="text-sm text-gray-500">Loading past events...</p>
									</div>
								) : hostDashboardData.pastEvents.length > 0 ? (
									<DivTable
										columns={["Event Name", "Date", "Time", "Current Bid (in USD)", "Status"]}
										rows={hostDashboardData.pastEvents.map(auction => [
											auction.eventName || 'Untitled Event',
											auction.eventDate ? new Date(Number(auction.eventDate) * 1000).toLocaleDateString() : 'TBD',
											auction.eventStartTime ? new Date(Number(auction.eventStartTime) * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'TBD',
											`$${Number(auction.highestBid) / 1e18}`,
											{ content: <span className="text-green-500">Completed</span> }
										])}
										onRowClick={(row) => {
											// Find the auction by matching the event name from the row data
											const eventName = row[0];
											const auction = hostDashboardData.pastEvents.find(a => a.eventName === eventName);
											if (auction) {
												window.location.href = `/event/${auction.id}`;
											}
										}}
									/>
								) : (
									<div className="p-8 text-center">
										<p className="text-gray-500">No events</p>
										{/* <p className="text-sm text-gray-400 mt-1">Completed auctions will appear here</p> */}
									</div>
								)}
							</div>
						</section>
					</div>
				</TabsContent>
				<TabsContent value="attendee" className="mt-6">
					<div className="flex flex-col space-y-8">
						<div className="flex items-center justify-between">
							<h1 className="text-h1 font-[700] text-medium-emphasis opacity-60">
								Attendee Dashboard
							</h1>
							<Button
								variant="outline"
								size="sm"
								onClick={loadMyNFTs}
								disabled={nftsLoading}
								className="text-xs"
							>
								{nftsLoading ? 'Loading...' : 'Refresh'}
							</Button>
						</div>

						{/* My Bids */}
						<section>
							<h2 className="text-h2 font-[700] text-medium-emphasis opacity-60 mb-4">
								My Bids ({userDashboardData.myBids.length})
							</h2>
							<div className="overflow-x-auto">
								{dashboardLoading ? (
									<div className="p-8 text-center">
										<div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto mb-2"></div>
										<p className="text-sm text-gray-500">Loading your bids...</p>
									</div>
								) : userDashboardData.myBids.length > 0 ? (
									<DivTable
										columns={["Auction ID", "My Bid Amount", "Total Bids", "Status", "Actions"]}
										rows={userDashboardData.myBids.map((bid, index) => [
											bid.auctionId.toString(),
											`$${Number(bid.highestBidAmount) / 1e18}`,
											bid.totalBidsPlaced.toString(),
											bid.isWinning ? 'Winning' : 'Outbid',
											'View Details'
										])}
										onRowClick={(row) => {
											// Find the bid by matching the auction ID from the row data
											const auctionId = row[0];
											const bid = userDashboardData.myBids.find(b => b.auctionId.toString() === auctionId);
											if (bid) {
												window.location.href = `/event/${bid.auctionId}`;
											}
										}}
									/>
								) : (
									<div className="p-8 text-center">
										<p className="text-gray-500">No bids placed</p>
										<p className="text-sm text-gray-400 mt-1">Start bidding on events to see them here</p>
									</div>
								)}
							</div>
						</section>

						{/* My Won Auctions (NFTs) */}
						<section>
							<h2 className="text-h2 font-[700] text-medium-emphasis opacity-60 mb-4">
								My Won Auctions ({userDashboardData.pastEventAuctions.length})
							</h2>
							<div className="overflow-x-auto">
								{dashboardLoading ? (
									<div className="p-8 text-center">
										<div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto mb-2"></div>
										<p className="text-sm text-gray-500">Loading your won auctions...</p>
									</div>
								) : userDashboardData.pastEventAuctions.length > 0 ? (
									<DivTable
										columns={["Event Name", "Date", "Time", "Winning Bid", "Status"]}
										rows={userDashboardData.pastEventAuctions.map(auction => [
											auction.eventName || 'Untitled Event',
											auction.eventDate ? new Date(Number(auction.eventDate) * 1000).toLocaleDateString() : 'TBD',
											auction.eventStartTime ? new Date(Number(auction.eventStartTime) * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'TBD',
											`$${Number(auction.highestBid) / 1e18}`,
											{ content: <span className="text-green-500">Won</span> }
										])}
										onRowClick={(row) => {
											// Find the auction by matching the event name from the row data
											const eventName = row[0];
											const auction = userDashboardData.pastEventAuctions.find(a => a.eventName === eventName);
											if (auction) {
												window.location.href = `/event/${auction.id}`;
											}
										}}
									/>
								) : (
									<div className="p-8 text-center">
										<p className="text-gray-500">No won auctions found</p>
										<p className="text-sm text-gray-400 mt-1">Win an auction to receive an NFT for meeting access</p>
									</div>
								)}
							</div>
						</section>

						{/* Meeting Access Instructions */}
						<section>
							<h2 className="text-h2 font-[700] text-medium-emphasis opacity-60 mb-4">
								How to Access Meetings
							</h2>
							<div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
								<div className="space-y-3 text-sm">
									<div className="flex items-start space-x-3">
										<div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold">1</div>
										<div>
											<p className="font-medium">Win an Auction</p>
											<p className="text-gray-600">Bid and win an auction to receive an NFT</p>
										</div>
									</div>
									<div className="flex items-start space-x-3">
										<div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold">2</div>
										<div>
											<p className="font-medium">Go to NFTs Page</p>
											<p className="text-gray-600">Visit the NFTs page to see your won auctions</p>
										</div>
									</div>
									<div className="flex items-start space-x-3">
										<div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold">3</div>
										<div>
											<p className="font-medium">Burn NFT for Access</p>
											<p className="text-gray-600">Burn your NFT to get meeting access link</p>
										</div>
									</div>
								</div>
								<Button
									onClick={() => window.location.href = `/nfts`}
									className="mt-4 bg-blue-600 hover:bg-blue-700"
								>
									Go to NFTs Page
								</Button>
							</div>
						</section>
					</div>
				</TabsContent>
				
				<TabsContent value="features" className="mt-6">
					<UpgradedAuctionFeatures />
				</TabsContent>
			</Tabs>
			<EventPostingModal
				isModalOpen={isModalOpen}
				onClose={() => setIsModalOpen(false)}
			/>
		</main>
	);
}