#!/usr/bin/env node

/**
 * WebSocket Health Check Script
 * 
 * This script checks the health of WebSocket connections and reports metrics.
 * Run this periodically to monitor WebSocket status in production.
 * 
 * Usage:
 *   node scripts/check-websocket-health.js
 *   node scripts/check-websocket-health.js --json
 *   node scripts/check-websocket-health.js --alert
 */

const https = require('https');
const http = require('http');

// Configuration
const CONFIG = {
  // WebSocket URLs to test
  wsUrls: [
    process.env.NEXT_PUBLIC_AVALANCHE_WS_URL,
    process.env.NEXT_PUBLIC_FUJI_WS_URL,
  ].filter(Boolean),
  
  // HTTP URLs for fallback testing
  httpUrls: [
    process.env.NEXT_PUBLIC_AVALANCHE_RPC_URL,
    process.env.NEXT_PUBLIC_FUJI_RPC_URL,
  ].filter(Boolean),
  
  // Thresholds
  thresholds: {
    connectionTime: 1000, // ms
    responseTime: 2000, // ms
  },
  
  // Alert webhook (optional)
  alertWebhook: process.env.ALERT_WEBHOOK_URL,
};

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
};

// Results storage
const results = {
  timestamp: new Date().toISOString(),
  websocket: {
    available: false,
    urls: [],
    errors: [],
  },
  http: {
    available: false,
    urls: [],
    errors: [],
  },
  overall: {
    healthy: false,
    warnings: [],
    errors: [],
  },
};

/**
 * Log with color
 */
function log(message, color = 'reset') {
  if (process.argv.includes('--json')) return;
  console.log(`${colors[color]}${message}${colors.reset}`);
}

/**
 * Test WebSocket URL
 */
async function testWebSocketUrl(url) {
  return new Promise((resolve) => {
    const startTime = Date.now();
    
    try {
      // Parse WebSocket URL
      const wsUrl = new URL(url);
      const isSecure = wsUrl.protocol === 'wss:';
      const port = wsUrl.port || (isSecure ? 443 : 80);
      
      // Create HTTP request to test connectivity
      const protocol = isSecure ? https : http;
      const options = {
        hostname: wsUrl.hostname,
        port: port,
        path: wsUrl.pathname + wsUrl.search,
        method: 'GET',
        timeout: CONFIG.thresholds.connectionTime,
      };
      
      const req = protocol.request(options, (res) => {
        const duration = Date.now() - startTime;
        
        // WebSocket endpoints typically return 400 or 426 for HTTP requests
        // This is actually a good sign - it means the endpoint exists
        if (res.statusCode === 400 || res.statusCode === 426) {
          resolve({
            url,
            available: true,
            duration,
            status: 'healthy',
            message: 'WebSocket endpoint responding',
          });
        } else {
          resolve({
            url,
            available: true,
            duration,
            status: 'warning',
            message: `Unexpected status code: ${res.statusCode}`,
          });
        }
      });
      
      req.on('error', (error) => {
        resolve({
          url,
          available: false,
          duration: Date.now() - startTime,
          status: 'error',
          message: error.message,
        });
      });
      
      req.on('timeout', () => {
        req.destroy();
        resolve({
          url,
          available: false,
          duration: Date.now() - startTime,
          status: 'error',
          message: 'Connection timeout',
        });
      });
      
      req.end();
    } catch (error) {
      resolve({
        url,
        available: false,
        duration: Date.now() - startTime,
        status: 'error',
        message: error.message,
      });
    }
  });
}

/**
 * Test HTTP URL
 */
async function testHttpUrl(url) {
  return new Promise((resolve) => {
    const startTime = Date.now();
    
    try {
      const httpUrl = new URL(url);
      const isSecure = httpUrl.protocol === 'https:';
      const protocol = isSecure ? https : http;
      
      // Make a simple JSON-RPC request
      const postData = JSON.stringify({
        jsonrpc: '2.0',
        method: 'eth_blockNumber',
        params: [],
        id: 1,
      });
      
      const options = {
        hostname: httpUrl.hostname,
        port: httpUrl.port || (isSecure ? 443 : 80),
        path: httpUrl.pathname + httpUrl.search,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(postData),
        },
        timeout: CONFIG.thresholds.responseTime,
      };
      
      const req = protocol.request(options, (res) => {
        let data = '';
        
        res.on('data', (chunk) => {
          data += chunk;
        });
        
        res.on('end', () => {
          const duration = Date.now() - startTime;
          
          try {
            const response = JSON.parse(data);
            if (response.result) {
              resolve({
                url,
                available: true,
                duration,
                status: 'healthy',
                message: 'HTTP RPC responding',
                blockNumber: parseInt(response.result, 16),
              });
            } else {
              resolve({
                url,
                available: false,
                duration,
                status: 'error',
                message: 'Invalid response',
              });
            }
          } catch (error) {
            resolve({
              url,
              available: false,
              duration,
              status: 'error',
              message: 'Failed to parse response',
            });
          }
        });
      });
      
      req.on('error', (error) => {
        resolve({
          url,
          available: false,
          duration: Date.now() - startTime,
          status: 'error',
          message: error.message,
        });
      });
      
      req.on('timeout', () => {
        req.destroy();
        resolve({
          url,
          available: false,
          duration: Date.now() - startTime,
          status: 'error',
          message: 'Request timeout',
        });
      });
      
      req.write(postData);
      req.end();
    } catch (error) {
      resolve({
        url,
        available: false,
        duration: Date.now() - startTime,
        status: 'error',
        message: error.message,
      });
    }
  });
}

/**
 * Send alert
 */
async function sendAlert(message) {
  if (!CONFIG.alertWebhook) return;
  
  try {
    const webhookUrl = new URL(CONFIG.alertWebhook);
    const isSecure = webhookUrl.protocol === 'https:';
    const protocol = isSecure ? https : http;
    
    const postData = JSON.stringify({
      text: message,
      timestamp: new Date().toISOString(),
      results: results,
    });
    
    const options = {
      hostname: webhookUrl.hostname,
      port: webhookUrl.port || (isSecure ? 443 : 80),
      path: webhookUrl.pathname + webhookUrl.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData),
      },
    };
    
    const req = protocol.request(options);
    req.write(postData);
    req.end();
  } catch (error) {
    log(`Failed to send alert: ${error.message}`, 'red');
  }
}

/**
 * Main health check
 */
async function checkHealth() {
  log('============================================================================', 'blue');
  log('WebSocket Health Check', 'blue');
  log('============================================================================', 'blue');
  log('');
  
  // Check WebSocket URLs
  if (CONFIG.wsUrls.length > 0) {
    log('Checking WebSocket URLs...', 'blue');
    
    for (const url of CONFIG.wsUrls) {
      const result = await testWebSocketUrl(url);
      results.websocket.urls.push(result);
      
      const statusColor = result.status === 'healthy' ? 'green' : 
                         result.status === 'warning' ? 'yellow' : 'red';
      
      log(`  ${result.url}`, 'reset');
      log(`    Status: ${result.status}`, statusColor);
      log(`    Duration: ${result.duration}ms`, 'reset');
      log(`    Message: ${result.message}`, 'reset');
      
      if (result.available) {
        results.websocket.available = true;
      } else {
        results.websocket.errors.push(result.message);
      }
      
      // Check duration threshold
      if (result.duration > CONFIG.thresholds.connectionTime) {
        results.overall.warnings.push(
          `WebSocket connection time (${result.duration}ms) exceeds threshold (${CONFIG.thresholds.connectionTime}ms)`
        );
      }
    }
    log('');
  } else {
    log('No WebSocket URLs configured', 'yellow');
    log('');
  }
  
  // Check HTTP URLs
  if (CONFIG.httpUrls.length > 0) {
    log('Checking HTTP RPC URLs...', 'blue');
    
    for (const url of CONFIG.httpUrls) {
      const result = await testHttpUrl(url);
      results.http.urls.push(result);
      
      const statusColor = result.status === 'healthy' ? 'green' : 
                         result.status === 'warning' ? 'yellow' : 'red';
      
      log(`  ${result.url}`, 'reset');
      log(`    Status: ${result.status}`, statusColor);
      log(`    Duration: ${result.duration}ms`, 'reset');
      log(`    Message: ${result.message}`, 'reset');
      if (result.blockNumber) {
        log(`    Block Number: ${result.blockNumber}`, 'reset');
      }
      
      if (result.available) {
        results.http.available = true;
      } else {
        results.http.errors.push(result.message);
      }
      
      // Check duration threshold
      if (result.duration > CONFIG.thresholds.responseTime) {
        results.overall.warnings.push(
          `HTTP response time (${result.duration}ms) exceeds threshold (${CONFIG.thresholds.responseTime}ms)`
        );
      }
    }
    log('');
  } else {
    log('No HTTP URLs configured', 'yellow');
    log('');
  }
  
  // Overall health assessment
  log('============================================================================', 'blue');
  log('Overall Health', 'blue');
  log('============================================================================', 'blue');
  
  // Determine overall health
  if (results.websocket.available || results.http.available) {
    results.overall.healthy = true;
    log('Status: HEALTHY', 'green');
    
    if (results.websocket.available && results.http.available) {
      log('WebSocket: Available', 'green');
      log('HTTP Fallback: Available', 'green');
    } else if (results.websocket.available) {
      log('WebSocket: Available', 'green');
      log('HTTP Fallback: Not Available', 'yellow');
      results.overall.warnings.push('HTTP fallback not available');
    } else {
      log('WebSocket: Not Available', 'yellow');
      log('HTTP Fallback: Available', 'green');
      results.overall.warnings.push('WebSocket not available, using HTTP fallback');
    }
  } else {
    results.overall.healthy = false;
    log('Status: UNHEALTHY', 'red');
    log('WebSocket: Not Available', 'red');
    log('HTTP Fallback: Not Available', 'red');
    results.overall.errors.push('No connectivity available');
  }
  
  // Display warnings
  if (results.overall.warnings.length > 0) {
    log('');
    log('Warnings:', 'yellow');
    results.overall.warnings.forEach(warning => {
      log(`  - ${warning}`, 'yellow');
    });
  }
  
  // Display errors
  if (results.overall.errors.length > 0) {
    log('');
    log('Errors:', 'red');
    results.overall.errors.forEach(error => {
      log(`  - ${error}`, 'red');
    });
  }
  
  log('');
  log('============================================================================', 'blue');
  
  // Output JSON if requested
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(results, null, 2));
  }
  
  // Send alert if requested and unhealthy
  if (process.argv.includes('--alert') && !results.overall.healthy) {
    await sendAlert('🚨 WebSocket Health Check Failed');
  }
  
  // Exit with appropriate code
  process.exit(results.overall.healthy ? 0 : 1);
}

// Run health check
checkHealth().catch((error) => {
  log(`Health check failed: ${error.message}`, 'red');
  process.exit(1);
});
