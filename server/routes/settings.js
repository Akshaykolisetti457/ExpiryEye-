import { Router } from 'express';
import { getSettings, updateSettings } from '../db.js';
import { getAiModeInfo } from '../services/aiService.js';
import { formatZodError, settingsSchema } from '../utils/validation.js';

const router = Router();

router.get('/', (_req, res) => {
  res.json({
    settings: getSettings(),
    aiMode: getAiModeInfo(),
    database: 'SQLite (persistent local file)',
  });
});

router.put('/', (req, res) => {
  const parsed = settingsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: formatZodError(parsed.error) });
  }
  const updated = updateSettings(parsed.data);
  res.json({ settings: updated, aiMode: getAiModeInfo() });
});

export default router;
