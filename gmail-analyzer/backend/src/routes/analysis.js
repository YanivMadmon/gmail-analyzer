import { Router } from 'express';
import { requireAuth } from '../middleware/authGuard.js';
import { analyzeEmail } from '../services/claude.js';

const router = Router();

router.post('/', requireAuth, async (req, res) => {
  const { email } = req.body;

  if (!email?.id || !email?.subject) {
    return res.status(400).json({ error: 'Invalid email payload.' });
  }

  // Enforce body length limit server-side to prevent prompt injection via huge emails
  const sanitized = {
    from: String(email.from ?? '').slice(0, 500),
    subject: String(email.subject ?? '').slice(0, 500),
    date: String(email.date ?? ''),
    body: String(email.body ?? email.snippet ?? '').slice(0, 8000),
    snippet: String(email.snippet ?? '').slice(0, 500),
  };

  try {
    const analysis = await analyzeEmail(sanitized);
    res.json({ analysis });
  } catch (err) {
    console.error('Analysis error:', err.message);

    if (err instanceof SyntaxError) {
      return res.status(502).json({ error: 'AI returned an unexpected response format.' });
    }

    res.status(500).json({ error: 'Analysis failed. Please try again.' });
  }
});

export default router;
