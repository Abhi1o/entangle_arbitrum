import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    console.log('🔄 Received auction creation request:', body);

    // Validate required fields
    const requiredFields = ['title', 'description', 'duration', 'reservePrice', 'meetingDuration', 'creatorWallet', 'transactionHash'];
    const missingFields = requiredFields.filter(field => !body[field]);

    if (missingFields.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `Missing required fields: ${missingFields.join(', ')}`
        },
        { status: 400 }
      );
    }

    // Create auction record with all fields
    const auction = {
      id: Date.now().toString(),
      title: body.title,
      description: body.description,
      duration: body.duration,
      reservePrice: body.reservePrice,
      meetingDuration: body.meetingDuration,
      creatorWallet: body.creatorWallet,
      transactionHash: body.transactionHash,
      // NEW: Additional fields for complete auction data
      twitterId: body.twitterId || null,
      sellerName: body.sellerName || null,
      profilePicture: body.profilePicture || null,
      eventDate: body.eventDate || null,
      eventStartTime: body.eventStartTime || null,
      eventEndTime: body.eventEndTime || null,
      // Status fields
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    console.log('✅ Auction created successfully:', auction);

    // In a real application, you would save this to a database
    // For now, we'll just return the created auction

    return NextResponse.json({
      success: true,
      auction,
      message: 'Auction created successfully'
    });

  } catch (error) {
    console.error('❌ Error creating auction:', error);

    return NextResponse.json(
      {
        success: false,
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    success: true,
    message: 'Auction creation endpoint is available',
    method: 'POST',
    requiredFields: ['title', 'description', 'duration', 'reservePrice', 'meetingDuration', 'creatorWallet', 'transactionHash'],
    optionalFields: ['twitterId', 'sellerName', 'profilePicture', 'eventDate', 'eventStartTime', 'eventEndTime']
  });
}
