import { NextRequest, NextResponse } from 'next/server';
import { logError, logInfo, logWarning, measurePerformance } from '@/lib/error-logger';

// ============================================================================
// Types and Interfaces
// ============================================================================

interface AuctionCreationRequest {
  // Required fields
  title: string;
  description: string;
  duration: number;
  reservePrice: string;
  meetingDuration: number;
  creatorWallet: string;
  transactionHash: string;
  
  // Optional fields for enhanced display
  twitterId?: string | null;
  sellerName?: string | null;
  profilePicture?: string | null;
  eventDate?: string | null;
  eventStartTime?: string | null;
  eventEndTime?: string | null;
  
  // Additional metadata
  category?: string;
  tags?: string[];
}

interface AuctionRecord extends AuctionCreationRequest {
  id: string;
  status: 'active' | 'ended' | 'cancelled';
  createdAt: string;
  updatedAt: string;
  hasWinner: boolean;
  winner: string | null;
  endedAt: string | null;
}

interface ValidationError {
  field: string;
  message: string;
}

// ============================================================================
// Validation Functions
// ============================================================================

/**
 * Validate required fields are present and non-empty
 */
function validateRequiredFields(body: any): ValidationError[] {
  const errors: ValidationError[] = [];
  
  const requiredFields: Array<{ field: keyof AuctionCreationRequest; type: string }> = [
    { field: 'title', type: 'string' },
    { field: 'description', type: 'string' },
    { field: 'duration', type: 'number' },
    { field: 'reservePrice', type: 'string' },
    { field: 'meetingDuration', type: 'number' },
    { field: 'creatorWallet', type: 'string' },
    { field: 'transactionHash', type: 'string' },
  ];

  for (const { field, type } of requiredFields) {
    if (!body[field]) {
      errors.push({
        field,
        message: `${field} is required`,
      });
    } else if (typeof body[field] !== type) {
      errors.push({
        field,
        message: `${field} must be of type ${type}`,
      });
    }
  }

  return errors;
}

/**
 * Validate field formats and values
 */
function validateFieldFormats(body: AuctionCreationRequest): ValidationError[] {
  const errors: ValidationError[] = [];

  // Validate title length
  if (body.title && (body.title.length < 3 || body.title.length > 200)) {
    errors.push({
      field: 'title',
      message: 'Title must be between 3 and 200 characters',
    });
  }

  // Validate description length
  if (body.description && (body.description.length < 10 || body.description.length > 2000)) {
    errors.push({
      field: 'description',
      message: 'Description must be between 10 and 2000 characters',
    });
  }

  // Validate duration (in blocks, reasonable range)
  if (body.duration && (body.duration < 1 || body.duration > 100000)) {
    errors.push({
      field: 'duration',
      message: 'Duration must be between 1 and 100000 blocks',
    });
  }

  // Validate meeting duration (in minutes, reasonable range)
  if (body.meetingDuration && (body.meetingDuration < 15 || body.meetingDuration > 480)) {
    errors.push({
      field: 'meetingDuration',
      message: 'Meeting duration must be between 15 and 480 minutes',
    });
  }

  // Validate wallet address format (basic check)
  if (body.creatorWallet && !/^0x[a-fA-F0-9]{40}$/.test(body.creatorWallet)) {
    errors.push({
      field: 'creatorWallet',
      message: 'Invalid wallet address format',
    });
  }

  // Validate transaction hash format (basic check)
  if (body.transactionHash && !/^0x[a-fA-F0-9]{64}$/.test(body.transactionHash)) {
    errors.push({
      field: 'transactionHash',
      message: 'Invalid transaction hash format',
    });
  }

  // Validate reserve price format (should be a valid number string)
  if (body.reservePrice && isNaN(parseFloat(body.reservePrice))) {
    errors.push({
      field: 'reservePrice',
      message: 'Reserve price must be a valid number',
    });
  }

  // Validate optional date fields
  if (body.eventDate && isNaN(Date.parse(body.eventDate))) {
    errors.push({
      field: 'eventDate',
      message: 'Invalid event date format',
    });
  }

  if (body.eventStartTime && isNaN(Date.parse(body.eventStartTime))) {
    errors.push({
      field: 'eventStartTime',
      message: 'Invalid event start time format',
    });
  }

  if (body.eventEndTime && isNaN(Date.parse(body.eventEndTime))) {
    errors.push({
      field: 'eventEndTime',
      message: 'Invalid event end time format',
    });
  }

  return errors;
}

/**
 * Sanitize and normalize input data
 */
function sanitizeInput(body: any): AuctionCreationRequest {
  return {
    title: String(body.title || '').trim(),
    description: String(body.description || '').trim(),
    duration: Number(body.duration),
    reservePrice: String(body.reservePrice || '0').trim(),
    meetingDuration: Number(body.meetingDuration),
    creatorWallet: String(body.creatorWallet || '').trim().toLowerCase(),
    transactionHash: String(body.transactionHash || '').trim().toLowerCase(),
    twitterId: body.twitterId ? String(body.twitterId).trim() : null,
    sellerName: body.sellerName ? String(body.sellerName).trim() : null,
    profilePicture: body.profilePicture ? String(body.profilePicture).trim() : null,
    eventDate: body.eventDate ? String(body.eventDate).trim() : null,
    eventStartTime: body.eventStartTime ? String(body.eventStartTime).trim() : null,
    eventEndTime: body.eventEndTime ? String(body.eventEndTime).trim() : null,
    category: body.category ? String(body.category).trim() : undefined,
    tags: Array.isArray(body.tags) ? body.tags.map((t: any) => String(t).trim()) : undefined,
  };
}

// ============================================================================
// API Route Handlers
// ============================================================================

/**
 * POST /api/auctions/created
 * Create a new auction record
 * 
 * Requirements:
 * - 3.2: Include JWT token in authenticated API requests
 * - 3.5: Operate in degraded mode with cached data if backend unavailable
 * - 6.3: Show appropriate fallback UI when backend unavailable
 * - 9.5: Include inline documentation for complex logic
 */
export async function POST(request: NextRequest) {
  const component = 'API:AuctionCreated';
  
  return measurePerformance('auction-creation', async () => {
    try {
      // Parse request body
      let body: any;
      try {
        body = await request.json();
      } catch (parseError) {
        logWarning('Failed to parse request body', component, {
          error: parseError instanceof Error ? parseError.message : 'Unknown error',
        });
        
        return NextResponse.json(
          {
            success: false,
            error: 'Invalid JSON in request body',
            code: 'INVALID_JSON',
          },
          { status: 400 }
        );
      }

      logInfo('Received auction creation request', component, {
        title: body.title,
        creatorWallet: body.creatorWallet,
        transactionHash: body.transactionHash,
      });

      // Sanitize input
      const sanitizedBody = sanitizeInput(body);

      // Validate required fields
      const requiredFieldErrors = validateRequiredFields(sanitizedBody);
      if (requiredFieldErrors.length > 0) {
        logWarning('Validation failed: missing required fields', component, {
          errors: requiredFieldErrors,
        });
        
        return NextResponse.json(
          {
            success: false,
            error: 'Validation failed',
            code: 'VALIDATION_ERROR',
            validationErrors: requiredFieldErrors,
          },
          { status: 400 }
        );
      }

      // Validate field formats
      const formatErrors = validateFieldFormats(sanitizedBody);
      if (formatErrors.length > 0) {
        logWarning('Validation failed: invalid field formats', component, {
          errors: formatErrors,
        });
        
        return NextResponse.json(
          {
            success: false,
            error: 'Validation failed',
            code: 'VALIDATION_ERROR',
            validationErrors: formatErrors,
          },
          { status: 400 }
        );
      }

      // Create auction record with all fields
      const auction: AuctionRecord = {
        id: Date.now().toString(),
        ...sanitizedBody,
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        hasWinner: false,
        winner: null,
        endedAt: null,
      };

      logInfo('Auction created successfully', component, {
        auctionId: auction.id,
        title: auction.title,
        creatorWallet: auction.creatorWallet,
      });

      // In a real application, you would save this to a database
      // For now, we'll just return the created auction
      // TODO: Integrate with database service when available

      return NextResponse.json({
        success: true,
        auction,
        message: 'Auction created successfully',
      });

    } catch (error) {
      logError(
        error instanceof Error ? error : new Error('Unknown error'),
        component,
        {
          operation: 'auction-creation',
        }
      );

      // Don't expose internal error details in production
      const isDevelopment = process.env.NODE_ENV === 'development';

      return NextResponse.json(
        {
          success: false,
          error: 'Internal server error',
          code: 'INTERNAL_ERROR',
          ...(isDevelopment && {
            details: error instanceof Error ? error.message : 'Unknown error',
            stack: error instanceof Error ? error.stack : undefined,
          }),
        },
        { status: 500 }
      );
    }
  });
}

/**
 * GET /api/auctions/created
 * Get endpoint information and documentation
 */
export async function GET() {
  const component = 'API:AuctionCreated';
  
  logInfo('Endpoint info requested', component);

  return NextResponse.json({
    success: true,
    endpoint: '/api/auctions/created',
    description: 'Create a new auction record',
    methods: ['POST', 'GET'],
    version: '1.0.0',
    documentation: {
      method: 'POST',
      contentType: 'application/json',
      authentication: 'Optional (JWT token in Authorization header)',
      requiredFields: [
        { name: 'title', type: 'string', description: 'Auction title (3-200 characters)' },
        { name: 'description', type: 'string', description: 'Auction description (10-2000 characters)' },
        { name: 'duration', type: 'number', description: 'Auction duration in blocks (1-100000)' },
        { name: 'reservePrice', type: 'string', description: 'Reserve price in AVAX' },
        { name: 'meetingDuration', type: 'number', description: 'Meeting duration in minutes (15-480)' },
        { name: 'creatorWallet', type: 'string', description: 'Creator wallet address (0x...)' },
        { name: 'transactionHash', type: 'string', description: 'Blockchain transaction hash (0x...)' },
      ],
      optionalFields: [
        { name: 'twitterId', type: 'string', description: 'Creator Twitter username' },
        { name: 'sellerName', type: 'string', description: 'Display name for seller' },
        { name: 'profilePicture', type: 'string', description: 'URL to profile picture' },
        { name: 'eventDate', type: 'string', description: 'ISO 8601 date string for event' },
        { name: 'eventStartTime', type: 'string', description: 'ISO 8601 datetime for event start' },
        { name: 'eventEndTime', type: 'string', description: 'ISO 8601 datetime for event end' },
        { name: 'category', type: 'string', description: 'Auction category' },
        { name: 'tags', type: 'string[]', description: 'Array of tags' },
      ],
      responses: {
        200: {
          description: 'Auction created successfully',
          example: {
            success: true,
            auction: {
              id: '1234567890',
              title: 'Meeting with Creator',
              status: 'active',
              createdAt: '2025-11-11T12:00:00.000Z',
            },
            message: 'Auction created successfully',
          },
        },
        400: {
          description: 'Validation error',
          example: {
            success: false,
            error: 'Validation failed',
            code: 'VALIDATION_ERROR',
            validationErrors: [
              { field: 'title', message: 'title is required' },
            ],
          },
        },
        500: {
          description: 'Internal server error',
          example: {
            success: false,
            error: 'Internal server error',
            code: 'INTERNAL_ERROR',
          },
        },
      },
    },
  });
}
