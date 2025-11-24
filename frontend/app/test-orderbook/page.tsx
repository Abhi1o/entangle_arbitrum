/**
 * Orderbook Integration Test Page
 *
 * Comprehensive test page for all orderbook functionality:
 * - Create listings
 * - Create offers
 * - Fulfill orders
 * - Real-time order sync
 * - View marketplace orders
 */

'use client';

import { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useCreateListing } from '@/hooks/use-create-listing';
import { useCreateOffer } from '@/hooks/use-create-offer';
import { useFulfillOrder } from '@/hooks/use-fulfill-order';
import { useOrderSync } from '@/hooks/use-order-sync';
import { useOrderbook } from '@/hooks/use-orderbook';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, CheckCircle2, XCircle, RefreshCw } from 'lucide-react';

export default function OrderbookTestPage() {
  const { isAuthenticated, walletAddress, authToken } = useAuth();

  // Form states
  const [listingForm, setListingForm] = useState({
    nftContract: process.env.NEXT_PUBLIC_NFT_CONTRACT_ADDRESS || '',
    tokenId: '',
    paymentToken: process.env.NEXT_PUBLIC_BETA_CREATOR_TOKEN || '',
    price: '',
    auctionEndTime: Math.floor(Date.now() / 1000) + 3600, // 1 hour from now
    meetingStartTime: Math.floor(Date.now() / 1000) + 86400, // 24 hours from now
  });

  const [offerForm, setOfferForm] = useState({
    nftContract: process.env.NEXT_PUBLIC_NFT_CONTRACT_ADDRESS || '',
    tokenId: '',
    paymentToken: process.env.NEXT_PUBLIC_BETA_CREATOR_TOKEN || '',
    amount: '',
    expirationDays: 7,
  });

  const [queryForm, setQueryForm] = useState({
    nftContract: process.env.NEXT_PUBLIC_NFT_CONTRACT_ADDRESS || '',
    tokenId: '',
  });

  // Hooks
  const { createListing, isCreating: isCreatingListing, error: listingError } = useCreateListing();
  const { createOffer, isCreating: isCreatingOffer, error: offerError } = useCreateOffer();
  const { fulfillOrder, isFulfilling, error: fulfillError } = useFulfillOrder();
  const {
    isConnected,
    lastEvent,
    lastEventTime,
    eventCount,
    refresh: refreshSync,
  } = useOrderSync({
    authToken: authToken || undefined,
    nftContract: queryForm.nftContract,
    tokenId: queryForm.tokenId,
    subscribeToMarketplace: true,
  });

  const {
    listing,
    offers,
    userListings,
    userOffers,
    marketplaceOrders,
    isLoading: isLoadingOrders,
    error: ordersError,
    fetchListing,
    fetchOffers,
    fetchUserListings,
    fetchUserOffers,
    fetchMarketplaceOrders,
    cancelOrder,
    refresh: refreshOrders,
  } = useOrderbook({
    nftContract: queryForm.nftContract,
    tokenId: queryForm.tokenId,
  });

  // Handlers
  const handleCreateListing = async () => {
    const result = await createListing(listingForm);
    if (result) {
      // Refresh orders after creation
      setTimeout(() => {
        if (queryForm.tokenId && queryForm.nftContract) {
          fetchListing(queryForm.tokenId, queryForm.nftContract);
        }
        fetchUserListings();
      }, 1000);
    }
  };

  const handleCreateOffer = async () => {
    const result = await createOffer(offerForm);
    if (result) {
      // Refresh orders after creation
      setTimeout(() => {
        if (queryForm.tokenId && queryForm.nftContract) {
          fetchOffers(queryForm.tokenId, queryForm.nftContract);
        }
        fetchUserOffers();
      }, 1000);
    }
  };

  const handleFulfillOrder = async (orderHash: string) => {
    const order = [...offers, listing].find((o) => o?.orderHash === orderHash);
    if (order) {
      const result = await fulfillOrder(order);
      if (result) {
        // Refresh orders after fulfillment
        setTimeout(() => {
          refreshOrders();
        }, 2000);
      }
    }
  };

  const handleQueryOrders = async () => {
    if (queryForm.tokenId && queryForm.nftContract) {
      await Promise.all([
        fetchListing(queryForm.tokenId, queryForm.nftContract),
        fetchOffers(queryForm.tokenId, queryForm.nftContract),
      ]);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="container mx-auto p-8">
        <Alert>
          <AlertTitle>Authentication Required</AlertTitle>
          <AlertDescription>Please connect your wallet to test the orderbook integration.</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-8 space-y-8">
      <div className="space-y-2">
        <h1 className="text-4xl font-bold">Orderbook Integration Test</h1>
        <p className="text-muted-foreground">
          Test all orderbook functionality: listings, offers, fulfillment, and real-time sync
        </p>
        <div className="flex items-center gap-4 mt-4">
          <Badge variant={isConnected ? 'default' : 'secondary'}>
            {isConnected ? 'WebSocket Connected' : 'WebSocket Disconnected'}
          </Badge>
          <span className="text-sm text-muted-foreground">Wallet: {walletAddress}</span>
        </div>
      </div>

      {/* Real-time Sync Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Real-time Sync Status</span>
            <Button variant="outline" size="sm" onClick={refreshSync}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1">
              <p className="text-sm font-medium">Orders Created</p>
              <p className="text-2xl font-bold">{eventCount.created}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">Orders Cancelled</p>
              <p className="text-2xl font-bold">{eventCount.cancelled}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium">Orders Fulfilled</p>
              <p className="text-2xl font-bold">{eventCount.fulfilled}</p>
            </div>
          </div>

          {lastEvent && (
            <Alert>
              <AlertTitle>Last Event</AlertTitle>
              <AlertDescription>
                <div className="space-y-1 mt-2">
                  <p>
                    <strong>Type:</strong> {lastEvent.orderType}
                  </p>
                  <p>
                    <strong>Order Hash:</strong> {lastEvent.orderHash.slice(0, 10)}...
                  </p>
                  <p>
                    <strong>Token ID:</strong> {lastEvent.tokenId}
                  </p>
                  <p>
                    <strong>Time:</strong> {lastEventTime ? new Date(lastEventTime).toLocaleString() : 'N/A'}
                  </p>
                </div>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Main Tabs */}
      <Tabs defaultValue="create" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="create">Create Orders</TabsTrigger>
          <TabsTrigger value="query">Query Orders</TabsTrigger>
          <TabsTrigger value="my-orders">My Orders</TabsTrigger>
          <TabsTrigger value="marketplace">Marketplace</TabsTrigger>
        </TabsList>

        {/* Create Orders Tab */}
        <TabsContent value="create" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Create Listing */}
            <Card>
              <CardHeader>
                <CardTitle>Create Listing</CardTitle>
                <CardDescription>List an NFT for sale with creator tokens</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>NFT Contract</Label>
                  <Input
                    value={listingForm.nftContract}
                    onChange={(e) => setListingForm({ ...listingForm, nftContract: e.target.value })}
                    placeholder="0x..."
                  />
                </div>
                <div className="space-y-2">
                  <Label>Token ID</Label>
                  <Input
                    value={listingForm.tokenId}
                    onChange={(e) => setListingForm({ ...listingForm, tokenId: e.target.value })}
                    placeholder="1"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Payment Token</Label>
                  <Input
                    value={listingForm.paymentToken}
                    onChange={(e) => setListingForm({ ...listingForm, paymentToken: e.target.value })}
                    placeholder="0x..."
                  />
                </div>
                <div className="space-y-2">
                  <Label>Price (in tokens)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={listingForm.price}
                    onChange={(e) => setListingForm({ ...listingForm, price: e.target.value })}
                    placeholder="100.5"
                  />
                </div>

                {listingError && (
                  <Alert variant="destructive">
                    <XCircle className="h-4 w-4" />
                    <AlertDescription>{listingError}</AlertDescription>
                  </Alert>
                )}

                <Button onClick={handleCreateListing} disabled={isCreatingListing} className="w-full">
                  {isCreatingListing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Create Listing
                </Button>
              </CardContent>
            </Card>

            {/* Create Offer */}
            <Card>
              <CardHeader>
                <CardTitle>Create Offer</CardTitle>
                <CardDescription>Make an offer on an NFT with creator tokens</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>NFT Contract</Label>
                  <Input
                    value={offerForm.nftContract}
                    onChange={(e) => setOfferForm({ ...offerForm, nftContract: e.target.value })}
                    placeholder="0x..."
                  />
                </div>
                <div className="space-y-2">
                  <Label>Token ID</Label>
                  <Input
                    value={offerForm.tokenId}
                    onChange={(e) => setOfferForm({ ...offerForm, tokenId: e.target.value })}
                    placeholder="1"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Payment Token</Label>
                  <Input
                    value={offerForm.paymentToken}
                    onChange={(e) => setOfferForm({ ...offerForm, paymentToken: e.target.value })}
                    placeholder="0x..."
                  />
                </div>
                <div className="space-y-2">
                  <Label>Offer Amount (in tokens)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={offerForm.amount}
                    onChange={(e) => setOfferForm({ ...offerForm, amount: e.target.value })}
                    placeholder="50.5"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Expiration (days)</Label>
                  <Input
                    type="number"
                    value={offerForm.expirationDays}
                    onChange={(e) => setOfferForm({ ...offerForm, expirationDays: parseInt(e.target.value) })}
                    placeholder="7"
                  />
                </div>

                {offerError && (
                  <Alert variant="destructive">
                    <XCircle className="h-4 w-4" />
                    <AlertDescription>{offerError}</AlertDescription>
                  </Alert>
                )}

                <Button onClick={handleCreateOffer} disabled={isCreatingOffer} className="w-full">
                  {isCreatingOffer && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Create Offer
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Query Orders Tab */}
        <TabsContent value="query" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Query Orders</CardTitle>
              <CardDescription>Search for listings and offers by NFT</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>NFT Contract</Label>
                  <Input
                    value={queryForm.nftContract}
                    onChange={(e) => setQueryForm({ ...queryForm, nftContract: e.target.value })}
                    placeholder="0x..."
                  />
                </div>
                <div className="space-y-2">
                  <Label>Token ID</Label>
                  <Input
                    value={queryForm.tokenId}
                    onChange={(e) => setQueryForm({ ...queryForm, tokenId: e.target.value })}
                    placeholder="1"
                  />
                </div>
              </div>

              <Button onClick={handleQueryOrders} disabled={isLoadingOrders} className="w-full">
                {isLoadingOrders && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Query Orders
              </Button>

              {/* Display Results */}
              {listing && (
                <div className="space-y-2 p-4 border rounded">
                  <h3 className="font-semibold">Active Listing</h3>
                  <p>
                    <strong>Price:</strong> {listing.priceDecimal} tokens
                  </p>
                  <p>
                    <strong>Seller:</strong> {listing.maker.slice(0, 10)}...
                  </p>
                  <p>
                    <strong>Expires:</strong> {new Date(listing.expiresAt).toLocaleString()}
                  </p>
                  <Button onClick={() => handleFulfillOrder(listing.orderHash)} disabled={isFulfilling} size="sm">
                    {isFulfilling && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Buy Now
                  </Button>
                </div>
              )}

              {offers.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-semibold">Active Offers ({offers.length})</h3>
                  {offers.map((offer) => (
                    <div key={offer.orderHash} className="p-4 border rounded space-y-2">
                      <p>
                        <strong>Amount:</strong> {offer.priceDecimal} tokens
                      </p>
                      <p>
                        <strong>Buyer:</strong> {offer.maker.slice(0, 10)}...
                      </p>
                      <p>
                        <strong>Expires:</strong> {new Date(offer.expiresAt).toLocaleString()}
                      </p>
                      <Button onClick={() => handleFulfillOrder(offer.orderHash)} disabled={isFulfilling} size="sm">
                        {isFulfilling && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Accept Offer
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {ordersError && (
                <Alert variant="destructive">
                  <XCircle className="h-4 w-4" />
                  <AlertDescription>{ordersError}</AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* My Orders Tab */}
        <TabsContent value="my-orders" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>My Listings</span>
                  <Button variant="outline" size="sm" onClick={fetchUserListings}>
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {userListings.length === 0 ? (
                  <p className="text-muted-foreground">No active listings</p>
                ) : (
                  <div className="space-y-2">
                    {userListings.map((listing) => (
                      <div key={listing.orderHash} className="p-4 border rounded space-y-2">
                        <p>
                          <strong>Token ID:</strong> {listing.tokenId}
                        </p>
                        <p>
                          <strong>Price:</strong> {listing.priceDecimal} tokens
                        </p>
                        <p>
                          <strong>Status:</strong>{' '}
                          {listing.isActive ? (
                            <Badge variant="default">Active</Badge>
                          ) : listing.isFulfilled ? (
                            <Badge variant="secondary">Fulfilled</Badge>
                          ) : (
                            <Badge variant="outline">Inactive</Badge>
                          )}
                        </p>
                        {listing.isActive && (
                          <Button variant="destructive" size="sm" onClick={() => cancelOrder(listing.orderHash)}>
                            Cancel
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>My Offers</span>
                  <Button variant="outline" size="sm" onClick={fetchUserOffers}>
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {userOffers.length === 0 ? (
                  <p className="text-muted-foreground">No active offers</p>
                ) : (
                  <div className="space-y-2">
                    {userOffers.map((offer) => (
                      <div key={offer.orderHash} className="p-4 border rounded space-y-2">
                        <p>
                          <strong>Token ID:</strong> {offer.tokenId}
                        </p>
                        <p>
                          <strong>Amount:</strong> {offer.priceDecimal} tokens
                        </p>
                        <p>
                          <strong>Status:</strong>{' '}
                          {offer.isActive ? (
                            <Badge variant="default">Active</Badge>
                          ) : offer.isFulfilled ? (
                            <Badge variant="secondary">Fulfilled</Badge>
                          ) : (
                            <Badge variant="outline">Inactive</Badge>
                          )}
                        </p>
                        {offer.isActive && (
                          <Button variant="destructive" size="sm" onClick={() => cancelOrder(offer.orderHash)}>
                            Cancel
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Marketplace Tab */}
        <TabsContent value="marketplace" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>All Marketplace Orders</span>
                <Button variant="outline" size="sm" onClick={() => fetchMarketplaceOrders()}>
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {marketplaceOrders.length === 0 ? (
                <p className="text-muted-foreground">No marketplace orders</p>
              ) : (
                <div className="space-y-2">
                  {marketplaceOrders.slice(0, 10).map((order) => (
                    <div key={order.orderHash} className="p-4 border rounded space-y-2">
                      <div className="flex items-center justify-between">
                        <p>
                          <strong>Type:</strong> <Badge>{order.orderType}</Badge>
                        </p>
                        <p>
                          <strong>Token ID:</strong> {order.tokenId}
                        </p>
                      </div>
                      <p>
                        <strong>Price:</strong> {order.priceDecimal} tokens
                      </p>
                      <p>
                        <strong>Maker:</strong> {order.maker.slice(0, 10)}...
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
