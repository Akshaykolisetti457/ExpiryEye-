import { addDaysLocal } from './expiry';

export interface SampleLabelPreset {
  id: string;
  label: string;
  description: string;
  title: string;
  subtitle: string;
  mfg: string;
  exp: string;
  batch: string;
  accent: string;
  blurry?: boolean;
}

export function getSampleLabelPresets(): SampleLabelPreset[] {
  return [
    {
      id: 'milk',
      label: 'Fresh Milk Label',
      description: 'Clear dairy label expiring in 5 days',
      title: 'Fresh Valley Organic Milk',
      subtitle: 'DAIRY PRODUCT - KEEP REFRIGERATED 1L',
      mfg: addDaysLocal(-2),
      exp: addDaysLocal(5),
      batch: 'MLK-4821A',
      accent: '#1d4ed8',
    },
    {
      id: 'medicine',
      label: 'Medicine Strip Label',
      description: 'Paracetamol label (triggers pharmacist notice)',
      title: 'Paracetamol 500mg Tablets',
      subtitle: 'PHARMA CARE MEDICINE STRIP',
      mfg: addDaysLocal(-120),
      exp: addDaysLocal(180),
      batch: 'PCM-7720K',
      accent: '#7c3aed',
    },
    {
      id: 'sauce',
      label: 'Tomato Sauce Jar',
      description: 'Grocery label with batch & dates',
      title: 'Garden Harvest Tomato Sauce',
      subtitle: 'GROCERY PANTRY - NET WT 500G',
      mfg: addDaysLocal(-30),
      exp: addDaysLocal(20),
      batch: 'GHS-309B',
      accent: '#dc2626',
    },
    {
      id: 'unclear',
      label: 'Unclear / Missing Expiry',
      description: 'Tests safety rule (never invents expiry dates)',
      title: 'Artisan Crunch Cookies',
      subtitle: 'GREAT TASTE SNACK PACK',
      mfg: '',
      exp: '###/##',
      batch: 'ACK-109',
      accent: '#b45309',
      blurry: true,
    },
  ];
}

/**
 * Generates a high-contrast synthetic product label PNG data URL on an HTML canvas
 * so judges can immediately run real Tesseract.js OCR without needing a physical package.
 */
export function renderSampleLabelToDataUrl(preset: SampleLabelPreset): string {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 540;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Clean white label background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Outer border
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

  // Accent top band
  ctx.fillStyle = preset.accent;
  ctx.fillRect(24, 24, canvas.width - 48, 86);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.fillText(preset.subtitle, 56, 80);

  // Product title
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 50px Arial, sans-serif';
  ctx.fillText(preset.title, 56, 190);

  // Divider
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(56, 225);
  ctx.lineTo(canvas.width - 56, 225);
  ctx.stroke();

  // Structured label lines (crisp dark monospace-style font for high OCR accuracy)
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 38px Arial, sans-serif';
  if (preset.mfg) {
    ctx.fillText(`MFG: ${preset.mfg}`, 56, 305);
  }
  ctx.fillText(`EXP: ${preset.exp}`, 56, 375);
  ctx.fillText(`Batch No: ${preset.batch}`, 56, 445);

  // Simple simulated barcode lines on bottom right
  ctx.fillStyle = '#0f172a';
  let x = 670;
  const barWidths = [6, 3, 9, 3, 6, 12, 3, 6, 3, 9, 3, 6, 3, 9, 6, 3, 12, 3, 6];
  for (let i = 0; i < barWidths.length; i++) {
    if (i % 2 === 0) {
      ctx.fillRect(x, 300, barWidths[i], 140);
    }
    x += barWidths[i] + 6;
  }

  return canvas.toDataURL('image/png');
}
