import { NextRequest, NextResponse } from 'next/server';

/**
 * Para Authentication API Route
 * Handles authentication using Para verification token
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { verificationToken, walletAddress } = body;

    if (!verificationToken || !walletAddress) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Get backend URL from environment
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL;
    
    if (!backendUrl) {
      console.error('NEXT_PUBLIC_BACKEND_URL is not configured');
      return NextResponse.json(
        { success: false, error: 'Backend service not configured' },
        { status: 500 }
      );
    }

    // Forward the request to the backend
    const response = await fetch(`${backendUrl}/api/auth/para-auth`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ verificationToken, walletAddress }),
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { success: false, error: data.error || 'Authentication failed' },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('Para auth error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
