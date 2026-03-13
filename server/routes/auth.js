import express from 'express';
import crypto from 'crypto';

const router = express.Router();

// In-memory storage for demo (replace with MongoDB in production)
const userSessions = new Map();
const SESSION_DURATION = 30 * 60 * 1000; // 30 minutes

// Generate unique session codes
function generateSessionCode(prefix) {
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${randomPart.slice(0, 2)}${randomPart.slice(2, 4)}${randomPart.slice(4, 6)}`;
}

// POST /api/auth/login - Generate session codes for authenticated user
router.post('/login', async (req, res) => {
  try {
    const { userId, userEmail, userName, certificates } = req.body;
    console.log(`[Auth] Login attempt for user: ${userName} (${userId})`);
    console.log(`[Auth] Certificates provided: ${certificates?.length || 0}`);

    if (!userId || !userEmail || !userName) {
      return res.status(400).json({ error: 'Missing required user information' });
    }

    // Check if user already has an active session
    const existingSession = Array.from(userSessions.values()).find(
      session => session.userId === userId && session.expiresAt > Date.now()
    );

    if (existingSession) {
      // Update certificates if provided
      if (certificates && Array.isArray(certificates)) {
        existingSession.certificates = certificates;
      }

      return res.json({
        sessionCodes: {
          forwardCode: existingSession.forwardCode,
          backwardCode: existingSession.backwardCode,
          expiresAt: new Date(existingSession.expiresAt).toISOString()
        }
      });
    }

    // Generate new unique codes
    let forwardCode, backwardCode;
    let attempts = 0;
    const maxAttempts = 10;

    do {
      forwardCode = generateSessionCode('FW');
      backwardCode = generateSessionCode('BW');
      attempts++;

      // Check if codes are unique
      const codeExists = Array.from(userSessions.values()).some(
        session => session.forwardCode === forwardCode || session.backwardCode === backwardCode
      );

      if (!codeExists) {
        break;
      }

      if (attempts >= maxAttempts) {
        return res.status(500).json({ error: 'Failed to generate unique session codes' });
      }
    } while (attempts < maxAttempts);

    // Create new session
    const expiresAt = Date.now() + SESSION_DURATION;
    const sessionData = {
      userId,
      userEmail,
      userName,
      forwardCode,
      backwardCode,
      createdAt: Date.now(),
      expiresAt,
      isActive: true,
      certificates: certificates || [] // Store user certificates
    };

    // Store both codes pointing to the same session
    userSessions.set(forwardCode, sessionData);
    userSessions.set(backwardCode, sessionData);

    res.json({
      sessionCodes: {
        forwardCode,
        backwardCode,
        expiresAt: new Date(expiresAt).toISOString()
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Failed to generate session codes' });
  }
});

// GET /api/auth/:code - Validate code and return user certificate details
router.get('/:code', async (req, res) => {
  try {
    const { code } = req.params;
    console.log(`[Auth] Lookup attempt for code: ${code}`);

    if (!code || code.length < 6) {
      return res.status(400).json({ error: 'Invalid code format' });
    }

    // Find session by code
    const session = userSessions.get(code);

    if (!session || session.expiresAt <= Date.now() || !session.isActive) {
      return res.status(404).json({ error: 'Invalid or Expired Code' });
    }

    // Get certificates from session (stored when user logged in)
    const userCertificates = session.certificates || [];

    // Format certificates for response
    const formattedCertificates = userCertificates.map(cert => ({
      name: cert.metadata?.fullName || session.userName,
      certificateTitle: cert.metadata?.certificateName || cert.name,
      issuer: cert.metadata?.institution || 'Unknown Institution',
      status: cert.status === 'verified' ? 'verified' : 'not_verified',
      accuracyScore: cert.confidence || 0,
      issueDate: cert.metadata?.issueDate || cert.uploadDate,
      hash: cert.hash
    }));

    res.json({
      user: {
        name: session.userName,
        email: session.userEmail
      },
      certificates: formattedCertificates,
      sessionInfo: {
        code: code,
        expiresAt: new Date(session.expiresAt).toISOString()
      }
    });

  } catch (error) {
    console.error('Code lookup error:', error);
    res.status(500).json({ error: 'Failed to lookup user information' });
  }
});

// DELETE /api/auth/logout/:userId - Deactivate user session
router.delete('/logout/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    // Find and deactivate all sessions for this user
    for (const [code, session] of userSessions.entries()) {
      if (session.userId === userId) {
        session.isActive = false;
      }
    }

    res.json({ message: 'Session deactivated successfully' });

  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Failed to deactivate session' });
  }
});

// Cleanup expired sessions periodically
setInterval(() => {
  const now = Date.now();
  for (const [code, session] of userSessions.entries()) {
    if (session.expiresAt <= now) {
      userSessions.delete(code);
    }
  }
}, 5 * 60 * 1000); // Clean up every 5 minutes

export default router;