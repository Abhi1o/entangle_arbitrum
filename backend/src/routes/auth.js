const express = require('express');
const axios = require('axios');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');
const { getWeb3Service } = require('../services/Web3Service');

const router = express.Router();

// Para session import endpoint
router.post('/import-session', async (req, res) => {
  try {
    const { session } = req.body;
    
    if (!session) {
      return res.status(400).json({ error: 'Missing session data' });
    }

    // Import session into Para Server SDK
    // Note: This would require the Para Server SDK to be installed
    // For now, we'll validate the session structure and store it
    
    // Parse and validate session data
    let sessionData;
    try {
      sessionData = JSON.parse(session);
    } catch (error) {
      return res.status(400).json({ error: 'Invalid session format' });
    }

    // Extract user information from session
    const userId = sessionData.userId || sessionData.user?.id;
    const walletAddress = sessionData.wallets?.[0]?.address || sessionData.walletAddress;
    
    if (!userId || !walletAddress) {
      return res.status(400).json({ error: 'Invalid session data - missing user or wallet info' });
    }

    // Create or update user in database
    const userQuery = `
      INSERT INTO users (
        wallet_address, para_user_id, email, profile_image
      ) VALUES ($1, $2, $3, $4)
      ON CONFLICT (wallet_address) 
      DO UPDATE SET 
        para_user_id = EXCLUDED.para_user_id,
        updated_at = CURRENT_TIMESTAMP
      RETURNING *
    `;
    
    const userResult = await pool.query(userQuery, [
      walletAddress.toLowerCase(),
      userId,
      sessionData.email || null,
      sessionData.profileImage || null
    ]);
    
    const user = userResult.rows[0];
    
    // Generate JWT token
    const token = jwt.sign({
      userId: user.id,
      walletAddress: user.wallet_address,
      paraUserId: userId,
      role: 'user'
    }, process.env.JWT_SECRET, { expiresIn: '24h' });
    
    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        walletAddress: user.wallet_address,
        paraUserId: userId,
        role: 'user'
      }
    });
    
  } catch (error) {
    console.error('Session import error:', error);
    res.status(500).json({ error: 'Failed to import session' });
  }
});

// Para session verification endpoint
router.post('/verify-session', async (req, res) => {
  try {
    const { verificationToken } = req.body;
    
    if (!verificationToken) {
      return res.status(400).json({ error: 'Missing verification token' });
    }

    // Verify token with Para API
    const verifyUrl = process.env.PARA_ENVIRONMENT === 'production' 
      ? 'https://api.getpara.com/sessions/verify'
      : 'https://api.beta.getpara.com/sessions/verify';
    
    const response = await fetch(verifyUrl, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-external-api-key': process.env.PARA_SECRET_API_KEY
      },
      body: JSON.stringify({ verificationToken }),
    });
    
    if (response.status === 403) {
      return res.status(403).json({ error: 'Session expired' });
    }
    
    if (!response.ok) {
      return res.status(400).json({ error: 'Invalid verification token' });
    }
    
    const userData = await response.json();
    
    // Find or create user based on verification data
    const identifier = userData.identifier;
    const authType = userData.authType;
    
    let userQuery, userParams;
    
    if (authType === 'email') {
      userQuery = `
        INSERT INTO users (email, auth_type)
        VALUES ($1, $2)
        ON CONFLICT (email) 
        DO UPDATE SET updated_at = CURRENT_TIMESTAMP
        RETURNING *
      `;
      userParams = [identifier, authType];
    } else {
      // For other auth types, use identifier as a unique field
      userQuery = `
        INSERT INTO users (auth_identifier, auth_type)
        VALUES ($1, $2)
        ON CONFLICT (auth_identifier) 
        DO UPDATE SET updated_at = CURRENT_TIMESTAMP
        RETURNING *
      `;
      userParams = [identifier, authType];
    }
    
    const userResult = await pool.query(userQuery, userParams);
    const user = userResult.rows[0];
    
    // Generate JWT token
    const token = jwt.sign({
      userId: user.id,
      authType: userData.authType,
      identifier: userData.identifier,
      role: 'user'
    }, process.env.JWT_SECRET, { expiresIn: '24h' });
    
    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        authType: userData.authType,
        identifier: userData.identifier,
        role: 'user'
      }
    });
    
  } catch (error) {
    console.error('Session verification error:', error);
    res.status(500).json({ error: 'Session verification failed' });
  }
});

// Para wallet Twitter authentication for auction creators
router.post('/para-twitter', async (req, res) => {
  try {
    const { paraAccessToken, twitterCode } = req.body;
    
    // Verify Para wallet token
    const paraResponse = await axios.get('https://api.getpara.com/v1/user', {
      headers: { Authorization: `Bearer ${paraAccessToken}` }
    });
    
    if (!paraResponse.data.success) {
      return res.status(401).json({ error: 'Invalid Para wallet token' });
    }
    
    // Exchange Twitter code for user info
    const twitterResponse = await axios.post('https://api.twitter.com/2/oauth2/token', {
      code: twitterCode,
      grant_type: 'authorization_code',
      client_id: process.env.TWITTER_CLIENT_ID,
      redirect_uri: process.env.TWITTER_REDIRECT_URI,
      code_verifier: req.body.codeVerifier
    }, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${process.env.TWITTER_CLIENT_ID}:${process.env.TWITTER_CLIENT_SECRET}`).toString('base64')}`
      }
    });
    
    const twitterAccessToken = twitterResponse.data.access_token;
    
    // Get Twitter user info
    const twitterUserResponse = await axios.get('https://api.twitter.com/2/users/me', {
      headers: { Authorization: `Bearer ${twitterAccessToken}` }
    });
    
    const twitterUser = twitterUserResponse.data.data;
    const paraUser = paraResponse.data.user;
    
    // Create or update user in database
    const userQuery = `
      INSERT INTO users (
        wallet_address, twitter_id, twitter_handle, para_wallet_id,
        email, profile_image
      ) VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (twitter_id) 
      DO UPDATE SET 
        wallet_address = EXCLUDED.wallet_address,
        para_wallet_id = EXCLUDED.para_wallet_id,
        updated_at = CURRENT_TIMESTAMP
      RETURNING *
    `;
    
    const userResult = await pool.query(userQuery, [
      paraUser.walletAddress,
      twitterUser.id,
      twitterUser.username,
      paraUser.id,
      paraUser.email || null,
      twitterUser.profile_image_url || null
    ]);
    
    const user = userResult.rows[0];
    
    // Generate JWT token
    const token = jwt.sign({
      userId: user.id,
      walletAddress: user.wallet_address,
      twitterId: user.twitter_id,
      twitterHandle: user.twitter_handle,
      role: 'creator'
    }, process.env.JWT_SECRET, { expiresIn: '24h' });
    
    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        walletAddress: user.wallet_address,
        twitterHandle: user.twitter_handle,
        profileImage: user.profile_image,
        role: 'creator'
      }
    });
    
  } catch (error) {
    console.error('Para Twitter auth error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
});

// Wallet authentication for bidders
router.post('/wallet', async (req, res) => {
  try {
    const { walletAddress, signature, message } = req.body;
    
    if (!walletAddress || !signature || !message) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    // Verify wallet signature
    const web3Service = getWeb3Service();
    if (!web3Service) {
      return res.status(500).json({ error: 'Web3 service not available' });
    }
    
    const recoveredAddress = web3Service.web3.eth.accounts.recover(message, signature);
    
    if (recoveredAddress.toLowerCase() !== walletAddress.toLowerCase()) {
      return res.status(401).json({ error: 'Invalid signature' });
    }
    
    // Create or update user
    const userQuery = `
      INSERT INTO users (wallet_address)
      VALUES ($1)
      ON CONFLICT (wallet_address)
      DO UPDATE SET updated_at = CURRENT_TIMESTAMP
      RETURNING *
    `;
    
    const userResult = await pool.query(userQuery, [walletAddress.toLowerCase()]);
    const user = userResult.rows[0];
    
    // Generate JWT token
    const token = jwt.sign({
      userId: user.id,
      walletAddress: user.wallet_address,
      role: 'bidder'
    }, process.env.JWT_SECRET, { expiresIn: '24h' });
    
    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        walletAddress: user.wallet_address,
        role: 'bidder'
      }
    });
    
  } catch (error) {
    console.error('Wallet auth error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
});

// Verify token
router.get('/verify', (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    res.json({ success: true, user: decoded });
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

module.exports = router;
