import { Router } from 'express';
import { requireAuth } from '../middleware/authGuard.js';
import { listEmails } from '../services/gmail.js';

const router = Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const emails = await listEmails(req.session.tokens);
    res.json({ emails });
  } catch (err) {
    console.error('Gmail fetch error:', err.message);

    if (err.code === 401 || err.status === 401) {
      req.session.destroy(() => {});
      return res.status(401).json({ error: 'Token expired. Please log in again.' });
    }

    res.status(500).json({ error: 'Failed to fetch emails.' });
  }
});

export default router;
