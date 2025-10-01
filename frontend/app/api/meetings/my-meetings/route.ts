import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    console.log('🔄 Fetching user meetings...');
    
    // In a real application, you would fetch from a database based on user authentication
    // For now, we'll return an empty array
    const meetings = [];
    
    console.log('✅ User meetings fetched:', meetings.length);
    
    return NextResponse.json({
      success: true,
      meetings,
      count: meetings.length
    });
    
  } catch (error) {
    console.error('❌ Error fetching user meetings:', error);
    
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
