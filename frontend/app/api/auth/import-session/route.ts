import { NextRequest, NextResponse } from 'next/server';

/**
 * Session Import API Route
 * Handles authentication using Para session import
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { session } = body;

    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Missing session data' },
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
    const response = await fetch(`${backendUrl}/api/auth/import-session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ session }),
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { success: false, error: data.error || 'Session import failed' },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error('Session import error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
