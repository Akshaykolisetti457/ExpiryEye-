/**
 * Deterministic OCR label parser.
 * Used as the reliable zero-key fallback AND to cross-validate AI outputs.
 *
 * CRITICAL SAFETY RULE:
 * Never invent an expiry date when the label text is unclear or missing.
 * If an expiry date cannot be parsed with reasonable confidence, return null
 * and flag `expiryDate` in `uncertainFields` so the user must verify/enter it.
 */

const MONTH_MAP = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

function isValidYMD(y, m, d) {
  if (y < 2000 || y > 2050 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function toISO(y, m, d) {
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function normalizeYear(raw) {
  const num = Number(raw);
  if (raw.length === 2) return num >= 70 ? 1900 + num : 2000 + num;
  return num;
}

function lastDayOfMonth(y, m) {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/**
 * Parse a single date fragment into YYYY-MM-DD or null.
 * Returns { iso, confidence, matched }
 */
function parseDateToken(str) {
  if (!str) return null;
  const s = str
    .trim()
    .replace(/[|]/g, '1')
    .replace(/[\s,]+/g, ' ')
    .replace(/['’]/g, '');

  // YYYY-MM-DD or YYYY/MM/DD or YYYY.MM.DD
  let m = s.match(/\b(20\d{2})[-/.](0?[1-9]|1[0-2])[-/.](0?[1-9]|[12]\d|3[01])\b/);
  if (m) {
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    if (isValidYMD(y, mo, d)) return { iso: toISO(y, mo, d), confidence: 'high', matched: m[0] };
  }

  // DD MMM YYYY or DD-MMM-YY or DD MMM YY
  m = s.match(/\b(0?[1-9]|[12]\d|3[01])[-/.\s]([A-Za-z]{3,9})[-/.\s](20\d{2}|\d{2})\b/);
  if (m) {
    const mo = MONTH_MAP[m[2].toLowerCase()];
    if (mo) {
      const y = normalizeYear(m[3]);
      const d = Number(m[1]);
      if (isValidYMD(y, mo, d)) return { iso: toISO(y, mo, d), confidence: 'high', matched: m[0] };
    }
  }

  // MMM DD YYYY (US style)
  m = s.match(/\b([A-Za-z]{3,9})[-/.\s](0?[1-9]|[12]\d|3[01])[-/.\s]+(20\d{2}|\d{2})\b/);
  if (m) {
    const mo = MONTH_MAP[m[1].toLowerCase()];
    if (mo) {
      const y = normalizeYear(m[3]);
      const d = Number(m[2]);
      if (isValidYMD(y, mo, d)) return { iso: toISO(y, mo, d), confidence: 'high', matched: m[0] };
    }
  }

  // DD/MM/YYYY or DD-MM-YYYY or DD.MM.YY (handle obvious MM/DD when second > 12)
  m = s.match(/\b(0?[1-9]|[12]\d|3[01])[-/.](0?[1-9]|[12]\d|3[01])[-/.](20\d{2}|\d{2})\b/);
  if (m) {
    let a = Number(m[1]);
    let b = Number(m[2]);
    const y = normalizeYear(m[3]);
    let d, mo;
    if (b > 12 && a <= 12) {
      mo = a; d = b;
    } else {
      d = a; mo = b;
    }
    if (isValidYMD(y, mo, d)) {
      const ambiguous = a <= 12 && b <= 12 && a !== b;
      return {
        iso: toISO(y, mo, d),
        confidence: ambiguous ? 'medium' : 'high',
        matched: m[0],
      };
    }
  }

  // MMM YYYY or MMM-YY (month/year only -> uncertain day, pick last day of month with medium confidence)
  m = s.match(/\b([A-Za-z]{3,9})[-/.\s](20\d{2}|\d{2})\b/);
  if (m) {
    const mo = MONTH_MAP[m[1].toLowerCase()];
    if (mo) {
      const y = normalizeYear(m[2]);
      if (y >= 2000 && y <= 2050) {
        return {
          iso: toISO(y, mo, lastDayOfMonth(y, mo)),
          confidence: 'medium',
          matched: m[0],
        };
      }
    }
  }

  // MM/YYYY or MM-YY
  m = s.match(/\b(0?[1-9]|1[0-2])[-/.](20\d{2}|\d{2})\b/);
  if (m) {
    const mo = Number(m[1]);
    const y = normalizeYear(m[2]);
    if (y >= 2020 && y <= 2045) {
      return {
        iso: toISO(y, mo, lastDayOfMonth(y, mo)),
        confidence: 'medium',
        matched: m[0],
      };
    }
  }

  return null;
}

function findLabeledDate(text, labelRegex) {
  const globalRegex = new RegExp(labelRegex.source, 'gi');
  let match;
  while ((match = globalRegex.exec(text)) !== null) {
    const slice = text.slice(match.index + match[0].length, match.index + match[0].length + 36);
    // Stop at another label keyword
    const cleanSlice = slice.split(/\b(?:mfg|mfd|pkd|exp|expiry|best\s*before|use\s*by|batch|lot|b\.?\s*no|mrp|net\s*wt)\b/i)[0];
    const parsed = parseDateToken(cleanSlice);
    if (parsed) return parsed;
  }
  return null;
}

function detectCategory(text) {
  const lower = text.toLowerCase();
  if (/(paracetamol|ibuprofen|tablet|capsule|syrup|antibiotic|mg\b|medicine|pharma|rx\b|aspirin|vitamin|ointment|dose|drops|amoxicillin|cetirizine|omeprazole)/.test(lower)) {
    return 'Medicine';
  }
  if (/(shampoo|conditioner|body\s*wash|lotion|moisturizer|toothpaste|deodorant|skincare|face\s*wash|sunscreen|serum|lip\s*balm)/.test(lower)) {
    return 'Personal Care';
  }
  if (/(detergent|dish\s*wash|cleaner|bleach|disinfectant|soap|tissue|toilet\s*paper|household|sponge|floor\s*clean|spray)/.test(lower)) {
    return 'Household';
  }
  if (/(milk|yogurt|yoghurt|curd|cheese|butter|paneer|cream|ghee|dairy|kefir)/.test(lower)) {
    return 'Dairy';
  }
  if (/(juice|soda|coffee|tea|drink|beverage|cola|water|smoothie|kombucha|energy\s*drink)/.test(lower)) {
    return 'Beverages';
  }
  return 'Grocery';
}

function detectProductName(lines) {
  const ignorePattern = /^(?:mfg|mfd|pkd|packed|exp|expiry|use\s*by|best\s*before|bb|batch|b\.?\s*no|lot|mrp|price|rs\.?|usd|net\s*wt|weight|vol|volume|qty|ingredients|nutrition|manufactured|distributed|store|keep|warning|caution|barcode|scan|www\.|http|\d{5,}|[\W_]+)$/i;
  const dateLike = /^(?:date|mfg|exp|best|use|lot|batch)[:\s]/i;

  for (const raw of lines) {
    const line = raw.replace(/\s+/g, ' ').trim();
    if (line.length < 3 || line.length > 65) continue;
    if (ignorePattern.test(line) || dateLike.test(line)) continue;
    if (/\b(?:exp|mfg|mfd|pkd|batch|lot|mrp|best before|use by)\b/i.test(line) && /\d/.test(line)) continue;
    if (!/[A-Za-z]{3,}/.test(line)) continue;
    // Strip trailing stray symbols
    return line.replace(/^[\W_]+|[\W_]+$/g, '').trim();
  }
  return null;
}

function detectBatchNumber(text) {
  const match = text.match(/(?:batch(?:\s*no\.?|\s*number|#)?|b\.?\s*no\.?|lot(?:\s*no\.?|#)?)\s*[:\-]?\s*([A-Z0-9][A-Z0-9\-/]{2,20})/i);
  if (match && match[1]) {
    const candidate = match[1].trim().toUpperCase();
    // Avoid matching a pure word like "DATE" or "CODE"
    if (/^(?:DATE|NUMBER|CODE|EXP|MFG|BEST|USE)$/i.test(candidate)) return null;
    if (/\d/.test(candidate) || candidate.length >= 4) return candidate;
  }
  return null;
}

export function parseOcrTextLocally(ocrText) {
  const cleaned = String(ocrText || '').replace(/\r/g, '\n');
  const lines = cleaned.split('\n').map((l) => l.trim()).filter(Boolean);

  const mfgResult = findLabeledDate(
    cleaned,
    /(?:mfg\.?(?:\s*date)?|mfd\.?(?:\s*date)?|manufactured(?:\s*on)?|pkd\.?(?:\s*date)?|packed(?:\s*on)?|prod(?:uction)?\.?\s*date)\s*[:\-]?/
  );

  const expResult = findLabeledDate(
    cleaned,
    /(?:exp\.?(?:\s*date)?|expiry(?:\s*date)?|expires(?:\s*on)?|best\s*before|use\s*by|bb\s*date|b\.?b\.?|valid\s*(?:till|until|thru))\s*[:\-]?/
  );

  const batchNumber = detectBatchNumber(cleaned);
  const productName = detectProductName(lines);
  const category = detectCategory(cleaned);

  // Build uncertainty flags honestly - never fabricate missing expiry date!
  const uncertainFields = [];
  if (!productName) uncertainFields.push('productName');
  if (!expResult) {
    uncertainFields.push('expiryDate');
  } else if (expResult.confidence !== 'high') {
    uncertainFields.push('expiryDate');
  }
  if (mfgResult && mfgResult.confidence !== 'high') {
    uncertainFields.push('mfgDate');
  }

  let confidenceScore = 0;
  if (productName) confidenceScore += 0.25;
  if (expResult) confidenceScore += expResult.confidence === 'high' ? 0.5 : 0.25;
  if (mfgResult) confidenceScore += mfgResult.confidence === 'high' ? 0.15 : 0.08;
  if (batchNumber) confidenceScore += 0.1;

  // Cross-check logical consistency: EXP must not be before MFG
  const warnings = [];
  if (mfgResult && expResult && expResult.iso < mfgResult.iso) {
    warnings.push('Detected expiry date is earlier than manufacturing date. Please verify both dates manually.');
    if (!uncertainFields.includes('expiryDate')) uncertainFields.push('expiryDate');
    if (!uncertainFields.includes('mfgDate')) uncertainFields.push('mfgDate');
  }
  if (!expResult) {
    warnings.push('Expiry date could not be reliably detected from this label. Please enter it manually before saving.');
  } else if (expResult.confidence === 'medium') {
    warnings.push(`Expiry date "${expResult.matched}" is partially ambiguous (e.g. DD/MM vs MM/DD or month/year only). Please confirm before saving.`);
  }

  return {
    productName: productName || '',
    category,
    mfgDate: mfgResult ? mfgResult.iso : null,
    expiryDate: expResult ? expResult.iso : null,
    batchNumber: batchNumber || null,
    confidence: Number(Math.min(1, confidenceScore).toFixed(2)),
    uncertainFields,
    warnings,
    source: 'local-parser',
    rawDates: {
      mfgMatched: mfgResult?.matched || null,
      expMatched: expResult?.matched || null,
    },
  };
}
