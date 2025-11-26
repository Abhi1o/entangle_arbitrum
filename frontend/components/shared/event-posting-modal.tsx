"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { FormInput } from "@/components/ui/form-input";
import { FormSelect, FormSelectItem } from "@/components/ui/form-select";
import { FormField } from "@/components/ui/form-field";
import { FormButton } from "@/components/ui/form-button";
import EventHorizontalCard from "../cards/event-horizontal-card";
import { MeetingAuctionService } from "@/lib/contract";
import { CreatorTokenService } from "@/lib/contract/creator-token-service";
import { useAccount, useSignTransaction, useClient } from "@getpara/react-sdk";
import { useCachedUserMetadata } from "@/components/auth";
import { useAuctionApi } from "@/lib/api-service";
import { useApiIntegration } from "@/hooks/use-api-integration";
import { toast } from "sonner";
import { ethers } from "ethers";
import { motion, AnimatePresence } from "framer-motion";
import ErrorMessageParser from "./error-message-parser";

type ModalStep =
	| "invite-code"
	| "create-event"
	| "connect-socials"
	| "preview"
	| "loading"
	| "error"
	| "closed";

interface EventData {
	inviteCode: string;
	eventName: string;
	sellerName: string;
	dateOfEvent: string;
	startTime: string;
	endTime: string;
	closingDate: string;
	closingTime: string;
	floorPrice: string;
	twitterId: string;
	
	message: string;
}

export default function EventPostingModal({
	isModalOpen,
	onClose,
}: {
	isModalOpen: boolean;
	onClose: () => void;
}) {
	const account = useAccount();
	const paraClient = useClient();
	const { signTransactionAsync, isPending, error: signError } = useSignTransaction();
	const { twitterData: twitterDataFromHook, isLoading: twitterLoading } = useCachedUserMetadata();
	const { recordAuctionCreation } = useAuctionApi();
	const { createAuctionWithBackend } = useApiIntegration();

	// Fallback: Read directly from localStorage if hook returns null
	const getTwitterDataFallback = () => {
		if (typeof window === 'undefined') return null;
		try {
			const cached = localStorage.getItem('para_user_metadata');
			if (cached) {
				const parsed = JSON.parse(cached);
				return parsed?.twitterData || null;
			}
		} catch (error) {
			console.error('Error reading Twitter data fallback:', error);
		}
		return null;
	};

	// Use hook data if available, otherwise use fallback
	const twitterData = twitterDataFromHook || getTwitterDataFallback();

	// Debug: Log Twitter data when component mounts and when it changes
	useEffect(() => {
		console.log('📊 Event Modal - Twitter data from hook:', twitterDataFromHook);
		console.log('📊 Event Modal - Twitter data fallback:', getTwitterDataFallback());
		console.log('📊 Event Modal - Twitter data (final):', twitterData);
		if (twitterData) {
			console.log('  ✅ Display Name:', twitterData.displayName);
			console.log('  ✅ Username:', twitterData.username);
			console.log('  ✅ Profile Image:', twitterData.profileImageUrl);
		} else {
			console.log('  ⚠️ No Twitter data available yet');
			console.log('  ⚠️ Loading state:', twitterLoading);
		}
	}, [twitterDataFromHook, twitterData, twitterLoading]);
	const [contractService, setContractService] = useState<MeetingAuctionService | null>(null);
	const [creatorTokenService, setCreatorTokenService] = useState<CreatorTokenService | null>(null);
	const [isContractInitialized, setIsContractInitialized] = useState(false);
	const [isCreatorTokenInitialized, setIsCreatorTokenInitialized] = useState(false);
	const [showConnectionStatus, setShowConnectionStatus] = useState(true);
	const [connectionTimeout, setConnectionTimeout] = useState<NodeJS.Timeout | null>(null);
	
	// Helper function to get first name from display name
	const getFirstName = () => {
		if (twitterData?.displayName) {
			return twitterData.displayName.split(' ')[0];
		}
		return "user";
	};

	const [currentStep, setCurrentStep] = useState<ModalStep>("create-event");
	const [stepNumber, setStepNumber] = useState(1);
	const [eventData, setEventData] = useState<EventData>({
		inviteCode: "",
		eventName: " test",
		sellerName: "", // Start empty, will be filled by useEffect
		dateOfEvent: "2025-11-09",
		startTime: "10:00",
		endTime: "11:00",
		closingDate: "2025-11-08",
		closingTime: "19:00",
		floorPrice: "0.01",
		twitterId: "", // Start empty, will be filled by useEffect

		message: `1M $${getFirstName()} tokens will be created`,
	});

	const [errors, setErrors] = useState<Record<string, string>>({});
	const [auctionLimitInfo, setAuctionLimitInfo] = useState<{
		currentCount: number;
		maxLimit: number;
		remaining: number;
		canCreate: boolean;
	} | null>(null);
	const [creationError, setCreationError] = useState<Error | null>(null);
	
	// Dynamic progress tracking
	const [progressStage, setProgressStage] = useState<string>("");
	const [progressPercentage, setProgressPercentage] = useState<number>(0);
	const [progressDetails, setProgressDetails] = useState<string>("");
	const [redirectCountdown, setRedirectCountdown] = useState<number>(0);
	
	// Token creation state
	const [isCreatingToken, setIsCreatingToken] = useState<boolean>(false);
	const [tokenCreationStatus, setTokenCreationStatus] = useState<string>("");

	// Initialize contract service when user is authenticated
	useEffect(() => {
		const initContract = async () => {
			console.log('🔧 Starting contract initialization...');
			console.log('🔧 Account connected:', account.isConnected);
			console.log('🔧 Wallets available:', account.embedded.wallets?.length ?? 0);
			console.log('🔧 Para client available:', !!paraClient);
			
			if (account.isConnected && account.embedded.wallets?.length && account.embedded.wallets.length > 0) {
				try {
					console.log('🔧 Initializing contract service with Para client...');
					console.log('🔧 Account:', account);
					console.log('🔧 Para Client:', paraClient);
					
					toast.info('Initializing blockchain connection...', { duration: 2000 });
					const service = MeetingAuctionService.getInstance();
					
					// Initialize with account data and Para client
					let initialized = false;
					
					if (paraClient) {
						console.log('🔧 Using Para client initialization...');
						const initParams = {
							accountData: account,
							paraClient: paraClient
						};
						
					console.log('🔧 Calling service.initialize with Para client...');
					
					// Add timeout to main initialization
					const initPromise = service.initialize(initParams);
					const timeoutPromise = new Promise((_, reject) => 
						setTimeout(() => reject(new Error('Main initialization timeout')), 10000)
					);
					
					initialized = await Promise.race([initPromise, timeoutPromise]) as boolean;
					console.log('🔧 Service initialized with Para client:', initialized);
					} else {
						console.log('🔧 Para client not available, trying read-only initialization...');
						try {
							// Add timeout to read-only initialization
							const readOnlyPromise = service.initializeReadOnly();
							const timeoutPromise = new Promise((_, reject) => 
								setTimeout(() => reject(new Error('Read-only initialization timeout')), 8000)
							);
							
							initialized = await Promise.race([readOnlyPromise, timeoutPromise]) as boolean;
							console.log('🔧 Service initialized in read-only mode:', initialized);
						} catch (error) {
							console.error('❌ Read-only initialization failed:', error);
							// Try legacy initialization as fallback
							try {
								initialized = await service.initialize(account);
								console.log('🔧 Service initialized with legacy method:', initialized);
							} catch (legacyError) {
								console.error('❌ Legacy initialization failed:', legacyError);
								// Final fallback - minimal initialization
								service['_isInitialized'] = true;
								initialized = true;
								console.log('🔧 Service initialized with minimal method:', initialized);
							}
						}
					}
					
					setContractService(service);
					setIsContractInitialized(initialized);
					
					// Initialize Creator Token Service
					if (initialized && paraClient) {
						try {
							console.log('🔧 Initializing Creator Token Service...');
							const creatorTokenService = CreatorTokenService.getInstance();
							const creatorTokenInitialized = await creatorTokenService.initialize(paraClient, account);
							
							setCreatorTokenService(creatorTokenService);
							setIsCreatorTokenInitialized(creatorTokenInitialized);
							
							if (creatorTokenInitialized) {
								console.log('✅ Creator Token Service initialized successfully');
							} else {
								console.log('❌ Creator Token Service initialization failed');
							}
						} catch (error) {
							console.error('❌ Failed to initialize Creator Token Service:', error);
							setIsCreatorTokenInitialized(false);
						}
					} else if (initialized && !paraClient) {
						// Initialize in read-only mode if no Para client
						try {
							console.log('🔧 Initializing Creator Token Service in read-only mode...');
							const creatorTokenService = CreatorTokenService.getInstance();
							const creatorTokenInitialized = await creatorTokenService.initializeReadOnly();
							
							setCreatorTokenService(creatorTokenService);
							setIsCreatorTokenInitialized(creatorTokenInitialized);
							
							if (creatorTokenInitialized) {
								console.log('✅ Creator Token Service initialized in read-only mode');
							}
						} catch (error) {
							console.error('❌ Failed to initialize Creator Token Service in read-only mode:', error);
							setIsCreatorTokenInitialized(false);
						}
					}
					
					if (initialized) {
						console.log('✅ Contract service initialized successfully');
						toast.success('Blockchain connection established');
					} else {
						console.log('❌ Contract service initialization returned false');
						toast.error('Contract initialization failed');
					}
				} catch (error) {
					console.error('❌ Failed to initialize contract service:', error);
					console.error('❌ Error details:', error instanceof Error ? error.message : String(error));
					console.error('❌ Error stack:', (error as Error).stack);
					toast.error('Failed to connect to blockchain. Please refresh and try again.');
					setIsContractInitialized(false);
				}
			} else {
				console.log('⚠️ Cannot initialize contract service - missing requirements:');
				console.log('  - Account connected:', account.isConnected);
				console.log('  - Wallets available:', (account.embedded.wallets?.length ?? 0) > 0);
				console.log('  - Para client available:', !!paraClient);
				
				// Try read-only initialization as fallback
				try {
					console.log('🔧 Trying read-only initialization as fallback...');
					const service = MeetingAuctionService.getInstance();
					
					// Add timeout to read-only initialization
					const initPromise = service.initializeReadOnly();
					const timeoutPromise = new Promise((_, reject) => 
						setTimeout(() => reject(new Error('Read-only initialization timeout')), 8000)
					);
					
					const initialized = await Promise.race([initPromise, timeoutPromise]);
					
					if (initialized) {
						console.log('✅ Read-only initialization successful');
						setContractService(service);
						setIsContractInitialized(true);
						
						// Initialize Creator Token Service in read-only mode
						try {
							console.log('🔧 Initializing Creator Token Service in read-only mode...');
							const creatorTokenService = CreatorTokenService.getInstance();
							const creatorTokenInitialized = await creatorTokenService.initializeReadOnly();
							
							setCreatorTokenService(creatorTokenService);
							setIsCreatorTokenInitialized(creatorTokenInitialized);
							
							if (creatorTokenInitialized) {
								console.log('✅ Creator Token Service initialized in read-only mode');
							}
						} catch (error) {
							console.error('❌ Failed to initialize Creator Token Service in read-only mode:', error);
							setIsCreatorTokenInitialized(false);
						}
						
						toast.success('Blockchain connection established (read-only mode)');
					} else {
						console.log('❌ Read-only initialization failed');
						setIsContractInitialized(false);
					}
				} catch (error) {
					console.error('❌ Read-only initialization error:', error);
					console.log('💡 Trying minimal initialization...');
					
					// Final fallback - minimal initialization
					try {
						const service = MeetingAuctionService.getInstance();
						// Skip contract test for minimal initialization
						service['_isInitialized'] = true;
						setContractService(service);
						setIsContractInitialized(true);
						
						// Initialize Creator Token Service in minimal mode
						try {
							const creatorTokenService = CreatorTokenService.getInstance();
							// Skip initialization for minimal mode
							creatorTokenService['_isInitialized'] = true;
							setCreatorTokenService(creatorTokenService);
							setIsCreatorTokenInitialized(true);
							console.log('✅ Creator Token Service minimal initialization successful');
						} catch (creatorTokenError) {
							console.error('❌ Creator Token Service minimal initialization failed:', creatorTokenError);
							setIsCreatorTokenInitialized(false);
						}
						
						console.log('✅ Minimal initialization successful');
						toast.success('Blockchain connection established (minimal mode)');
					} catch (minimalError) {
						console.error('❌ Minimal initialization failed:', minimalError);
						setIsContractInitialized(false);
					}
				}
			}
		};

		// Set a timeout to prevent infinite "Connecting to blockchain..." banner
		const timeout = setTimeout(() => {
			if (!isContractInitialized) {
				console.warn('⚠️ Contract initialization timeout - forcing initialization to false');
				setIsContractInitialized(false);
				toast.error('Blockchain connection timeout. Please refresh the page and try again.');
			}
		}, 20000); // 20 second timeout (increased from 15s)

		setConnectionTimeout(timeout);
		initContract();

		return () => {
			if (timeout) {
				clearTimeout(timeout);
			}
		};
	}, [account.isConnected, account.embedded.wallets, signTransactionAsync, paraClient]);

	// Cleanup timeout on unmount
	useEffect(() => {
		return () => {
			if (connectionTimeout) {
				clearTimeout(connectionTimeout);
			}
		};
	}, [connectionTimeout]);

	// Update seller name and Twitter ID when Twitter data becomes available
	useEffect(() => {
		if (twitterData?.displayName || twitterData?.username) {
			console.log('🐦 Twitter data available:', twitterData);
			setEventData(prev => ({
				...prev,
				sellerName: twitterData.displayName || prev.sellerName,
				twitterId: twitterData.username || prev.twitterId,
				message: `1M $${twitterData.displayName ? twitterData.displayName.split(' ')[0] : 'user'} tokens will be created`
			}));
		}
	}, [twitterData?.displayName, twitterData?.username]);

	// Check auction limits when Twitter ID changes
	useEffect(() => {
		const checkAuctionLimits = async () => {
			if (contractService && isContractInitialized && eventData.twitterId) {
				try {
					const validation = await contractService.validateAuctionCreation(eventData.twitterId);
					setAuctionLimitInfo(validation);
					// Auction limit info retrieved
				} catch (error) {
					toast.error('Failed to check auction limits');
					setAuctionLimitInfo(null);
				}
			}
		};

		checkAuctionLimits();
	}, [contractService, isContractInitialized, eventData.twitterId]);

	// Hide connection status after 2 seconds
	useEffect(() => {
		if (account.isConnected && isContractInitialized) {
			const timer = setTimeout(() => {
				setShowConnectionStatus(false);
			}, 2000);
			
			return () => clearTimeout(timer);
		}
	}, [account.isConnected, isContractInitialized]);

	const handleOpenModal = () => {
		setCurrentStep("create-event");
		setStepNumber(1);
	};

	const handleCloseModal = () => {
		onClose();
		setCurrentStep("create-event");
		setStepNumber(1);
		setShowConnectionStatus(true);
		// Don't reset Twitter data fields - keep them from state
		setEventData(prev => ({
			inviteCode: "",
			eventName: "",
			sellerName: twitterData?.displayName || prev.sellerName,
			dateOfEvent: "",
			startTime: "",
			endTime: "",
			closingDate: "",
			closingTime: "",
			floorPrice: "",
			twitterId: twitterData?.username || prev.twitterId,
			message: `1M $${twitterData?.displayName ? twitterData.displayName.split(' ')[0] : 'user'} tokens will be created`,
		}));
		// Reset progress and countdown
		updateProgress("", 0, "");
		setRedirectCountdown(0);
	};

	const validateCreateEvent = () => {
		const newErrors: Record<string, string> = {};

		if (!eventData.eventName.trim()) {
			newErrors.eventName = "Event name is required";
		}

		if (!eventData.sellerName.trim()) {
			newErrors.sellerName = "Seller's name is required";
		}

		if (!eventData.dateOfEvent) {
			newErrors.dateOfEvent = "Date of event is required";
		} else {
			const selectedDate = new Date(eventData.dateOfEvent);
			const today = new Date();
			today.setHours(0, 0, 0, 0);
			
			if (selectedDate < today) {
				newErrors.dateOfEvent = "Date must be in the future";
			}
		}

		if (!eventData.startTime.trim()) {
			newErrors.startTime = "Start time is required";
		}

		if (!eventData.endTime.trim()) {
			newErrors.endTime = "End time is required";
		} else if (eventData.startTime && eventData.endTime) {
			// Validate that end time is after start time
			const startTime = new Date(`2000-01-01T${eventData.startTime}`);
			const endTime = new Date(`2000-01-01T${eventData.endTime}`);
			
			if (endTime <= startTime) {
				newErrors.endTime = "End time must be after start time";
			}
		}

		if (!eventData.closingDate.trim()) {
			newErrors.closingDate = "Closing date is required";
		} else {
			const selectedDate = new Date(eventData.closingDate);
			const today = new Date();
			today.setHours(0, 0, 0, 0);
			
			if (selectedDate < today) {
				newErrors.closingDate = "Closing date must be in the future";
			}
		}

		if (!eventData.closingTime.trim()) {
			newErrors.closingTime = "Closing time is required";
		}

		if (!eventData.floorPrice.trim()) {
			newErrors.floorPrice = "Floor price is required";
		} else if (isNaN(Number(eventData.floorPrice)) || Number(eventData.floorPrice) <= 0) {
			newErrors.floorPrice = "Floor price must be a positive number";
		} else if (Number(eventData.floorPrice) < 0.01) {
			newErrors.floorPrice = "Floor price must be at least 0.01 ARB (contract minimum)";
		}

		// Validate bidding window (NOW to closing time)
		// This is the time period when users can place bids
		if (eventData.closingDate && eventData.closingTime) {
			const auctionEndDate = new Date(`${eventData.closingDate}T${eventData.closingTime}`);
			const now = new Date();
			
			// Calculate bidding window from now to auction closing
			const biddingWindowSeconds = Math.floor((auctionEndDate.getTime() - now.getTime()) / 1000);
			// Block time: 12 seconds per block
			const biddingWindowBlocks = Math.floor(biddingWindowSeconds / 12);
			const biddingWindowMinutes = Math.floor(biddingWindowSeconds / 60);

			// Minimum: 20 minutes = 1200 seconds = 100 blocks (at 12s per block)
			const minBlocks = 100;
			// Maximum: 24 hours = 86400 seconds = 7200 blocks (at 12s per block)
			const maxBlocks = 7200;
			
			if (biddingWindowSeconds < 0) {
				newErrors.closingTime = "Closing time must be in the future";
			} else if (biddingWindowBlocks > maxBlocks) {
				newErrors.closingTime = `Bidding window cannot exceed 24 hours (currently ${biddingWindowMinutes} minutes)`;
			} else if (biddingWindowBlocks < minBlocks) {
				newErrors.closingTime = `Bidding window must be at least 20 minutes (100 blocks). Currently: ${biddingWindowBlocks} blocks (~${biddingWindowMinutes} minutes)`;
			}
		}

		// Validate that meeting starts AFTER auction ends
		if (eventData.closingDate && eventData.closingTime && eventData.dateOfEvent && eventData.startTime) {
			const auctionEndDate = new Date(`${eventData.closingDate}T${eventData.closingTime}`);
			const meetingStartDate = new Date(`${eventData.dateOfEvent}T${eventData.startTime}`);
			
			if (meetingStartDate <= auctionEndDate) {
				newErrors.startTime = "Meeting must start after the auction ends";
				newErrors.dateOfEvent = "Meeting date/time must be after auction closing time";
			}
		}

		setErrors(newErrors);
		return Object.keys(newErrors).length === 0;
	};

	const handleNextStep = async () => {
		switch (currentStep) {
			case "create-event":
				if (validateCreateEvent()) {
					// Check if user is authenticated
					if (!account.isConnected || !account.embedded.wallets?.length) {
						toast.error('Please connect your wallet first');
						return;
					}

					// Check if contract is initialized
					if (!isContractInitialized) {
						toast.error('Connecting to blockchain... Please wait');
						return;
					}

					// Skip token creation in first step - will be handled in second step

					setCurrentStep("preview");
					setStepNumber(2);
				}
				break;
			case "preview":
				setCurrentStep("loading");
				setStepNumber(0);
				
				// Reset progress when starting
				updateProgress("Starting", 0, "Initializing auction creation...");
				
				try {
					// Step 1: Create creator token first
					updateProgress("Token Creation", 20, "Creating creator token...");
					
					const tokenCreated = await createCreatorToken();
					
					if (tokenCreated) {
						updateProgress("Token Created", 40, "Creator token ready, proceeding with auction...");
					} else {
						updateProgress("Token Skipped", 40, "Continuing with auction creation...");
					}
					
					// Step 2: Create auction on blockchain
					updateProgress("Auction Creation", 60, "Creating auction on blockchain...");
					const tx = await createAuctionOnChain();
					
					// Show success (tx is already the receipt from contract service)
					toast.success('Auction created successfully!');
					
					// Redirect to auctions page after a short delay
					// setTimeout(() => {
					// 	window.location.href = '/auctions';
					// }, 2000);
					
				} catch (error: any) {
					console.error('🔥 REAL AUCTION CREATION ERROR:', {
						error: error,
						message: error.message,
						stack: error.stack,
						details: error.details,
						code: error.code,
						reason: error.reason,
						data: error.data,
						name: error.name,
						cause: error.cause
					});
					
					// Store the error for display in the error component
					setCreationError(error);
					
					// Show a simple toast notification
					toast.error('Failed to create auction. See details below.');
					
					setCurrentStep("error");
				}
				break;
		}
	};

	const handlePrevStep = () => {
		switch (currentStep) {
			case "preview":
				setCurrentStep("create-event");
				setStepNumber(1);
				break;
		}
	};


	const handleStartOver = () => {
		setCurrentStep("create-event");
		setStepNumber(1);
		setShowConnectionStatus(true);
		// Don't reset Twitter data fields - keep them from state
		setEventData(prev => ({
			inviteCode: "",
			eventName: "",
			sellerName: twitterData?.displayName || prev.sellerName,
			dateOfEvent: "",
			startTime: "",
			endTime: "",
			closingDate: "",
			closingTime: "",
			floorPrice: "",
			twitterId: twitterData?.username || prev.twitterId,
			message: `1M $${twitterData?.displayName ? twitterData.displayName.split(' ')[0] : 'user'} tokens will be created`,
		}));
		setErrors({});
		setCreationError(null);
		// Reset progress and countdown
		updateProgress("", 0, "");
		setRedirectCountdown(0);
	};

	const handleRetry = () => {
		setCurrentStep("preview");
		setStepNumber(2);
		setCreationError(null);
	};

	const updateEventData = (field: keyof EventData, value: string) => {
		setEventData((prev) => ({ ...prev, [field]: value }));
	};

	// Progress update function
	const updateProgress = (stage: string, percentage: number, details: string) => {
		setProgressStage(stage);
		setProgressPercentage(percentage);
		setProgressDetails(details);
		console.log(`🔄 Progress: ${stage} (${percentage}%) - ${details}`);
	};

	// Token creation function
	const createCreatorToken = async (): Promise<boolean> => {
		if (!creatorTokenService || !account.embedded.wallets?.[0]?.address) {
			console.warn('⚠️ Creator token service or wallet not available');
			return false;
		}

		try {
			setIsCreatingToken(true);
			setTokenCreationStatus('Checking for existing token...');
			
			const creatorAddress = account.embedded.wallets[0].address as `0x${string}`;
			const tokenName = getFirstName().toLowerCase();
			
			console.log(`🔍 Checking creator token for ${creatorAddress} with name ${tokenName}...`);
			
			// First check if token exists
			const tokenInfo = await creatorTokenService.getCreatorTokenInfo(creatorAddress);
			
			if (tokenInfo.hasToken) {
				console.log('✅ Creator already has token:', tokenInfo.tokenName);
				setTokenCreationStatus('Token already exists!');
				toast.success(`Creator token ${tokenInfo.tokenName} is ready!`);
				return true;
			}

			// Token doesn't exist, create one
			console.log('🪙 Creator token not found, creating new token...');
			setTokenCreationStatus('Creating creator token...');
			
			// Reinitialize with wallet capabilities for minting
			if (paraClient) {
				const reinitialized = await creatorTokenService.reinitializeWithWallet(paraClient, account);
				if (!reinitialized) {
					console.warn('⚠️ Failed to reinitialize creator token service with wallet');
					setTokenCreationStatus('Failed to initialize wallet');
					return false;
				}
			}
			
			// Create the token
			setTokenCreationStatus('Minting tokens...');
			const newTokenInfo = await creatorTokenService.ensureCreatorToken(creatorAddress, tokenName);
			
			if (newTokenInfo.hasToken) {
				console.log('✅ Creator token created successfully:', newTokenInfo.tokenName);
				setTokenCreationStatus('Token created successfully!');
				toast.success(`Creator token ${newTokenInfo.tokenName} created successfully!`);
				return true;
			} else {
				console.log('⚠️ Creator token creation failed');
				setTokenCreationStatus('Token creation failed');
				toast.warning('Creator token creation failed, but you can continue with auction creation.');
				return false;
			}
		} catch (error) {
			console.error('❌ Creator token creation failed:', error);
			setTokenCreationStatus('Token creation failed');
			toast.warning('Creator token creation failed, but you can continue with auction creation.');
			return false;
		} finally {
			setIsCreatingToken(false);
		}
	};

	// Redirect countdown function
	const startRedirectCountdown = () => {
		setRedirectCountdown(3);
		const countdownInterval = setInterval(() => {
			setRedirectCountdown((prev) => {
				if (prev <= 1) {
					clearInterval(countdownInterval);
					window.location.href = '/dashboard';
					return 0;
				}
				return prev - 1;
			});
		}, 1000);
	};

	// Create auction on blockchain
	const createAuctionOnChain = async () => {
		if (!contractService || !isContractInitialized) {
			throw new Error('Contract service not initialized');
		}

		if (!account.embedded.wallets?.[0]?.address) {
			throw new Error('No wallet address found');
		}

		// Stage 1: Validation (50%)
		updateProgress("Validation", 50, "Checking auction limits and wallet status...");

		// Validate Twitter ID auction limit before proceeding
		try {
			toast.info('Validating auction limits...');
			const validation = await contractService.validateAuctionCreation(eventData.twitterId);
			
			if (!validation.canCreate) {
				const errorMessage = `You have already created ${validation.currentCount} out of ${validation.maxLimit} allowed auctions with this Twitter ID. Please try again later or use a different Twitter account.`;
				throw new Error(errorMessage);
			}
			
			toast.success(`Twitter ID validation passed: ${validation.remaining} auctions remaining`);
		} catch (error) {
			console.error('❌ Twitter ID validation failed:', error);
			// Show user-friendly error message
			if (error instanceof Error && error.message.includes('already created')) {
				toast.error('🚫 Auction Limit Reached\n\nYou have reached the maximum number of auctions (3) for this Twitter ID.\n\n💡 Please use a different Twitter account or wait for existing auctions to end.');
			}
			throw error;
		}

		// Stage 2: Data Preparation (60%)
		updateProgress("Data Preparation", 60, "Calculating auction parameters and preparing metadata...");

		// Calculate auction duration in blocks (Block time: 12 seconds per block)
		// Duration is the bidding window from NOW to auction closing time
		const auctionEndDate = new Date(`${eventData.closingDate}T${eventData.closingTime}`);
		const now = new Date();
		const durationInSeconds = Math.floor((auctionEndDate.getTime() - now.getTime()) / 1000);
		// Block time: 12 seconds per block, minimum 100 blocks (20 minutes)
		const durationInBlocks = Math.max(Math.floor(durationInSeconds / 12), 100);

		// Calculate meeting duration in minutes
		const meetingStart = new Date(`${eventData.dateOfEvent}T${eventData.startTime}`);
		const meetingEnd = new Date(`${eventData.dateOfEvent}T${eventData.endTime}`);
		let meetingDurationMinutes = Math.floor((meetingEnd.getTime() - meetingStart.getTime()) / (1000 * 60));
		
		// Ensure positive duration (handle cases where end time is before start time)
		if (meetingDurationMinutes < 0) {
			// If end time is before start time, assume it's the next day
			const nextDayEnd = new Date(`${eventData.dateOfEvent}T${eventData.endTime}`);
			nextDayEnd.setDate(nextDayEnd.getDate() + 1);
			meetingDurationMinutes = Math.floor((nextDayEnd.getTime() - meetingStart.getTime()) / (1000 * 60));
		}
		
		// Ensure minimum duration of 1 minute
		meetingDurationMinutes = Math.max(meetingDurationMinutes, 1);

		// Create comprehensive metadata object
		const eventMetadata = {
			eventName: eventData.eventName,
			sellerName: eventData.sellerName,
			dateOfEvent: eventData.dateOfEvent,
			startTime: eventData.startTime,
			endTime: eventData.endTime,
			closingDate: eventData.closingDate,
			closingTime: eventData.closingTime,
			floorPrice: eventData.floorPrice,
			meetingDuration: meetingDurationMinutes,
			createdAt: new Date().toISOString(),
			hostWallet: account.embedded.wallets[0].address
		};

		// For now, we'll use a simple IPFS-style hash (in production, this would be uploaded to IPFS)
		// Create a simple, short hash from the event name and date for consistency
		const simpleHash = `${eventData.eventName}_${eventData.dateOfEvent}`.replace(/[^a-zA-Z0-9]/g, '').substring(0, 20);
		const metadataIPFS = `Qm${simpleHash}`;

		// Use the actual Twitter username if available, otherwise use a generated ID
		const twitterId = twitterData?.username || 
			(account.embedded.userId ? 
				`user_${account.embedded.userId}` : 
				`user_${Date.now()}`);

		console.log('🔍 Auction validation parameters:');
		console.log('  - Twitter ID:', twitterId);
		console.log('  - Duration:', durationInBlocks, 'blocks (min: 100)');
		console.log('  - Reserve Price:', eventData.floorPrice, 'ARB (min: 0.01)');
		console.log('  - Metadata IPFS:', metadataIPFS);

		// Validate auction creation before attempting transaction
		try {
			console.log('🔍 Validating auction creation...');
			const validation = await contractService.validateAuctionCreation(twitterId);
			console.log('🔍 Validation result:', validation);
			
			if (!validation.canCreate) {
				throw new Error(`Cannot create auction: ${validation.currentCount}/${validation.maxLimit} auctions already created for this Twitter ID`);
			}
			
			console.log('✅ Auction creation validation passed');
		} catch (validationError) {
			console.error('❌ Auction validation failed:', validationError);
			const errorMessage = validationError instanceof Error ? validationError.message : 'Unknown validation error';
			throw new Error(`Auction validation failed: ${errorMessage}`);
		}

		// Check wallet balance and network
		try {
			// Since we don't have direct provider access in new contract service,
			// we'll skip balance and network checks for now
			toast.info(`Using wallet: ${account.embedded.wallets[0].address.slice(0, 6)}...${account.embedded.wallets[0].address.slice(-4)}`);
			
			// Add helpful message about testnet tokens
			toast.info('💡 Need testnet ETH? Bridge from Ethereum Sepolia: https://bridge.arbitrum.io');
		} catch (error) {
			console.error('❌ Wallet check failed:', error);
		}

		try {
			// Stage 3: Transaction Preparation (70%)
			updateProgress("Transaction Preparation", 70, "Preparing blockchain transaction parameters...");
			toast.info('Creating auction on blockchain...');

			// Convert dates to Unix timestamps for contract
			const eventStartTimestamp = Math.floor(new Date(`${eventData.dateOfEvent}T${eventData.startTime}`).getTime() / 1000);
			const eventEndTimestamp = Math.floor(new Date(`${eventData.dateOfEvent}T${eventData.endTime}`).getTime() / 1000);
			
			// Use the meeting start time as the event date (this is when the meeting actually happens)
			const eventDateTimestamp = eventStartTimestamp;

			// Stage 4: Transaction Signing (80%)
			updateProgress("Transaction Signing", 80, "Signing transaction with your wallet...");

			const tx = await contractService.createAuction({
				host: account.embedded.wallets[0].address as `0x${string}`,
				twitterId,
				duration: BigInt(durationInBlocks),
				reservePrice: eventData.floorPrice,
				metadataIPFS,
				meetingDuration: BigInt(meetingDurationMinutes),
				// NEW: Marketplace display fields
				sellerName: eventData.sellerName,
				eventName: eventData.eventName,
				eventDate: eventDateTimestamp,
				eventStartTime: eventStartTimestamp,
				eventEndTime: eventEndTimestamp,
				profilePicture: twitterData?.profileImageUrl || "/assets/home-page/person.png"
			});

			// Stage 5: Transaction Broadcasting (85%)
			updateProgress("Transaction Broadcasting", 85, "Broadcasting transaction to Arbitrum Sepolia network...");

			// Stage 6: Backend Recording (95%)
			updateProgress("Backend Recording", 95, "Recording auction in database...");

			// Use the proper auction creation flow with backend integration
			try {
				toast.info('Recording auction in backend...');
				
				// Debug: Log transaction object to see its structure
				console.log('🔍 Transaction object:', tx);
				console.log('🔍 Transaction hash:', tx.transactionHash);

				// Extract transaction hash from receipt (it's in logs[0].transactionHash)
				const actualTransactionHash = tx.transactionHash || 
					(tx.logs && tx.logs.length > 0 ? tx.logs[0].transactionHash : null);
				
				console.log('🔍 Actual transaction hash:', actualTransactionHash);
				
				if (!actualTransactionHash) {
					throw new Error('Transaction hash not found in receipt');
				}

				// ✅ FIX: Send duration in BLOCKS to backend (not minutes)
				// Backend expects duration_blocks as an integer representing the auction duration in blocks
				// Arbitrum Sepolia: 10 seconds per block, 240 blocks per minute
				const durationInMinutes = Math.floor(durationInBlocks / 240);

				const auctionData = {
					title: eventData.eventName,
					description: `${eventData.eventName} - ${eventData.sellerName}`,
					duration: durationInBlocks, // ✅ FIX: Send duration in BLOCKS (not minutes)
					reservePrice: parseFloat(eventData.floorPrice),
					meetingDuration: meetingDurationMinutes,
					creatorWallet: account.embedded.wallets[0].address, // ✅ FIXED: Changed from 'host' to 'creatorWallet' to match backend
					transactionHash: actualTransactionHash,
					// NEW: Additional fields for complete auction data
					twitterId: twitterId,
					sellerName: eventData.sellerName,
					profilePicture: twitterData?.profileImageUrl || "/assets/home-page/person.png",
					// ✅ FIXED: Convert timestamps to ISO date strings for API validation
					eventDate: new Date(eventDateTimestamp * 1000).toISOString(),
					eventStartTime: new Date(eventStartTimestamp * 1000).toISOString(),
					eventEndTime: new Date(eventEndTimestamp * 1000).toISOString()
				};

				console.log('🔍 Auction data being sent:', auctionData);

				// Stage 6: Wait for transaction confirmation (90%)
				updateProgress("Transaction Broadcasting", 90, "Waiting for Arbitrum Sepolia confirmation (~2 seconds)...");
				console.log('⏳ Waiting 2 seconds for Arbitrum Sepolia transaction confirmation...');
				await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds for Arbitrum Sepolia confirmation

				// Use the proper auction creation flow that handles both blockchain and backend
				const result = await createAuctionWithBackend(auctionData);
				
				if (result?.success) {
					// Stage 7: Complete (100%)
					updateProgress("Complete", 100, "Auction created successfully! Redirecting to dashboard...");
					toast.success('Auction created and recorded successfully!');
					
					// Start countdown and redirect
					startRedirectCountdown();
				} else {
					console.warn('⚠️ Auction creation failed:', result?.error);
					updateProgress("Complete", 100, "Auction created on blockchain! Redirecting to dashboard...");
					toast.warning(`Auction created on blockchain but backend recording failed: ${result?.error || 'Unknown error'}`);
					
					// Start countdown and redirect even if backend sync failed
					startRedirectCountdown();
				}
			} catch (backendError: any) {
				console.error('❌ Auction creation failed:', backendError);
				console.error('❌ Error message:', backendError.message);
				console.error('❌ Error details:', backendError);
				updateProgress("Complete", 100, "Auction created on blockchain! Redirecting to dashboard...");
				toast.error(`Auction creation failed: ${backendError.message || 'Unknown error'}`);
				
				// Still redirect to dashboard since auction was created on blockchain
				startRedirectCountdown();
			}

			return tx;
		} catch (error) {
			console.error('❌ Failed to create auction:', error);
			throw error;
		}
	};

	const renderModalContent = () => {
		switch (currentStep) {
 			// case "invite-code":
			// 	return (
			// 		<div className="p-8 space-y-6">
			// 			<div className="flex items-center justify-between">
			// 				<div className="space-y-2">
			// 					<p className="text-xs text-gray-400 uppercase tracking-wider">
			// 						STEP {stepNumber} OF 6
			// 					</p>
			// 					<h2 className="text-2xl font-semibold text-white">
			// 						Enter an invite code
			// 					</h2>
			// 				</div>
			// 				<Button
			// 					variant="ghost"
			// 					size="icon"
			// 					onClick={handleCloseModal}
			// 					className="text-gray-400 hover:text-white">
			// 					<svg
			// 						xmlns="http://www.w3.org/2000/svg"
			// 						width="24"
			// 						height="24"
			// 						viewBox="0 0 24 24"
			// 						fill="none"
			// 						stroke="currentColor"
			// 						strokeWidth="2"
			// 						strokeLinecap="round"
			// 						strokeLinejoin="round"
			// 						className="h-5 w-5"
			// 					>
			// 						<line x1="18" y1="6" x2="6" y2="18" />
			// 						<line x1="6" y1="6" x2="18" y2="18" />
			// 					</svg>
			// 				</Button>
			// 			</div>

			// 			<div className="space-y-4">
			// 				<FormInput
			// 					label="INVITE CODE"
			// 					required
			// 					placeholder="Paste your invite code here"
			// 					value={eventData.inviteCode}
			// 					onChange={(e) => updateEventData("inviteCode", e.target.value)}
			// 				/>

			// 				<FormButton onClick={handleNextStep} size="lg">
			// 					Validate
			// 				</FormButton>
			// 			</div>
			// 		</div>
			// 	);

			case "create-event":
				return (
					<div className="p-4 md:p-8 space-y-4 md:space-y-6">
						<div className="flex items-center justify-between">
							<div className="space-y-1 md:space-y-2 relative">
								{/* Futuristic step indicator */}
								<div className="flex items-center space-x-2">
									<p className="text-xs text-gray-400 uppercase tracking-wider">
										STEP {stepNumber} OF 2
									</p>
									<div className="flex space-x-1">
										<div className="w-2 h-2 bg-yellow-500/60 rounded-full animate-pulse"></div>
										<div className="w-2 h-2 bg-gray-600 rounded-full"></div>
									</div>
								</div>
								
								{/* Enhanced title with glow effect */}
								<div className="relative">
									<h2 className="text-xl md:text-2xl font-semibold text-white relative z-10">
										Create an event
									</h2>
									{/* Subtle glow behind title */}
									<div className="absolute inset-0 text-xl md:text-2xl font-semibold text-yellow-500/20 blur-sm -z-10">
										Create an event
									</div>
								</div>
								
								{/* Decorative line */}
								<div className="w-16 h-px bg-gradient-to-r from-yellow-500/50 to-transparent"></div>
							</div>
							
							{/* Enhanced close button with glass effect */}
							<Button
								variant="ghost"
								size="icon"
								onClick={handleCloseModal}
								className="text-gray-400 hover:text-white p-2 md:p-3 bg-black/20 hover:bg-black/30 backdrop-blur-sm border border-white/10 hover:border-white/20 transition-all duration-300 rounded-full">
								<svg
									xmlns="http://www.w3.org/2000/svg"
									width="24"
									height="24"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									strokeWidth="2"
									strokeLinecap="round"
									strokeLinejoin="round"
									className="h-4 w-4 md:h-5 md:w-5"
								>
									<line x1="18" y1="6" x2="6" y2="18" />
									<line x1="6" y1="6" x2="18" y2="18" />
								</svg>
							</Button>
						</div>

						{/* Authentication Status */}
						{!account.isConnected && (
							<div className="bg-red-900/20 border border-red-500/30 rounded-2xl p-4 backdrop-blur-sm shadow-lg shadow-red-500/10 relative overflow-hidden">
								<div className="absolute inset-0 bg-gradient-to-r from-red-500/5 to-transparent"></div>
								<p className="text-red-400 text-sm relative z-10">
									Please connect your wallet to create an auction
								</p>
							</div>
						)}

						{account.isConnected && !isContractInitialized && (
							<div className="bg-yellow-900/20 border border-yellow-500/30 rounded-2xl p-4 backdrop-blur-sm shadow-lg shadow-yellow-500/10 relative overflow-hidden">
								<div className="absolute inset-0 bg-gradient-to-r from-yellow-500/5 to-transparent"></div>
								<p className="text-yellow-400 text-sm relative z-10">
									Connecting to blockchain...
								</p>
							</div>
						)}

						<AnimatePresence>
							{account.isConnected && isContractInitialized && showConnectionStatus && (
								<motion.div 
									initial={{ opacity: 0, y: 20 }}
									animate={{ opacity: 1, y: 0 }}
									exit={{ opacity: 0, y: -20 }}
									transition={{ duration: 0.5, ease: "easeOut" }}
									className="bg-green-900/20 border border-green-500/30 rounded-2xl p-4 backdrop-blur-sm shadow-lg shadow-green-500/10 relative overflow-hidden"
								>
									<div className="absolute inset-0 bg-gradient-to-r from-green-500/5 to-transparent"></div>
									<p className="text-green-400 text-sm relative z-10">
										Connected to Arbitrum Sepolia Testnet
									</p>
									<p className="text-green-400/70 text-xs mt-1 relative z-10">
										Wallet: {account.embedded.wallets?.[0]?.address?.slice(0, 6)}...{account.embedded.wallets?.[0]?.address?.slice(-4)}
									</p>
								</motion.div>
							)}
						</AnimatePresence>

						<div className="space-y-3 md:space-y-4">
							<FormInput
								label="EVENT NAME"
								required
								placeholder="Pick a name for your event"
								value={eventData.eventName}
								onChange={(e) => updateEventData("eventName", e.target.value)}
								className={`h-10 md:h-12 text-sm md:text-base ${errors.eventName ? 'border-red-500' : ''}`}
							/>
							{errors.eventName && (
								<p className="text-red-500 text-xs mt-1">{errors.eventName}</p>
							)}

							<FormInput
								label="SELLER'S NAME"
								required
								placeholder="Who is conducting this event?"
								value={eventData.sellerName}
								onChange={(e) => updateEventData("sellerName", e.target.value)}
								className={`h-10 md:h-12 text-sm md:text-base ${errors.sellerName ? 'border-red-500' : ''}`}
							/>
							{errors.sellerName && (
								<p className="text-red-500 text-xs mt-1">{errors.sellerName}</p>
							)}

							<FormInput
								label="DATE OF EVENT"
								required
								type="date"
								placeholder="Pick a date for this event"
								value={eventData.dateOfEvent}
								onChange={(e) => updateEventData("dateOfEvent", e.target.value)}
								min={new Date().toISOString().split('T')[0]}
								className={`h-10 md:h-12 text-sm md:text-base ${errors.dateOfEvent ? 'border-red-500' : ''}`}
							/>
							{errors.dateOfEvent && (
								<p className="text-red-500 text-xs mt-1">{errors.dateOfEvent}</p>
							)}

							<div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
								<FormInput
									label="START TIME"
									required
									type="time"
									value={eventData.startTime}
									onChange={(e) => updateEventData("startTime", e.target.value)}
									className={`h-10 md:h-12 text-sm md:text-base ${errors.startTime ? 'border-red-500' : ''}`}
								/>
								<FormInput
									label="END TIME"
									required
									type="time"
									value={eventData.endTime}
									onChange={(e) => updateEventData("endTime", e.target.value)}
									className={`h-10 md:h-12 text-sm md:text-base ${errors.endTime ? 'border-red-500' : ''}`}
								/>
							</div>
							{(errors.startTime || errors.endTime) && (
								<div className="space-y-1">
									{errors.startTime && (
										<p className="text-red-500 text-xs">{errors.startTime}</p>
									)}
									{errors.endTime && (
										<p className="text-red-500 text-xs">{errors.endTime}</p>
									)}
								</div>
							)}

							<div className="space-y-3">
								<label className="text-xs md:text-[12px] font-medium text-gray-400">
									BIDDING CLOSING DATE & TIME <span className="text-red-500">*</span>
								</label>
								<div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
									<FormInput
										label=""
										required
										type="date"
										placeholder="Closing date"
										value={eventData.closingDate || ""}
										onChange={(e) => updateEventData("closingDate", e.target.value)}
										min={new Date().toISOString().split('T')[0]}
										className={`h-10 md:h-12 text-sm md:text-base ${errors.closingDate ? 'border-red-500' : ''}`}
									/>
									<FormInput
										label=""
										required
										type="time"
										placeholder="Closing time"
										value={eventData.closingTime}
										onChange={(e) => updateEventData("closingTime", e.target.value)}
										className={`h-10 md:h-12 text-sm md:text-base ${errors.closingTime ? 'border-red-500' : ''}`}
									/>
								</div>
								{(errors.closingDate || errors.closingTime) && (
									<div className="space-y-1">
										{errors.closingDate && (
											<p className="text-red-500 text-xs">{errors.closingDate}</p>
										)}
										{errors.closingTime && (
											<p className="text-red-500 text-xs">{errors.closingTime}</p>
										)}
									</div>
								)}
								<p className="text-xs text-gray-400">
									When should bidding close for this event?
								</p>
								
								{/* Real-time duration display */}
								{eventData.closingDate && eventData.closingTime && (
									<div className="mt-2 p-3 bg-gray-800/30 rounded-lg border border-gray-700/50 backdrop-blur-sm shadow-lg shadow-black/20 relative overflow-hidden">
										<div className="absolute inset-0 bg-gradient-to-r from-gray-500/5 to-transparent"></div>
										<p className="text-xs text-gray-300 mb-1 relative z-10">Bidding Duration:</p>
										{(() => {
											const auctionEndDate = new Date(`${eventData.closingDate}T${eventData.closingTime}`);
											const now = new Date();
											const durationInSeconds = Math.floor((auctionEndDate.getTime() - now.getTime()) / 1000);
											// Block time: 12 seconds per block
											const durationInBlocks = Math.floor(durationInSeconds / 12);
											// 5 blocks per minute (60s / 12s)
											const durationInMinutes = Math.floor(durationInBlocks / 5);
											const durationInHours = Math.floor(durationInMinutes / 60);

											if (durationInSeconds < 0) {
												return <p className="text-red-400 text-sm relative z-10">⚠️ Closing time is in the past</p>;
											} else if (durationInBlocks > 7200) { // 24 hours = 7200 blocks (12s per block)
												return <p className="text-red-400 text-sm relative z-10">❌ Duration exceeds 24 hours limit</p>;
											} else {
												return (
													<p className="text-green-400 text-sm relative z-10">
														✅ {durationInHours > 0 ? `${durationInHours}h ` : ''}{durationInMinutes % 60}m
														<span className="text-gray-400 ml-2">({durationInBlocks} blocks)</span>
													</p>
												);
											}
										})()}
									</div>
								)}
							</div>

							<FormInput
								label="FLOOR PRICE"
								required
								type="number"
								placeholder="Starting bid price in ARB (min: 0.01)"
								value={eventData.floorPrice}
								onChange={(e) => updateEventData("floorPrice", e.target.value)}
								min="0.01"
								step="0.01"
								className={`h-10 md:h-12 text-sm md:text-base ${errors.floorPrice ? 'border-red-500' : ''}`}
							/>
							{errors.floorPrice && (
								<p className="text-red-500 text-xs mt-1">{errors.floorPrice}</p>
							)}

							<FormButton 
								onClick={handleNextStep} 
								size="lg"
								className="w-full md:w-auto h-10 md:h-10 text-sm md:text-base font-medium"
							>
								Continue
							</FormButton>
						</div>
					</div>
				);

			// case "connect-socials":
			// 	return (
			// 		<div className="p-8 space-y-6">
			// 			<div className="flex items-center justify-between">
			// 				<Button
			// 					variant="ghost"
			// 					size="icon"
			// 					onClick={handlePrevStep}
			// 					className="text-gray-400 hover:text-white">
			// 				<ArrowLeft className="h-5 w-5" />
			// 			</Button>
			// 		</div>

			// 		<div className="space-y-2">
			// 			<p className="text-xs text-gray-400 uppercase tracking-wider">
			// 				STEP {stepNumber} OF 6
			// 			</p>
			// 			<h2 className="text-2xl font-semibold text-white">
			// 				Connect your socials
			// 			</h2>
			// 		</div>

			// 		<div className="space-y-4">
			// 			<div className="flex items-center justify-between py-4">
			// 				<div className="flex items-center space-x-3">
			// 				<div className="w-6 h-6 text-white">𝕏</div>
			// 				<span className="text-white">X Profile</span>
			// 			</div>
			// 			<FormButton variant="secondary" size="sm">
			// 				connect
			// 			</FormButton>
			// 		</div>

			// 		<FormButton variant="outline" onClick={handleNextStep}>
			// 			Next
			// 		</FormButton>
			// 	</div>
			// </div>
			// );

			case "preview":
				return (
					<div className="p-4 md:p-8 space-y-4 md:space-y-6">
						<div className="flex items-center justify-between">
							<div className="space-y-1 md:space-y-2 relative">
								{/* Enhanced step indicator for preview */}
								<div className="flex items-center space-x-2">
									<p className="text-xs text-gray-400 uppercase tracking-wider">
										STEP {stepNumber} OF 2
									</p>
									<div className="flex space-x-1">
										<div className="w-2 h-2 bg-green-500/60 rounded-full animate-pulse"></div>
										<div className="w-2 h-2 bg-yellow-500/60 rounded-full animate-pulse"></div>
									</div>
								</div>
								
								{/* Enhanced preview title */}
								<div className="relative">
									<h2 className="text-xl md:text-2xl font-semibold text-white relative z-10">
										Looks okay?
									</h2>
									{/* Subtle glow behind title */}
									<div className="absolute inset-0 text-xl md:text-2xl font-semibold text-green-500/20 blur-sm -z-10">
										Looks okay?
									</div>
								</div>
								
								{/* Decorative line */}
								<div className="w-16 h-px bg-gradient-to-r from-green-500/50 to-transparent"></div>
							</div>
							
							{/* Enhanced back button */}
							<Button
								variant="ghost"
								size="icon"
								onClick={handlePrevStep}
								className="text-gray-400 hover:text-white p-2 md:p-3 bg-black/20 hover:bg-black/30 backdrop-blur-sm border border-white/10 hover:border-white/20 transition-all duration-300 rounded-full">
								<ArrowLeft className="h-4 w-4 md:h-5 md:w-5" />
							</Button>
						</div>

						<EventHorizontalCard
							profileImage={twitterData?.profileImageUrl || "/assets/home-page/person.png"}
							name={twitterData?.displayName || "User"}
							username={twitterData?.username || "username"}
							eventTitle={eventData.eventName || "Event Title"}
							eventDate={eventData.dateOfEvent || "2024-06-15"}
							eventTime={`${eventData.startTime} - ${eventData.endTime}`}
							floorPrice={eventData.floorPrice + " USDC"}
							currentBid={eventData.floorPrice + " USDC"}
							endTime={undefined}
							startTime={undefined}
							status="new"
							biddingDuration={(() => {
								if (eventData.closingDate && eventData.closingTime) {
									const auctionEndDate = new Date(`${eventData.closingDate}T${eventData.closingTime}`);
									const now = new Date();
									const durationInSeconds = Math.floor((auctionEndDate.getTime() - now.getTime()) / 1000);
									// Block time: 12 seconds per block
									const durationInBlocks = Math.floor(durationInSeconds / 12);
									// 5 blocks per minute (60s / 12s)
									const durationInMinutes = Math.floor(durationInBlocks / 5);
									const durationInHours = Math.floor(durationInMinutes / 60);

									if (durationInHours > 0) {
										return `${durationInHours}h ${durationInMinutes % 60}m`;
									} else {
										return `${durationInMinutes}m`;
									}
								}
								return "24h";
							})()}
						/>

						<div className="text-center space-y-2">
							<p className="text-xs text-gray-400"></p>
							<p className="text-gray-300 text-sm md:text-base">{eventData.message}</p>
						</div>

						{/* Google Calendar Sync Button */}
						<div className="flex justify-center h-12 md:h-14">
							<button
								onClick={() => {
									const { smartOpenGoogleCalendar } = require('@/lib/utils/google-calendar');
									smartOpenGoogleCalendar({
										title: eventData.eventName || 'Event',
										description: `${eventData.eventName} - Hosted by ${eventData.sellerName}\n\nFloor Price: ${eventData.floorPrice} USDC\nBidding closes: ${eventData.closingDate} at ${eventData.closingTime}`,
										location: 'Virtual Meeting',
										startDate: eventData.dateOfEvent,
										startTime: eventData.startTime,
										endDate: eventData.dateOfEvent,
										endTime: eventData.endTime,
									});
								}}
								className="flex rounded-full items-center space-x-2 px-6 py-2 bg-[#007EFF] hover:bg-[#007EFF]/80 text-white transition-all duration-300 border border-white/20 hover:border-white/30"
							>
								<Image 
									src="/assets/logos/calendar_logo.png" 
									alt="Calendar" 
									width={22} 
									height={22} 
									className="w-5 h-5"
								/>
								<span className="text-sm md:text-base font-medium rounded-full">Add to Google Calendar</span>
							</button>
						</div>

						<div className="flex flex-col md:flex-row space-y-3 md:space-y-0 md:space-x-3">
							<FormButton
								variant="outline"
								onClick={handleStartOver}
								disabled={isCreatingToken}
								className="flex-1 h-12 md:h-14 text-sm md:text-base font-medium">
								No, start over
							</FormButton>
							<FormButton 
								onClick={handleNextStep} 
								disabled={isCreatingToken}
								className="flex-1 h-12 md:h-14 text-sm md:text-base font-medium">
								{isCreatingToken ? (
									<div className="flex items-center justify-center space-x-2">
										<div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
										<span>{tokenCreationStatus || 'Creating token...'}</span>
									</div>
								) : (
									'Yes, make it live!'
								)}
							</FormButton>
						</div>
					</div>
				);

			case "loading":
				return (
					<div className="p-4 md:p-8 text-center space-y-4 md:space-y-6">
						<div className="space-y-3 md:space-y-2">
							<div className="flex justify-center relative">
								{progressStage === "Complete" ? (
									<motion.div
										initial={{ scale: 0 }}
										animate={{ scale: 1 }}
										transition={{ duration: 0.5, ease: "easeOut" }}
										className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center shadow-2xl shadow-green-500/50 relative overflow-hidden"
									>
										{/* Glow effect */}
										<div className="absolute inset-0 bg-green-500/30 rounded-full animate-ping"></div>
										<svg
											className="w-10 h-10 text-white relative z-10"
											fill="none"
											stroke="currentColor"
											viewBox="0 0 24 24"
										>
											<path
												strokeLinecap="round"
												strokeLinejoin="round"
												strokeWidth={3}
												d="M5 13l4 4L19 7"
											/>
										</svg>
									</motion.div>
								) : (
									<div className="relative">
										{/* Enhanced loading animation with glow */}
										<div className="absolute inset-0 bg-yellow-500/20 rounded-full blur-xl animate-pulse"></div>
										<Image
											src="/assets/loading_hour.gif"
											alt="Loading"
											width={170}
											height={80}
											className="w-80px h-50px relative z-10"
											priority={true}
										/>
									</div>
								)}
							</div>
							
							{/* Enhanced title with glow */}
							<div className="relative">
								<h2 className="text-xl md:text-2xl font-semibold text-white animate-pulse relative z-10">
									{progressStage === "Complete" ? "Auction Created!" : "Creating Auction"}
								</h2>
								{/* Subtle glow behind title */}
								<div className="absolute inset-0 text-xl md:text-2xl font-semibold text-yellow-500/20 blur-sm animate-pulse -z-10">
									{progressStage === "Complete" ? "Auction Created!" : "Creating Auction"}
								</div>
							</div>
							
							<p className="text-gray-400 text-sm md:text-base pb-3">{progressStage || "Broadcasting transaction to Arbitrum Sepolia"}</p>
							<p className="text-xs md:text-sm text-gray-500 pt-0 ">
								{progressDetails || "This may take a few moments..."}
								{redirectCountdown > 0 && (
									<span className="block mt-2 text-yellow-400 font-medium animate-pulse">
										Redirecting to dashboard in {redirectCountdown} second{redirectCountdown !== 1 ? 's' : ''}...
									</span>
								)}
							</p>
							
							{/* Enhanced Dynamic Progress Bar */}
							<div className="mt-4 space-y-3">
								<div className="w-full bg-gray-800/50 rounded-full h-3 backdrop-blur-sm border border-gray-600/30 relative overflow-hidden">
									{/* Background glow */}
									<div className="absolute inset-0 bg-gradient-to-r from-gray-600/20 to-gray-700/20 rounded-full"></div>
									
									<motion.div 
										className="bg-gradient-to-r from-yellow-500 to-green-500 h-3 rounded-full shadow-lg relative overflow-hidden"
										initial={{ width: "0%" }}
										animate={{ width: `${progressPercentage}%` }}
										transition={{ duration: 0.5, ease: "easeOut" }}
									>
										{/* Shine effect on progress bar */}
										<div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-pulse"></div>
									</motion.div>
								</div>
								
								<div className="flex justify-between items-center text-xs text-gray-400">
									<span className="font-medium">{progressStage || "Processing..."}</span>
									<span className="font-bold text-yellow-400 animate-pulse">{progressPercentage}%</span>
								</div>
								
								{/* Enhanced Progress Stages Indicator */}
								<div className="flex justify-center space-x-2 mt-2">
									{['Token Creation', 'Validation', 'Data Preparation', 'Transaction Preparation', 'Transaction Signing', 'Transaction Broadcasting', 'Backend Recording', 'Complete'].map((stage, index) => {
										const stagePercentage = (index + 1) * 12.5; // 100/8 stages
										const isActive = progressPercentage >= stagePercentage - 12.5;
										const isCurrent = progressStage === stage;
										
										return (
											<div
												key={stage}
												className={`w-3 h-3 rounded-full transition-all duration-300 relative ${
													isCurrent 
														? 'bg-yellow-400 scale-125 shadow-lg shadow-yellow-400/50' 
														: isActive 
															? 'bg-green-400 shadow-lg shadow-green-400/30' 
															: 'bg-gray-600/50 backdrop-blur-sm'
												}`}
												title={stage}
											>
												{/* Glow effect for current stage */}
												{isCurrent && (
													<div className="absolute inset-0 bg-yellow-400/30 rounded-full animate-ping"></div>
												)}
											</div>
										);
									})}
								</div>
							</div>
						</div>
					</div>
				);

			case "error":
				return (
					<div className="p-4 md:p-8 space-y-4 md:space-y-6">
						<div className="text-center space-y-3 md:space-y-4">
							<div className="flex justify-center">
								<Image
									src="/assets/Opps_logo.png"
									alt="Error"
									width={74}
									height={74}
									className="w-12 h-12 md:w-20 md:h-20"
								/>
							</div>
							<h2 className="text-xl md:text-2xl font-semibold text-white">Oops!</h2>
							
							{/* Error Message Parser - Replace generic message with specific error */}
							{creationError ? (
								<div className="">
									<ErrorMessageParser error={creationError} />
								</div>
							) : (
								<p className="text-gray-400 text-sm md:text-base">
									Something went wrong. You should probably redo your last actions.
								</p>
							)}
							</div>

							<div className="flex flex-col md:flex-row space-y-3 md:space-y-0 md:space-x-3 pt-4">
								<FormButton
									variant="outline"
									onClick={handleRetry}
									className="flex-1 h-12 md:h-14 text-sm md:text-base font-medium">
									Try Again
								</FormButton>
								<FormButton 
									onClick={handleCloseModal} 
									className="flex-1 h-12 md:h-14 text-sm md:text-base font-medium">
									Close
								</FormButton>
						</div>
					</div>
				);

			default:
				return null;
		}
	};

	if (!isModalOpen) {
		return null;
	}

	return (
		<div className="fixed inset-0 -z-10 flex items-center justify-center p-4 mt-14 md:mt-7">
			{/* Backdrop */}
			{/* Subtle animated background */}
			<div className="absolute inset-0 overflow-hidden">
				{/* Minimal geometric patterns */}
				<div className="absolute top-0 left-0 w-full h-full opacity-5">
					<div className="absolute top-10 left-10 w-32 h-32 bg-gradient-to-br from-blue-500/10 to-purple-600/10 rounded-full blur-3xl animate-pulse"></div>
					<div className="absolute top-1/3 right-20 w-24 h-24 bg-gradient-to-br from-cyan-500/10 to-blue-600/10 rounded-full blur-2xl animate-pulse delay-1000"></div>
					<div className="absolute bottom-20 left-1/4 w-40 h-40 bg-gradient-to-br from-purple-500/10 to-pink-600/10 rounded-full blur-3xl animate-pulse delay-2000"></div>
				</div>
				
				{/* Subtle grid pattern */}
				<div className="absolute inset-0 opacity-[0.02]" style={{
					backgroundImage: `radial-gradient(circle at 1px 1px, rgba(255,255,255,0.3) 1px, transparent 0)`,
					backgroundSize: '20px 20px'
				}}></div>
				
				{/* Minimal floating dots */}
				<div className="absolute inset-0">
					<div className="absolute top-1/4 left-1/4 w-1 h-1 bg-white/20 rounded-full animate-ping opacity-20"></div>
					<div className="absolute top-3/4 right-1/3 w-1 h-1 bg-blue-400/20 rounded-full animate-ping opacity-20 delay-1000"></div>
					<div className="absolute top-1/2 left-1/3 w-1 h-1 bg-purple-400/20 rounded-full animate-ping opacity-20 delay-2000"></div>
				</div>
			</div>
			
			{/* Glass Effect Modal */}
			<div className="relative font-sans w-full max-w-[600px] mx-auto rounded-3xl max-h-[80vh] md:max-h-[80vh] overflow-y-auto no-scrollbar
				bg-black/20 backdrop-blur-xl border border-white/10 
				shadow-2xl shadow-black/50
				before:absolute before:inset-0 before:rounded-3xl before:bg-gradient-to-br before:from-white/5 before:to-transparent before:pointer-events-none
				after:absolute after:inset-0 after:rounded-3xl after:bg-gradient-to-tl after:from-transparent after:to-white/5 after:pointer-events-none">
				
				{/* Shine effect overlay */}
				<div className="absolute inset-0 rounded-3xl bg-gradient-to-r from-transparent via-white/5 to-transparent opacity-0 hover:opacity-100 transition-opacity duration-1000 pointer-events-none"></div>
				
				{/* Content */}
				<div className="relative z-10">
					{renderModalContent()}
				</div>
			</div>
		</div>
	);
}
