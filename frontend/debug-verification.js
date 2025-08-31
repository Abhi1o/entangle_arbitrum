// Debug script to trigger verification token
// Run this in browser console when logged in

async function debugVerificationToken() {
  console.log('🔍 Starting verification token debug...');
  
  // Check if Para client is available
  if (!window.para) {
    console.error('❌ Para client not found on window.para');
    return;
  }
  
  try {
    console.log('✅ Para client found, getting verification token...');
    
    // Get verification token directly
    const verificationToken = await window.para.getVerificationToken();
    
    console.log('=== PARA VERIFICATION TOKEN DEBUG ===');
    console.log('Verification Token:', verificationToken);
    console.log('Token Type:', typeof verificationToken);
    console.log('Token Length:', verificationToken?.length || 'N/A');
    console.log('===================================');
    
    // Optional: Send to backend endpoint
    const backendUrl = 'http://localhost:3001'; // Update if different
    console.log('🚀 Sending to backend...');
    
    const response = await fetch(`${backendUrl}/api/auth/verify-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ verificationToken }),
    });
    
    const result = await response.json();
    console.log('📨 Backend Response:', result);
    
  } catch (error) {
    console.error('❌ Verification token debug failed:', error);
  }
}

// Auto-run if Para is available, otherwise wait
if (window.para) {
  debugVerificationToken();
} else {
  console.log('⏳ Waiting for Para client to load...');
  // Check every 500ms for Para client
  const checkInterval = setInterval(() => {
    if (window.para) {
      clearInterval(checkInterval);
      debugVerificationToken();
    }
  }, 500);
  
  // Stop checking after 10 seconds
  setTimeout(() => {
    clearInterval(checkInterval);
    console.log('⏰ Timeout: Para client not found after 10 seconds');
  }, 10000);
}

