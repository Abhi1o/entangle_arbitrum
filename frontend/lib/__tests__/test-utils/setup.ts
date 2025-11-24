/**
 * Vitest Setup File
 * 
 * Global test setup and configuration
 */

import { vi } from 'vitest';
import '@testing-library/jest-dom/vitest';

// Mock environment variables for testing
process.env.NEXT_PUBLIC_PARA_API_KEY = 'test-api-key';
process.env.NEXT_PUBLIC_BACKEND_URL = 'https://test-backend.example.com';
process.env.NEXT_PUBLIC_AVALANCHE_RPC_URL = 'https://api.avax.network/ext/bc/C/rpc';
process.env.NEXT_PUBLIC_FUJI_RPC_URL = 'https://api.avax-test.network/ext/bc/C/rpc';
process.env.NEXT_PUBLIC_BETA_CONTRACT_ADDRESS = '0x1234567890123456789012345678901234567890';
process.env.NEXT_PUBLIC_BETA_POOL_MANAGER = '0x1234567890123456789012345678901234567891';
process.env.NEXT_PUBLIC_NFT_CONTRACT_ADDRESS = '0x1234567890123456789012345678901234567892';
process.env.NEXT_PUBLIC_SEAPORT_ADDRESS = '0x00000000000000ADc04C56Bf30aC9d3c0aAF14dC';
process.env.NEXT_PUBLIC_CONDUIT_CONTROLLER_ADDRESS = '0x00000000F9490004C11Cef243f5400493c00Ad63';
process.env.NEXT_PUBLIC_PLATFORM_FEE_BPS = '250';
process.env.NEXT_PUBLIC_PLATFORM_FEE_RECIPIENT = '0x1234567890123456789012345678901234567893';
process.env.NODE_ENV = 'test';

// Mock error-logger module to avoid circular dependency issues
vi.mock('../../error-logger', () => ({
  ErrorLogger: {
    getInstance: () => ({
      logError: vi.fn(),
      logWarning: vi.fn(),
      logInfo: vi.fn(),
      logPerformance: vi.fn(),
    }),
  },
  PerformanceMonitor: {
    getInstance: () => ({
      startMeasure: vi.fn(),
      endMeasure: vi.fn(),
      recordMetric: vi.fn(),
    }),
  },
  errorLogger: {
    logError: vi.fn(),
    logWarning: vi.fn(),
    logInfo: vi.fn(),
  },
  performanceMonitor: {
    startMeasure: vi.fn(),
    endMeasure: vi.fn(),
    recordMetric: vi.fn(),
  },
  logError: vi.fn(),
  logWarning: vi.fn(),
  logInfo: vi.fn(),
}));
