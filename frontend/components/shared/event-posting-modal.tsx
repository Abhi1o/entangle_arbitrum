"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { FormInput } from "@/components/ui/form-input";
import { FormSelect, FormSelectItem } from "@/components/ui/form-select";
import { FormField } from "@/components/ui/form-field";
import { FormButton } from "@/components/ui/form-button";
import TrendingCard from "../cards/trending-card";
import { MeetingAuctionService } from "@/lib/contract";
import { useAccount, useSignTransaction, useClient } from "@getpara/react-sdk";
import { useCachedUserMetadata } from "@/components/auth";
import { useAuctionApi } from "@/lib/api-service";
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
	
	generatedLink: string;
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
	const { twitterData } = useCachedUserMetadata();
	const { recordAuctionCreation } = useAuctionApi();
	const [contractService, setContractService] = useState<MeetingAuctionService | null>(null);
	const [isContractInitialized, setIsContractInitialized] = useState(false);
	const [showConnectionStatus, setShowConnectionStatus] = useState(true);
	
	const [currentStep, setCurrentStep] = useState<ModalStep>("create-event");
	const [stepNumber, setStepNumber] = useState(1);
	const [eventData, setEventData] = useState<EventData>({
		inviteCode: "",
		eventName: "",
		sellerName: twitterData?.displayName || "",
		dateOfEvent: "2025-09-11",
		startTime: "10:00",
		endTime: "11:00",
		closingDate: "2025-09-10",
		closingTime: "11:00",
		floorPrice: "0.1",
		twitterId: twitterData?.username || "",
		
		generatedLink: "entangle.club/customURL",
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
	

	// Initialize contract service when user is authenticated
	useEffect(() => {
		const initContract = async () => {
			if (account.isConnected && account.embedded.wallets?.length && account.embedded.wallets.length > 0 && paraClient) {
				try {
					console.log('🔧 Initializing contract service with Para client...');
					console.log('🔧 Account:', account);
					console.log('🔧 Para Client:', paraClient);
					
					toast.info('Initializing blockchain connection...');
					const service = new MeetingAuctionService('FUJI');
					
					// Initialize with account data and Para client
					const initParams = {
						accountData: account,
						paraClient: paraClient
					};
					const initialized = await service.initialize(initParams);
				setContractService(service);
				setIsContractInitialized(initialized);
					
									if (initialized) {
					toast.success('Blockchain connection established');
				}
				} catch (error) {
					console.error('❌ Failed to initialize contract service:', error);
					toast.error('Failed to connect to blockchain. Please refresh and try again.');
				}
			} else {
				console.log('⚠️ Cannot initialize contract service - missing requirements:');
				console.log('  - Account connected:', account.isConnected);
				console.log('  - Wallets available:', (account.embedded.wallets?.length ?? 0) > 0);
				console.log('  - Para client available:', !!paraClient);
			}
		};

		initContract();
	}, [account.isConnected, account.embedded.wallets, signTransactionAsync, paraClient]);

	// Update seller name when Twitter data becomes available
	useEffect(() => {
		if (twitterData?.displayName && !eventData.sellerName) {
			setEventData(prev => ({ ...prev, sellerName: twitterData.displayName || "" }));
		}
	}, [twitterData?.displayName, eventData.sellerName]);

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
		setEventData({
			inviteCode: "",
			eventName: "",
			sellerName: twitterData?.displayName || "",
			dateOfEvent: "",
			startTime: "",
			endTime: "",
			closingDate: "",
			closingTime: "",
			floorPrice: "",
			twitterId: twitterData?.username || "",
			generatedLink: "entangle.club/customURL",
		});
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
		}

		// Validate bidding duration (closing date/time vs current time)
		if (eventData.closingDate && eventData.closingTime) {
			const auctionEndDate = new Date(`${eventData.closingDate}T${eventData.closingTime}`);
			const now = new Date();
			const durationInSeconds = Math.floor((auctionEndDate.getTime() - now.getTime()) / 1000);
			const durationInBlocks = Math.floor(durationInSeconds / 2); // 2 second block time
			
			// 24 hours = 24 * 60 * 60 = 86400 seconds = 43200 blocks
			const maxBlocksIn24Hours = 43200;
			
			if (durationInBlocks > maxBlocksIn24Hours) {
				newErrors.closingTime = `Bidding duration cannot exceed 24 hours (currently ${Math.floor(durationInBlocks / 30)} minutes)`;
			} else if (durationInBlocks < 100) {
				newErrors.closingTime = "Bidding duration must be at least 100 blocks (~3.3 minutes)";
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
					// Create auction on blockchain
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

	// Test all contract functions with ParaEthersSigner
	const handleTestParaWallet = async () => {
		try {
			toast.info('Testing ParaEthersSigner with all contract functions...');
			
			if (!contractService) {
				toast.error('Contract service not initialized');
				return;
			}
			
			// Test all contract functions
			const results = await contractService!.testAllContractFunctions();
			
			// Show individual results
			Object.entries(results).forEach(([functionName, success]) => {
				if (success) {
					toast.success(`✅ ${functionName} - Para wallet working!`);
				} else {
					toast.error(`❌ ${functionName} - Para wallet failed, using MetaMask`);
				}
			});
			
			// Summary
			const totalTests = Object.keys(results).length;
			const passedTests = Object.values(results).filter(result => result).length;
			
			if (passedTests === totalTests) {
				toast.success(`🎉 All ${totalTests} contract functions work with Para wallet!`);
			} else if (passedTests > 0) {
				toast.info(`⚡ ${passedTests}/${totalTests} functions work with Para wallet. Others use MetaMask fallback.`);
			} else {
				toast.error(`❌ Para wallet failed for all functions. All transactions will use MetaMask.`);
			}
			
		} catch (error) {
			toast.error('Contract function tests failed: ' + (error as Error).message);
		}
	};

	// Test message signing with Para wallet (no gas required)
	const handleTestMessageSigning = async () => {
		try {
			toast.info('Testing Para wallet message signing...');
			
			if (!account.isConnected) {
				toast.error('Please connect your wallet first');
				return;
			}

			if (!paraClient) {
				toast.error('Para client not available');
				return;
			}

			// Create a test message with current timestamp
			const testMessage = `Para Wallet Test - ${new Date().toISOString()}`;
			
			const rpcUrl = 'https://api.avax-test.network/ext/bc/C/rpc';	
			const chainId = 43113;

			const provider = new ethers.JsonRpcProvider(rpcUrl, chainId, {
				staticNetwork: true
			  });
			const paraEthersSigner = new (await import('@getpara/ethers-v6-integration')).ParaEthersSigner(paraClient as any, provider);
			
			// Sign the message using ParaEthersSigner (handles signature format properly)
			const signature = await paraEthersSigner.signMessage(testMessage);
			
			// Verify the signature using ethers
			const recoveredAddress = ethers.verifyMessage(testMessage, signature);
			const expectedAddress = account.embedded.wallets?.[0]?.address;
			
			// Check if addresses match
			const isValid = recoveredAddress.toLowerCase() === expectedAddress?.toLowerCase();
			
			if (isValid) {
				toast.success('✅ Para wallet message signing working perfectly!');
				console.log('✅ Message signing test results:');
				console.log('  - Original message:', testMessage);
				console.log('  - Signature:', signature);
				console.log('  - Recovered address:', recoveredAddress);
				console.log('  - Expected address:', expectedAddress);
				console.log('  - Signature valid:', isValid);
			} else {
				toast.error('❌ Message signing failed - address mismatch');
				console.error('❌ Message signing test failed:');
				console.error('  - Recovered address:', recoveredAddress);
				console.error('  - Expected address:', expectedAddress);
			}
			
		} catch (error) {
			toast.error('Message signing test failed: ' + (error as Error).message);
			console.error('❌ Message signing error:', error);
		}
	};

	// Test AVAX transfer with Para wallet (real blockchain transaction)
	const handleTestAvaxTransfer = async () => {
		try {
			toast.info('Testing AVAX transfer with Para wallet...');
			
			if (!account.isConnected) {
				toast.error('Please connect your wallet first');
				return;
			}

			if (!paraClient) {
				toast.error('Para client not available');
				return;
			}
			const rpcUrl = 'https://api.avax-test.network/ext/bc/C/rpc';
			const chainId = 43113;
			// Use ParaEthersSigner for real blockchain transactions
			const provider = new ethers.JsonRpcProvider(rpcUrl, chainId, {
				staticNetwork: true
			  });
			const paraEthersSigner = new (await import('@getpara/ethers-v6-integration')).ParaEthersSigner(paraClient as any, provider);
			
			// Check network
			const network = await provider.getNetwork();
			console.log('🌐 Network Info:');
			console.log('  - Chain ID:', network.chainId);
			console.log('  - Network name:', network.name);
			console.log('  - Expected Chain ID for Fuji:', 43113);
			
			// Get the actual wallet address from ParaEthersSigner
			const signerAddress = await paraEthersSigner.getAddress();
			const accountAddress = account.embedded.wallets?.[0]?.address;
			
			// Check balance before transfer
			const balance = await provider.getBalance(signerAddress);
			const balanceInAvax = ethers.formatEther(balance);
			
			// Also check balance using direct RPC call
			const directBalance = await provider.send('eth_getBalance', [signerAddress, 'latest']);
			const directBalanceInAvax = ethers.formatEther(directBalance);
			
			console.log('🔍 Wallet Address Debug:');
			console.log('  - ParaEthersSigner address:', signerAddress);
			console.log('  - Account embedded address:', accountAddress);
			console.log('  - Balance (getBalance):', balanceInAvax, 'AVAX');
			console.log('  - Balance (direct RPC):', directBalanceInAvax, 'AVAX');
			console.log('  - Balance in Wei:', balance.toString());
			console.log('  - Direct balance in Wei:', directBalance);
			
			// Test recipient address (you can change this to any address)
			const recipientAddress = "0x19e4aF5ddf305d5b3783071D18d6dc99807F92ee"; // Example address
			const transferAmount = "0.001"; // 0.1 AVAX
			
			console.log('🚀 Starting AVAX transfer test:');
			console.log('  - From:', signerAddress);
			console.log('  - To:', recipientAddress);
			console.log('  - Amount:', transferAmount, 'AVAX');
			
			// Check if balance is sufficient
			const requiredAmount = ethers.parseEther(transferAmount);
			if (balance < requiredAmount) {
				console.log(`Insufficient balance. Required: ${transferAmount} AVAX, Available: ${balanceInAvax} AVAX`);
				throw new Error(`Insufficient balance. Required: ${transferAmount} AVAX, Available: ${balanceInAvax} AVAX`);
			}
			
			// Get gas price and nonce
			const feeData = await provider.getFeeData();
			const nonce = await provider.getTransactionCount(signerAddress, 'latest');
			
			// Construct the transaction with explicit parameters
			const transaction = {
				to: recipientAddress,
				value: ethers.parseEther(transferAmount),
				gasLimit: 21000, // Standard ETH transfer gas limit
				gasPrice: feeData.gasPrice,
				nonce: nonce
			};
			
			console.log('📋 Transaction Details:');
			console.log('  - Transaction object:', transaction);
			console.log('  - Value in Wei:', transaction.value.toString());
			console.log('  - Gas price:', feeData.gasPrice?.toString() || 'N/A');
			
			// Log nonce (already declared above)
			console.log('  - Current nonce:', nonce);
			
			// Try to estimate gas first
			try {
				const gasEstimate = await provider.estimateGas({
					from: signerAddress,
					to: recipientAddress,
					value: ethers.parseEther(transferAmount)
				});
				console.log('  - Gas estimate:', gasEstimate.toString());
			} catch (gasError) {
				console.error('  - Gas estimation failed:', gasError);
			}
			
			// Try alternative approach - use signTransaction then broadcast
			let tx;
			try {
				console.log('🔄 Trying signTransaction approach...');
				const signedTx = await paraEthersSigner.signTransaction(transaction);
				console.log('✅ Transaction signed:', signedTx);
				
				// Broadcast the signed transaction using the provider
				tx = await provider.broadcastTransaction(signedTx);
				console.log('📤 Transaction broadcasted:', tx);
				console.log('📤 Transaction broadcasted:', tx.hash);
			} catch (signError) {
				console.log('❌ SignTransaction failed, trying sendTransaction...');
				// Fallback to original method
				tx = await paraEthersSigner.sendTransaction(transaction);
				console.log('📤 Transaction sent:', tx.hash);
			}
			
			toast.success(`✅ AVAX transfer initiated! Hash: ${tx.hash.slice(0, 10)}...`);
			
			// Wait for confirmation
			toast.info('⏳ Waiting for transaction confirmation...');
			const receipt = await tx.wait();
			
			if (receipt) {
				console.log('✅ Transaction confirmed:');
				console.log('  - Block number:', receipt.blockNumber);
				console.log('  - Gas used:', receipt.gasUsed.toString());
				console.log('  - Transaction hash:', receipt.hash);
				
				toast.success(`🎉 AVAX transfer confirmed in block ${receipt.blockNumber}!`);
				toast.info(`🔗 View on explorer: https://subnets-test.avax.network/c-chain/tx/${receipt.hash}`);
			} else {
				console.log('⚠️ Transaction receipt not available');
				toast.warning('⚠️ Transaction submitted but receipt not available');
			}
			
		} catch (error) {
			console.error('❌ AVAX transfer failed:', error);
			
			if (error instanceof Error && error.message.includes('insufficient funds')) {
				toast.error('❌ Insufficient AVAX balance for transfer');
				toast.info('💡 Get testnet AVAX from: https://faucet.avax.network/');
			} else if (error instanceof Error && error.message.includes('user rejected')) {
				toast.error('❌ Transaction rejected by user');
			} else {
				toast.error('AVAX transfer failed: ' + (error as Error).message);
			}
		}
	};

	const handleStartOver = () => {
		setCurrentStep("create-event");
		setStepNumber(1);
		setShowConnectionStatus(true);
		setEventData({
			inviteCode: "",
			eventName: "",
			sellerName: twitterData?.displayName || "",
			dateOfEvent: "",
			startTime: "",
			endTime: "",
			closingDate: "",
			closingTime: "",
			floorPrice: "",
			twitterId: twitterData?.username || "",
			generatedLink: "entangle.club/customURL",
		});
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

		// Stage 1: Validation (10%)
		updateProgress("Validation", 10, "Checking auction limits and wallet status...");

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

		// Stage 2: Data Preparation (25%)
		updateProgress("Data Preparation", 25, "Calculating auction parameters and preparing metadata...");

		// Calculate auction duration in blocks (assuming 2 second block time)
		const auctionEndDate = new Date(`${eventData.closingDate}T${eventData.closingTime}`);
		const now = new Date();
		const durationInSeconds = Math.floor((auctionEndDate.getTime() - now.getTime()) / 1000);
		const durationInBlocks = Math.max(Math.floor(durationInSeconds / 2), 100); // Minimum 100 blocks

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

		// For now, we'll use a JSON string as metadata (in production, this would be uploaded to IPFS)
		const metadataIPFS = `data:application/json;base64,${btoa(JSON.stringify(eventMetadata))}`;

		// Use the actual Twitter username if available, otherwise use a generated ID
		const twitterId = twitterData?.username || 
			(account.embedded.userId ? 
				`user_${account.embedded.userId}` : 
				`user_${Date.now()}`);

		// Check wallet balance and network
		try {
			// Since we don't have direct provider access in new contract service,
			// we'll skip balance and network checks for now
			toast.info(`Using wallet: ${account.embedded.wallets[0].address.slice(0, 6)}...${account.embedded.wallets[0].address.slice(-4)}`);
			
			// Add helpful message about testnet AVAX
			toast.info('💡 Need testnet AVAX? Visit: https://faucet.avax.network/');
		} catch (error) {
			console.error('❌ Wallet check failed:', error);
		}

		try {
			// Stage 3: Transaction Preparation (40%)
			updateProgress("Transaction Preparation", 40, "Preparing blockchain transaction parameters...");
			toast.info('Creating auction on blockchain...');

			// Convert dates to Unix timestamps for contract
			const eventDateTimestamp = Math.floor(new Date(eventData.dateOfEvent).getTime() / 1000);
			const eventStartTimestamp = Math.floor(new Date(`${eventData.dateOfEvent}T${eventData.startTime}`).getTime() / 1000);
			const eventEndTimestamp = Math.floor(new Date(`${eventData.dateOfEvent}T${eventData.endTime}`).getTime() / 1000);

			// Stage 4: Transaction Signing (60%)
			updateProgress("Transaction Signing", 60, "Signing transaction with your wallet...");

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

			// Stage 5: Transaction Broadcasting (80%)
			updateProgress("Transaction Broadcasting", 80, "Broadcasting transaction to Avalanche network...");

			// Stage 6: Backend Recording (90%)
			updateProgress("Backend Recording", 90, "Recording auction in database...");

			// Record auction creation in backend database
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

				// Convert duration from blocks to minutes for backend
				// Assuming 2 second block time: 1 block = 2 seconds, 1 minute = 30 blocks
				const durationInMinutes = Math.floor(durationInBlocks / 30);
				
				const auctionData = {
					title: eventData.eventName,
					description: `${eventData.eventName} - ${eventData.sellerName}`,
					duration: durationInMinutes, // Send in minutes, not blocks
					reservePrice: parseFloat(eventData.floorPrice),
					meetingDuration: meetingDurationMinutes,
					creatorWallet: account.embedded.wallets[0].address,
					transactionHash: actualTransactionHash
				};

				console.log('🔍 Auction data being sent:', auctionData);

				const backendResult = await recordAuctionCreation(auctionData);
				
				if (backendResult?.success) {
					// Stage 7: Complete (100%)
					updateProgress("Complete", 100, "Auction created successfully! Redirecting to dashboard...");
					toast.success('Auction created and recorded successfully!');
					
					// Start countdown and redirect
					startRedirectCountdown();
				} else {
					console.warn('⚠️ Auction created on blockchain but backend recording failed:', backendResult?.error);
					updateProgress("Complete", 100, "Auction created on blockchain! Redirecting to dashboard...");
					toast.success('Auction created on blockchain! (Backend sync pending)');
					
					// Start countdown and redirect even if backend sync is pending
					startRedirectCountdown();
				}
			} catch (backendError: any) {
				console.error('❌ Backend recording failed:', backendError);
				console.error('❌ Backend error message:', backendError.message);
				console.error('❌ Backend error details:', backendError);
				updateProgress("Complete", 100, "Auction created on blockchain! Redirecting to dashboard...");
				toast.error(`Backend recording failed: ${backendError.message || 'Unknown error'}`);
				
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
							<div className="space-y-1 md:space-y-2">
								<p className="text-xs text-gray-400 uppercase tracking-wider">
									STEP {stepNumber} OF 2
								</p>
								<h2 className="text-xl md:text-2xl font-semibold text-white">
									Create an event
								</h2>
							</div>
							<Button
								variant="ghost"
								size="icon"
								onClick={handleCloseModal}
								className="text-gray-400 hover:text-white p-2 md:p-3">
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
							<div className="bg-red-900/20 border border-red-500/30 rounded-2xl p-4">
								<p className="text-red-400 text-sm">
									Please connect your wallet to create an auction
								</p>
							</div>
						)}

						{account.isConnected && !isContractInitialized && (
							<div className="bg-yellow-900/20 border border-yellow-500/30 rounded-2xl p-4">
								<p className="text-yellow-400 text-sm">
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
									className="bg-green-900/20 border border-green-500/30 rounded-2xl p-4"
								>
									<p className="text-green-400 text-sm">
										Connected to Avalanche Fuji Testnet
									</p>
									<p className="text-green-400/70 text-xs mt-1">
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
									<div className="mt-2 p-3 bg-gray-800/50 rounded-lg border border-gray-700">
										<p className="text-xs text-gray-300 mb-1">Bidding Duration:</p>
										{(() => {
											const auctionEndDate = new Date(`${eventData.closingDate}T${eventData.closingTime}`);
											const now = new Date();
											const durationInSeconds = Math.floor((auctionEndDate.getTime() - now.getTime()) / 1000);
											const durationInBlocks = Math.floor(durationInSeconds / 2);
											const durationInMinutes = Math.floor(durationInBlocks / 30);
											const durationInHours = Math.floor(durationInMinutes / 60);
											
											if (durationInSeconds < 0) {
												return <p className="text-red-400 text-sm">⚠️ Closing time is in the past</p>;
											} else if (durationInBlocks > 43200) {
												return <p className="text-red-400 text-sm">❌ Duration exceeds 24 hours limit</p>;
											} else {
												return (
													<p className="text-green-400 text-sm">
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
								placeholder="Starting bid price in AVAX"
								value={eventData.floorPrice}
								onChange={(e) => updateEventData("floorPrice", e.target.value)}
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
							<div className="space-y-1 md:space-y-2">
								<p className="text-xs text-gray-400 uppercase tracking-wider">
									STEP {stepNumber} OF 2
								</p>
								<h2 className="text-xl md:text-2xl font-semibold text-white">Looks okay?</h2>
							</div>
							<Button
								variant="ghost"
								size="icon"
								onClick={handlePrevStep}
								className="text-gray-400 hover:text-white p-2 md:p-3">
								<ArrowLeft className="h-4 w-4 md:h-5 md:w-5" />
							</Button>
						</div>

						<TrendingCard
							profileImage={twitterData?.profileImageUrl || "/assets/home-page/person.png"}
							name={twitterData?.displayName || "User"}
							username={twitterData?.username || "username"}
							eventTitle={eventData.eventName || "NFT Collection"}
							eventDate={eventData.dateOfEvent || "2024-06-15"}
							eventTime={`${eventData.startTime} - ${eventData.endTime}`}
							floorPrice={eventData.floorPrice + " AVAX"}
							currentBid="0.00 AVAX"
						/>

						<div className="text-center space-y-2">
							<p className="text-xs text-gray-400">Published to</p>
							<p className="text-gray-300 text-sm md:text-base">{eventData.generatedLink}</p>
						</div>

						{/* Para Wallet Test Buttons */}
						<div className="mb-4 space-y-3">
							<FormButton
								variant="outline"
								onClick={handleTestMessageSigning}
								className="w-full h-10 text-sm font-medium border-green-500 text-green-500 hover:bg-green-500 hover:text-black">
								✍️ Test Message Signing (No Gas Required)
							</FormButton>
							
							<FormButton
								variant="outline"
								onClick={handleTestAvaxTransfer}
								className="w-full h-10 text-sm font-medium border-blue-500 text-blue-500 hover:bg-blue-500 hover:text-black">
								💰 Test AVAX Transfer (Real Transaction)
							</FormButton>
							
							<FormButton
								variant="outline"
								onClick={handleTestParaWallet}
								className="w-full h-10 text-sm font-medium border-yellow-500 text-yellow-500 hover:bg-yellow-500 hover:text-black">
								🧪 Test All Contract Functions (8 Tests)
							</FormButton>
						</div>

						<div className="flex flex-col md:flex-row space-y-3 md:space-y-0 md:space-x-3">
							<FormButton
								variant="outline"
								onClick={handleStartOver}
								className="flex-1 h-12 md:h-14 text-sm md:text-base font-medium">
								No, start over
							</FormButton>
							<FormButton 
								onClick={handleNextStep} 
								className="flex-1 h-12 md:h-14 text-sm md:text-base font-medium">
								Yes, make it live!
							</FormButton>
						</div>
					</div>
				);

			case "loading":
				return (
					<div className="p-4 md:p-8 text-center space-y-4 md:space-y-6">
						<div className="space-y-3 md:space-y-2">
							<div className="flex justify-center">
								{progressStage === "Complete" ? (
									<motion.div
										initial={{ scale: 0 }}
										animate={{ scale: 1 }}
										transition={{ duration: 0.5, ease: "easeOut" }}
										className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center"
									>
										<svg
											className="w-10 h-10 text-white"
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
								<Image
										src="/assets/loading_hour.gif"
									alt="Loading"
										width={170}
									height={80}
										className=" w-80px h-50px"
										priority={true}
								/>
								)}
							</div>
							<h2 className="text-xl md:text-2xl font-semibold text-white animate-pulse">
								{progressStage === "Complete" ? "Auction Created!" : "Creating Auction"}
							</h2>
							<p className="text-gray-400 text-sm md:text-base pb-3">{progressStage || "Broadcasting transaction to Avalanche"}</p>
							<p className="text-xs md:text-sm text-gray-500 pt-0 ">
								{progressDetails || "This may take a few moments..."}
								{redirectCountdown > 0 && (
									<span className="block mt-2 text-yellow-400 font-medium">
										Redirecting to dashboard in {redirectCountdown} second{redirectCountdown !== 1 ? 's' : ''}...
									</span>
								)}
							</p>
							
							{/* Dynamic Progress Bar */}
							<div className="mt-4 space-y-3">
								<div className="w-full bg-gray-700 rounded-full h-2">
									<motion.div 
										className="bg-gradient-to-r from-yellow-500 to-green-500 h-2 rounded-full shadow-lg"
										initial={{ width: "0%" }}
										animate={{ width: `${progressPercentage}%` }}
										transition={{ duration: 0.5, ease: "easeOut" }}
									/>
								</div>
								<div className="flex justify-between items-center text-xs text-gray-400">
									<span className="font-medium">{progressStage || "Processing..."}</span>
									<span className="font-bold text-yellow-400">{progressPercentage}%</span>
								</div>
								
								{/* Progress Stages Indicator */}
								<div className="flex justify-center space-x-2 mt-2">
									{['Validation', 'Data Preparation', 'Transaction Preparation', 'Transaction Signing', 'Transaction Broadcasting', 'Backend Recording', 'Complete'].map((stage, index) => {
										const stagePercentage = (index + 1) * 14.28; // 100/7 stages
										const isActive = progressPercentage >= stagePercentage - 14.28;
										const isCurrent = progressStage === stage;
										
										return (
											<div
												key={stage}
												className={`w-2 h-2 rounded-full transition-all duration-300 ${
													isCurrent 
														? 'bg-yellow-400 scale-125 shadow-lg' 
														: isActive 
															? 'bg-green-400' 
															: 'bg-gray-600'
												}`}
												title={stage}
											/>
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
			<div className="font-sans bg-[var(--srf-l2,hsla(0,0%,11%,0.9))] border border-light w-full max-w-[600px] mx-auto rounded-3xl p-0 max-h-[80vh] md:max-h-[80vh] overflow-y-auto no-scrollbar">
				{renderModalContent()}
			</div>
		</div>
	);
}
