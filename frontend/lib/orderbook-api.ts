/**
 * Orderbook API Client
 *
 * Client for interacting with the backend orderbook API.
 * Handles all HTTP requests for creating, retrieving, and managing orders.
 */

import axios, { AxiosInstance } from 'axios';
import { logError, logInfo, logWarning } from './error-logger';

// ============================================================================
// CONFIGURATION
// ============================================================================

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5009';

// Create axios instance with base configuration
const api: AxiosInstance = axios.create({
  baseURL: BACKEND_URL,
  timeout: 30000, // 30 seconds
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add JWT token to requests
api.interceptors.request.use((config) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Add response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const errorMessage = error.response?.data?.message || error.message || 'Unknown error';
    logError(
      `API request failed: ${errorMessage}`,
      'OrderbookAPI',
      {
        url: error.config?.url,
        method: error.config?.method,
        status: error.response?.status,
        data: error.response?.data,
      }
    );
    return Promise.reject(error);
  }
);

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface CreateOrderData {
  orderHash: string;
  orderType: 'listing' | 'offer';
  nftContract: string;
  tokenId: string;
  maker: string;
  taker?: string | null;
  paymentToken: string;
  price: string; // Price in wei
  priceDecimal?: string; // Human-readable price
  platformFeeAmount?: string;
  platformFeeRecipient?: string;
  startTime: number; // Unix timestamp in seconds
  endTime: number; // Unix timestamp in seconds
  orderComponents: any; // Seaport OrderComponents
  signature: string; // EIP-712 signature
}

export interface Order {
  orderHash: string;
  orderType: 'listing' | 'offer';
  tokenId: string;
  nftContract: string;
  maker: string;
  taker?: string | null;
  price: string; // Price in wei
  priceDecimal: string; // Human-readable price
  paymentToken: string;
  paymentTokenSymbol?: string;
  expiresAt: string; // ISO timestamp
  timeRemaining?: string; // Human-readable time
  orderComponents: any; // Seaport OrderComponents
  signature: string;
  isActive: boolean;
  isCancelled: boolean;
  isFulfilled: boolean;
  createdAt?: string;
  makerName?: string; // User's name from backend
  platformFeeAmount?: string;
  platformFeeRecipient?: string;
}

export interface FulfillmentData {
  fulfiller: string;
  transactionHash: string;
  blockNumber: number;
  amountPaid?: string;
  platformFeePaid?: string;
}

export interface CancellationData {
  reason?: string;
  transactionHash?: string;
}

export interface GetOffersOptions {
  limit?: number;
  offset?: number;
  sort?: 'price_asc' | 'price_desc' | 'recent';
}

export interface GetMarketplaceOrdersOptions {
  limit?: number;
  offset?: number;
  orderType?: 'listing' | 'offer';
  nftContract?: string;
  sortBy?: 'created_at' | 'price' | 'expires_at';
  sortOrder?: 'ASC' | 'DESC';
}

// ============================================================================
// API FUNCTIONS
// ============================================================================

/**
 * Create a new listing order
 *
 * @param orderData - Order data including signature and order components
 * @returns Created order
 */
export async function createListing(orderData: CreateOrderData): Promise<{ success: boolean; order: Order; message?: string }> {
  try {
    logInfo('Creating listing order', 'OrderbookAPI', { tokenId: orderData.tokenId, price: orderData.priceDecimal });

    const response = await api.post<{ success: boolean; order: Order; message?: string }>(
      '/api/orders/listings/create',
      orderData
    );

    logInfo('Listing created successfully', 'OrderbookAPI', { orderHash: response.data.order.orderHash });
    return response.data;
  } catch (error: any) {
    logError('Failed to create listing', 'OrderbookAPI', { error: error.response?.data || error.message });
    throw new Error(error.response?.data?.message || 'Failed to create listing');
  }
}

/**
 * Create a new offer order
 *
 * @param orderData - Order data including signature and order components
 * @returns Created order
 */
export async function createOffer(orderData: CreateOrderData): Promise<{ success: boolean; order: Order; message?: string }> {
  try {
    logInfo('Creating offer order', 'OrderbookAPI', { tokenId: orderData.tokenId, price: orderData.priceDecimal });

    const response = await api.post<{ success: boolean; order: Order; message?: string }>(
      '/api/orders/offers/create',
      orderData
    );

    logInfo('Offer created successfully', 'OrderbookAPI', { orderHash: response.data.order.orderHash });
    return response.data;
  } catch (error: any) {
    logError('Failed to create offer', 'OrderbookAPI', { error: error.response?.data || error.message });
    throw new Error(error.response?.data?.message || 'Failed to create offer');
  }
}

/**
 * Get active listing for an NFT
 *
 * @param tokenId - NFT token ID
 * @param nftContract - NFT contract address
 * @returns Active listing or null
 */
export async function getListing(tokenId: string, nftContract: string): Promise<Order | null> {
  try {
    logInfo('Fetching listing', 'OrderbookAPI', { tokenId, nftContract });

    const response = await api.get<{ success: boolean; listing: Order | null }>(
      `/api/orders/listings/${tokenId}`,
      { params: { nftContract } }
    );

    return response.data.listing;
  } catch (error: any) {
    if (error.response?.status === 404) {
      return null; // No listing found
    }
    logError('Failed to fetch listing', 'OrderbookAPI', { error: error.response?.data || error.message });
    throw new Error(error.response?.data?.message || 'Failed to fetch listing');
  }
}

/**
 * Get all offers for an NFT
 *
 * @param tokenId - NFT token ID
 * @param nftContract - NFT contract address
 * @param options - Query options (pagination, sorting)
 * @returns List of offers
 */
export async function getOffers(
  tokenId: string,
  nftContract: string,
  options?: GetOffersOptions
): Promise<{ offers: Order[]; total: number }> {
  try {
    logInfo('Fetching offers', 'OrderbookAPI', { tokenId, nftContract, options });

    const response = await api.get<{ success: boolean; offers: Order[]; total: number }>(
      `/api/orders/offers/${tokenId}`,
      { params: { nftContract, ...options } }
    );

    return {
      offers: response.data.offers,
      total: response.data.total,
    };
  } catch (error: any) {
    logError('Failed to fetch offers', 'OrderbookAPI', { error: error.response?.data || error.message });
    throw new Error(error.response?.data?.message || 'Failed to fetch offers');
  }
}

/**
 * Get user's active listings
 *
 * @returns List of user's listings
 */
export async function getUserListings(): Promise<Order[]> {
  try {
    logInfo('Fetching user listings', 'OrderbookAPI');

    const response = await api.get<{ success: boolean; listings: Order[] }>(
      '/api/orders/user/listings'
    );

    return response.data.listings;
  } catch (error: any) {
    logError('Failed to fetch user listings', 'OrderbookAPI', { error: error.response?.data || error.message });
    throw new Error(error.response?.data?.message || 'Failed to fetch user listings');
  }
}

/**
 * Get user's active offers
 *
 * @returns List of user's offers
 */
export async function getUserOffers(): Promise<Order[]> {
  try {
    logInfo('Fetching user offers', 'OrderbookAPI');

    const response = await api.get<{ success: boolean; offers: Order[] }>(
      '/api/orders/user/offers'
    );

    return response.data.offers;
  } catch (error: any) {
    logError('Failed to fetch user offers', 'OrderbookAPI', { error: error.response?.data || error.message });
    throw new Error(error.response?.data?.message || 'Failed to fetch user offers');
  }
}

/**
 * Cancel an order
 *
 * @param orderHash - Order hash to cancel
 * @param cancellationData - Optional cancellation reason and transaction hash
 * @returns Cancelled order
 */
export async function cancelOrder(
  orderHash: string,
  cancellationData?: CancellationData
): Promise<{ success: boolean; order: Order; message?: string }> {
  try {
    logInfo('Cancelling order', 'OrderbookAPI', { orderHash, ...cancellationData });

    const response = await api.delete<{ success: boolean; order: Order; message?: string }>(
      `/api/orders/${orderHash}/cancel`,
      { data: cancellationData }
    );

    logInfo('Order cancelled successfully', 'OrderbookAPI', { orderHash });
    return response.data;
  } catch (error: any) {
    logError('Failed to cancel order', 'OrderbookAPI', { error: error.response?.data || error.message });
    throw new Error(error.response?.data?.message || 'Failed to cancel order');
  }
}

/**
 * Record order fulfillment
 *
 * @param orderHash - Order hash that was fulfilled
 * @param fulfillmentData - Fulfillment details including transaction hash
 * @returns Fulfilled order
 */
export async function fulfillOrder(
  orderHash: string,
  fulfillmentData: FulfillmentData
): Promise<{ success: boolean; order: Order; message?: string }> {
  try {
    logInfo('Recording order fulfillment', 'OrderbookAPI', { orderHash, ...fulfillmentData });

    const response = await api.post<{ success: boolean; order: Order; message?: string }>(
      `/api/orders/${orderHash}/fulfill`,
      fulfillmentData
    );

    logInfo('Order fulfillment recorded', 'OrderbookAPI', { orderHash });
    return response.data;
  } catch (error: any) {
    logError('Failed to record order fulfillment', 'OrderbookAPI', { error: error.response?.data || error.message });
    throw new Error(error.response?.data?.message || 'Failed to record order fulfillment');
  }
}

/**
 * Get marketplace orders
 *
 * @param options - Filter and pagination options
 * @returns List of marketplace orders
 */
export async function getMarketplaceOrders(
  options?: GetMarketplaceOrdersOptions
): Promise<{ orders: Order[]; total: number }> {
  try {
    logInfo('Fetching marketplace orders', 'OrderbookAPI', options);

    const response = await api.get<{ success: boolean; orders: Order[]; total: number }>(
      '/api/orders/marketplace',
      { params: options }
    );

    return {
      orders: response.data.orders,
      total: response.data.total,
    };
  } catch (error: any) {
    logError('Failed to fetch marketplace orders', 'OrderbookAPI', { error: error.response?.data || error.message });
    throw new Error(error.response?.data?.message || 'Failed to fetch marketplace orders');
  }
}

/**
 * Get order by hash
 *
 * @param orderHash - Order hash
 * @returns Order details
 */
export async function getOrderByHash(orderHash: string): Promise<Order | null> {
  try {
    logInfo('Fetching order by hash', 'OrderbookAPI', { orderHash });

    const response = await api.get<{ success: boolean; order: Order | null }>(
      `/api/orders/${orderHash}`
    );

    return response.data.order;
  } catch (error: any) {
    if (error.response?.status === 404) {
      return null; // Order not found
    }
    logError('Failed to fetch order', 'OrderbookAPI', { error: error.response?.data || error.message });
    throw new Error(error.response?.data?.message || 'Failed to fetch order');
  }
}

// ============================================================================
// EXPORTS
// ============================================================================

export default api;
