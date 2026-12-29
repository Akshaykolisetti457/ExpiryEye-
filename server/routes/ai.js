import { Router } from 'express';
import { listAllProducts } from '../db.js';
import { enrichProduct } from '../utils/expiry.js';
import { extractLabelSchema, formatZodError } from '../utils/validation.js';
import { extractProductLabel, getAiModeInfo } from '../services/aiService.js';
import { buildRecommendations } from '../services/recommendations.js';

const router = Router();

router.get('/status', (_req, res) => {
  res.json(getAiModeInfo());
});

router.post('/extract-label', async (req, res) => {
  const parsed = extractLabelSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: formatZodError(parsed.error) });
  }
  try {
    const result = await extractProductLabel(parsed.data);
    res.json({ extraction: result, aiMode: getAiModeInfo() });
  } catch (err) {
    res.status(500).json({ error: `Failed to analyze label: ${err.message}` });
  }
});

router.get('/recommendations', async (_req, res) => {
  try {
    const activeProducts = listAllProducts()
      .map((row) => enrichProduct(row))
      .filter((p) => p.status === 'active');
    const recommendations = await buildRecommendations(activeProducts);
    res.json(recommendations);
  } catch (err) {
    res.status(500).json({ error: `Failed to generate recommendations: ${err.message}` });
  }
});

export default router;
