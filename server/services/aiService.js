import { CATEGORIES } from '../utils/expiry.js';
import { parseOcrTextLocally } from './ocrParser.js';

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

export function isGeminiConfigured() {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 10);
}

export function getAiModeInfo() {
  const configured = isGeminiConfigured();
  return {
    geminiEnabled: configured,
    provider: configured ? 'gemini' : 'local',
    model: configured ? (process.env.GEMINI_MODEL || 'gemini-2.5-flash') : 'Smart Local OCR Parser',
  };
}

function isValidISO(val) {
  if (!val || typeof val !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const [y, m, d] = val.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function stripJsonFences(text) {
  return String(text || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
}

async function callGemini({ parts, temperature = 0.1, jsonMode = true }) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) throw new Error('Gemini API key is not configured');

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const url = `${GEMINI_API_BASE}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 18_000);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature,
          ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 200)}`);
    }

    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Gemini returned an empty response');
    return text;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Extract structured label details using Gemini API when configured,
 * falling back cleanly to the deterministic local parser.
 */
export async function extractProductLabel({ ocrText, imageBase64, imageMimeType }) {
  const localResult = parseOcrTextLocally(ocrText);

  if (!isGeminiConfigured()) {
    return localResult;
  }

  try {
    const prompt = [
      'You are ExpiryEye, a careful product label extraction assistant.',
      'Extract structured product information strictly from the provided OCR text (and image if attached).',
      'CRITICAL SAFETY RULES:',
      '- NEVER guess or invent an expiry date if it is missing, cut off, blurry, or unclear. Return null for expiryDate and include "expiryDate" in uncertainFields.',
      '- Return dates in strict YYYY-MM-DD format. If only month/year is visible, use the last day of that month AND add that field to uncertainFields.',
      `- category must be exactly one of: ${CATEGORIES.join(', ')}.`,
      '- Respond ONLY with valid JSON matching this schema:',
      '{ "productName": string | null, "category": string, "mfgDate": "YYYY-MM-DD" | null, "expiryDate": "YYYY-MM-DD" | null, "batchNumber": string | null, "confidence": number (0..1), "uncertainFields": string[], "warnings": string[] }',
      '',
      'OCR Text:',
      ocrText,
    ].join('\n');

    const parts = [{ text: prompt }];
    if (imageBase64 && imageBase64.length > 50) {
      const pureBase64 = imageBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
      parts.push({
        inlineData: {
          mimeType: imageMimeType || 'image/jpeg',
          data: pureBase64,
        },
      });
    }

    const raw = await callGemini({ parts, temperature: 0.1, jsonMode: true });
    const parsed = JSON.parse(stripJsonFences(raw));

    const category = CATEGORIES.includes(parsed.category) ? parsed.category : localResult.category;
    const mfgDate = isValidISO(parsed.mfgDate) ? parsed.mfgDate : null;
    const expiryDate = isValidISO(parsed.expiryDate) ? parsed.expiryDate : null;

    const uncertainFields = Array.isArray(parsed.uncertainFields)
      ? parsed.uncertainFields.filter((f) => typeof f === 'string')
      : [];
    const warnings = Array.isArray(parsed.warnings)
      ? parsed.warnings.filter((w) => typeof w === 'string')
      : [];

    if (!expiryDate && !uncertainFields.includes('expiryDate')) {
      uncertainFields.push('expiryDate');
    }
    if (!expiryDate && warnings.length === 0) {
      warnings.push('Expiry date was not clearly legible. Please enter it manually before saving.');
    }
    if (mfgDate && expiryDate && expiryDate < mfgDate) {
      warnings.push('Detected expiry date is earlier than manufacturing date. Please verify both dates.');
      if (!uncertainFields.includes('expiryDate')) uncertainFields.push('expiryDate');
    }

    return {
      productName: typeof parsed.productName === 'string' ? parsed.productName.trim() : localResult.productName,
      category,
      mfgDate,
      expiryDate,
      batchNumber: typeof parsed.batchNumber === 'string' && parsed.batchNumber.trim() ? parsed.batchNumber.trim() : localResult.batchNumber,
      confidence: typeof parsed.confidence === 'number' ? Math.max(0, Math.min(1, parsed.confidence)) : localResult.confidence,
      uncertainFields,
      warnings,
      source: 'gemini',
      rawDates: localResult.rawDates,
    };
  } catch (err) {
    return {
      ...localResult,
      warnings: [
        ...localResult.warnings,
        `Gemini API unavailable (${err.message}); used smart local parser instead.`,
      ],
    };
  }
}

/**
 * Optionally enrich recipe suggestions with Gemini using ONLY safe, non-expired food items.
 * Never passes expired products or medicines to the recipe prompt!
 */
export async function generateGeminiRecipes(safeFoodProducts) {
  if (!isGeminiConfigured() || safeFoodProducts.length === 0) return null;

  const foodList = safeFoodProducts
    .filter((p) => !p.isExpired && !p.isMedicine && ['Grocery', 'Dairy', 'Beverages'].includes(p.category))
    .slice(0, 12)
    .map((p) => `- ${p.name} (${p.quantity} ${p.unit}, expires in ${p.daysRemaining} day(s))`)
    .join('\n');

  if (!foodList) return null;

  try {
    const prompt = [
      'You are a food waste prevention assistant for ExpiryEye.',
      'Suggest 3 practical, quick recipes using the AVAILABLE NON-EXPIRED food items below, prioritizing those expiring soonest.',
      'STRICT SAFETY RULES:',
      '- Use ONLY the listed safe, non-expired food items plus basic pantry staples (salt, pepper, oil, water, spices).',
      '- NEVER mention medicines, household items, or expired foods.',
      '- Return ONLY valid JSON array of objects:',
      '[{ "title": string, "prepTime": string, "difficulty": "Easy" | "Medium", "ingredientsUsed": string[], "instructions": string, "urgencyNote": string }]',
      '',
      'Available non-expired food items:',
      foodList,
    ].join('\n');

    const raw = await callGemini({ parts: [{ text: prompt }], temperature: 0.4, jsonMode: true });
    const parsed = JSON.parse(stripJsonFences(raw));
    if (!Array.isArray(parsed)) return null;

    return parsed
      .slice(0, 4)
      .filter((r) => r && typeof r.title === 'string' && Array.isArray(r.ingredientsUsed))
      .map((r, idx) => ({
        id: `gemini-recipe-${idx + 1}`,
        title: r.title.trim(),
        prepTime: String(r.prepTime || '15 mins'),
        difficulty: r.difficulty === 'Medium' ? 'Medium' : 'Easy',
        ingredientsUsed: r.ingredientsUsed.map(String).slice(0, 8),
        instructions: String(r.instructions || ''),
        urgencyNote: String(r.urgencyNote || 'Helps use up items expiring soon.'),
        source: 'gemini',
      }));
  } catch {
    return null;
  }
}
