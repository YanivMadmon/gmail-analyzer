import { Router } from 'express';
import { google } from 'googleapis';
import crypto from 'node:crypto';

const router = Router();

function createOAuthClient() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3001/auth/google/callback'
  );
}

const SCOPES = [
  'openid',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
  'https://www.googleapis.com/auth/gmail.readonly',
];

// Step 1: Redirect user to Google consent screen
router.get('/google', (req, res) => {
  const state = crypto.randomBytes(16).toString('hex');
  req.session.oauthState = state;

  const oauth2Client = createOAuthClient();
  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    state,
    prompt: 'consent',
  });

  res.redirect(authUrl);
});

// Step 2: Handle Google callback, exchange code for tokens
router.get('/google/callback', async (req, res) => {
  const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
  const { code, state, error } = req.query;

  if (error) {
    return res.redirect(`${FRONTEND_URL}?error=${encodeURIComponent(error)}`);
  }

  // Verify CSRF state
  if (!state || state !== req.session.oauthState) {
    return res.redirect(`${FRONTEND_URL}?error=invalid_state`);
  }
  delete req.session.oauthState;

  try {
    const oauth2Client = createOAuthClient();
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    // Fetch user profile
    const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
    const { data: profile } = await oauth2.userinfo.get();

    // Store tokens server-side in session only — never sent to client
    req.session.tokens = tokens;
    req.session.user = {
      email: profile.email,
      name: profile.name,
      picture: profile.picture,
    };

    res.redirect(`${FRONTEND_URL}/dashboard`);
  } catch (err) {
    console.error('OAuth callback error:', err.message);
    res.redirect(`${FRONTEND_URL}?error=auth_failed`);
  }
});

// Logout: destroy session
router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.json({ success: true });
  });
});

export default router;
