import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Upload,
  ScanLine,
  Sparkles,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  ShieldAlert,
  Wand2,
} from 'lucide-react';
import { createWorker } from 'tesseract.js';
import type { Category, CurrencyCode, ExtractionResult, ProductPayload, StorageZone } from '../types';
import { CATEGORIES, CURRENCY_META, STORAGE_ZONES, defaultZoneForCategory, getZoneEmoji } from '../lib/expiry';
import { api } from '../lib/api';
import { getSampleLabelPresets, renderSampleLabelToDataUrl } from '../lib/sampleLabelCanvas';

interface ScanPageProps {
  currency: CurrencyCode;
  onSaveProduct: (payload: ProductPayload) => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function ScanPage({ currency, onSaveProduct, onNotify }: ScanPageProps) {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/png');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [scanning, setScanning] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrStatusText, setOcrStatusText] = useState('');
  const [rawOcrText, setRawOcrText] = useState('');
  const [extraction, setExtraction] = useState<ExtractionResult | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  // Editable verification form
  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState<Category>('Grocery');
  const [storageZone, setStorageZone] = useState<StorageZone>('Pantry');
  const [mfgDate, setMfgDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [batchNumber, setBatchNumber] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('pcs');
  const [estimatedValue, setEstimatedValue] = useState('4.50');
  const [notes, setNotes] = useState('');
  const [verifiedUncertain, setVerifiedUncertain] = useState(false);
  const [saving, setSaving] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const samplePresets = getSampleLabelPresets();

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is not supported in this browser. Please upload an image instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
      });
      streamRef.current = stream;
      setCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch (err) {
      setCameraError(
        err instanceof Error
          ? `Could not access camera: ${err.message}. You can upload an image or test a sample label below.`
          : 'Camera permission denied. Upload an image instead.'
      );
    }
  };

  const captureFromCamera = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    setImagePreview(dataUrl);
    setImageMimeType('image/jpeg');
    setExtraction(null);
    setRawOcrText('');
    stopCamera();
  };

  const handleFileUpload = (file: File | undefined) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setScanError('Unsupported image format. Please upload JPEG, PNG, or WebP.');
      return;
    }
    if (file.size > 4_000_000) {
      setScanError('Image file is too large (max 4 MB).');
      return;
    }
    setScanError(null);
    setImageMimeType(file.type as 'image/jpeg' | 'image/png' | 'image/webp');
    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(typeof reader.result === 'string' ? reader.result : null);
      setExtraction(null);
      setRawOcrText('');
    };
    reader.readAsDataURL(file);
  };

  const loadSampleLabel = (presetId: string) => {
    const preset = samplePresets.find((p) => p.id === presetId);
    if (!preset) return;
    const dataUrl = renderSampleLabelToDataUrl(preset);
    setImagePreview(dataUrl);
    setImageMimeType('image/png');
    setExtraction(null);
    setRawOcrText('');
    setScanError(null);
    onNotify('info', `Loaded sample "${preset.label}". Click "Run OCR & AI Extract" to scan it!`);
  };

  const applyExtractionToForm = (ext: ExtractionResult) => {
    setProductName(ext.productName || '');
    const cat = ext.category || 'Grocery';
    setCategory(cat);
    setStorageZone(defaultZoneForCategory(cat));
    setMfgDate(ext.mfgDate || '');
    setExpiryDate(ext.expiryDate || '');
    setBatchNumber(ext.batchNumber || '');
    setVerifiedUncertain(ext.uncertainFields.length === 0 && Boolean(ext.expiryDate));
    if (ext.category === 'Medicine') {
      setUnit('tablets');
    } else if (ext.category === 'Dairy') {
      setUnit('L');
    } else if (ext.category === 'Household') {
      setUnit('bottle');
    } else {
      setUnit('pcs');
    }
  };

  const runOcrAndExtract = async () => {
    if (!imagePreview) {
      setScanError('Please upload an image, take a photo, or pick a sample label first.');
      return;
    }
    setScanError(null);
    setScanning(true);
    setOcrProgress(5);
    setOcrStatusText('Initializing Tesseract.js OCR engine…');

    let worker: Awaited<ReturnType<typeof createWorker>> | null = null;
    try {
      worker = await createWorker('eng', 1, {
        logger: (m) => {
          if (m.status) {
            setOcrStatusText(
              m.status === 'recognizing text'
                ? 'Reading text from product label…'
                : m.status.charAt(0).toUpperCase() + m.status.slice(1)
            );
          }
          if (typeof m.progress === 'number') {
            setOcrProgress(Math.max(8, Math.min(82, Math.round(m.progress * 82))));
          }
        },
      });

      const {
        data: { text },
      } = await worker.recognize(imagePreview);

      const cleanedText = (text || '').trim();
      setRawOcrText(cleanedText);

      if (!cleanedText) {
        setScanError(
          'No readable text was detected in this image. Try better lighting or enter the product details manually on the right.'
        );
        setExtraction(null);
        setVerifiedUncertain(false);
        return;
      }

      setOcrProgress(90);
      setOcrStatusText('Extracting structured fields with AI…');

      const { extraction: result } = await api.extractLabel({
        ocrText: cleanedText,
        imageBase64: imagePreview.length < 2_500_000 ? imagePreview : null,
        imageMimeType,
      });

      setExtraction(result);
      applyExtractionToForm(result);
      setOcrProgress(100);
      setOcrStatusText('Complete! Please verify the extracted fields.');

      if (result.uncertainFields.includes('expiryDate') || !result.expiryDate) {
        onNotify('info', 'Expiry date needs manual confirmation before saving.');
      } else {
        onNotify('success', 'Label scanned! Review the details and click Save Product.');
      }
    } catch (err) {
      setScanError(
        err instanceof Error
          ? `Scanning failed: ${err.message}`
          : 'OCR failed. You can still enter details manually.'
      );
    } finally {
      if (worker) {
        await worker.terminate().catch(() => {});
      }
      setScanning(false);
    }
  };

  const reAnalyzeRawText = async () => {
    if (!rawOcrText.trim()) return;
    setScanning(true);
    setScanError(null);
    setOcrStatusText('Re-analyzing edited OCR text…');
    setOcrProgress(70);
    try {
      const { extraction: result } = await api.extractLabel({
        ocrText: rawOcrText.trim(),
      });
      setExtraction(result);
      applyExtractionToForm(result);
      setOcrProgress(100);
      onNotify('success', 'Updated extracted fields from edited text.');
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Failed to analyze text.');
    } finally {
      setScanning(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productName.trim()) {
      onNotify('error', 'Please enter a product name.');
      return;
    }
    if (!expiryDate) {
      onNotify('error', 'Expiry date is required. ExpiryEye never invents missing dates.');
      return;
    }
    if (mfgDate && expiryDate < mfgDate) {
      onNotify('error', 'Expiry date cannot be earlier than manufacturing date.');
      return;
    }
    if (extraction && extraction.uncertainFields.length > 0 && !verifiedUncertain) {
      onNotify('error', 'Please confirm you verified the uncertain fields before saving.');
      return;
    }

    setSaving(true);
    try {
      await onSaveProduct({
        name: productName.trim(),
        category,
        storageZone,
        quantity: Number(quantity) || 1,
        unit: unit.trim() || 'pcs',
        mfgDate: mfgDate || null,
        expiryDate,
        batchNumber: batchNumber.trim() || null,
        estimatedValue: Math.max(0, Number(estimatedValue) || 0),
        notes: notes.trim() || (extraction ? `Scanned via ${extraction.source === 'gemini' ? 'Gemini AI' : 'Tesseract.js OCR'}` : ''),
        imageUrl: imagePreview && imagePreview.length < 1_800_000 ? imagePreview : null,
        isDemo: false,
      });
      // Reset form cleanly
      setImagePreview(null);
      setExtraction(null);
      setRawOcrText('');
      setProductName('');
      setMfgDate('');
      setExpiryDate('');
      setBatchNumber('');
      setNotes('');
      setOcrProgress(0);
      setOcrStatusText('');
      setVerifiedUncertain(false);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  const isFieldUncertain = (field: string) => Boolean(extraction?.uncertainFields.includes(field));

  return (
    <div className="space-y-6">
      {/* Sample Label Quick Tester */}
      <div className="card-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wand2 className="h-4 w-4 text-purple-600" />
            <h2 className="text-sm font-bold text-slate-900">Instant Demo Labels (Runs Real OCR)</h2>
          </div>
          <span className="text-xs text-slate-500">
            No package handy? Generate a label image and scan it live with Tesseract.js.
          </span>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {samplePresets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => loadSampleLabel(preset.id)}
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-left transition hover:border-indigo-300 hover:bg-indigo-50/50"
            >
              <p className="text-xs font-bold text-slate-900">{preset.label}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">{preset.description}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Capture / Upload / OCR Preview */}
        <section className="card-surface space-y-4 p-5 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">1. Capture or Upload Label</h2>
              <p className="text-xs text-slate-500">Clear, well-lit photos give the best OCR accuracy.</p>
            </div>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handleFileUpload(e.target.files?.[0])}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Upload className="h-3.5 w-3.5" />
                Upload File
              </button>
              <button
                type="button"
                onClick={() => (cameraOpen ? stopCamera() : startCamera())}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
              >
                <Camera className="h-3.5 w-3.5" />
                {cameraOpen ? 'Stop Camera' : 'Use Camera'}
              </button>
            </div>
          </div>

          {cameraError && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
              {cameraError}
            </div>
          )}

          {scanError && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{scanError}</span>
            </div>
          )}

          {/* Camera / Image Canvas */}
          <div className="relative overflow-hidden rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50">
            {cameraOpen ? (
              <div className="relative">
                <video ref={videoRef} className="h-72 w-full object-cover" playsInline muted />
                <div className="absolute inset-x-0 bottom-3 flex justify-center">
                  <button
                    type="button"
                    onClick={captureFromCamera}
                    className="gradient-brand inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold text-white shadow-lg"
                  >
                    <Camera className="h-4 w-4" />
                    Capture Photo
                  </button>
                </div>
              </div>
            ) : imagePreview ? (
              <div className="relative overflow-hidden">
                <img
                  src={imagePreview}
                  alt="Scanned product label"
                  className="max-h-80 w-full object-contain bg-white p-2"
                />
                {scanning && (
                  <>
                    <div className="pointer-events-none absolute inset-0 bg-indigo-950/15" />
                    <div className="scan-laser-line" aria-hidden="true" />
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setImagePreview(null);
                    setExtraction(null);
                    setRawOcrText('');
                    setOcrProgress(0);
                    setOcrStatusText('');
                  }}
                  className="absolute top-3 right-3 rounded-lg border border-slate-200 bg-white/95 p-1.5 text-slate-600 shadow-sm hover:bg-slate-100"
                  title="Clear image"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-64 w-full flex-col items-center justify-center p-6 text-center transition hover:bg-indigo-50/40"
              >
                <div className="gradient-brand flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-md">
                  <ScanLine className="h-6 w-6" />
                </div>
                <p className="mt-3 text-sm font-bold text-slate-800">Drop or click to upload label image</p>
                <p className="mt-1 text-xs text-slate-500">Supports JPEG, PNG, WebP (up to 4 MB)</p>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={runOcrAndExtract}
            disabled={!imagePreview || scanning}
            className="gradient-brand flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white shadow-md shadow-indigo-500/20 transition hover:opacity-95 disabled:opacity-50"
          >
            {scanning ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {ocrStatusText || 'Scanning…'}
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Run OCR &amp; AI Extract
              </>
            )}
          </button>

          {/* OCR Progress */}
          {(scanning || ocrProgress > 0) && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-medium text-slate-600">
                <span>{ocrStatusText}</span>
                <span>{ocrProgress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="gradient-brand h-full rounded-full transition-all duration-300"
                  style={{ width: `${ocrProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Raw OCR Output (Editable for corrections) */}
          {rawOcrText && (
            <div className="space-y-2 border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700">Raw OCR Text (Editable)</label>
                <button
                  type="button"
                  onClick={reAnalyzeRawText}
                  disabled={scanning}
                  className="text-xs font-semibold text-indigo-700 hover:underline disabled:opacity-50"
                >
                  Re-analyze text
                </button>
              </div>
              <textarea
                rows={4}
                value={rawOcrText}
                onChange={(e) => setRawOcrText(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700 outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>
          )}
        </section>

        {/* Right: Verify & Save Extracted Product */}
        <section className="card-surface p-5 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
            <div>
              <h2 className="text-base font-bold text-slate-900">2. Verify Extracted Details</h2>
              <p className="text-xs text-slate-500">
                Review or manually correct fields before saving to your inventory.
              </p>
            </div>
            {extraction && (
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                  extraction.confidence >= 0.75
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-amber-50 text-amber-700'
                }`}
              >
                {Math.round(extraction.confidence * 100)}% confidence ·{' '}
                {extraction.source === 'gemini' ? 'Gemini AI' : 'Local Parser'}
              </span>
            )}
          </div>

          {/* Warnings from safety checks */}
          {extraction && extraction.warnings.length > 0 && (
            <div className="mt-4 space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
              <div className="flex items-center gap-1.5 font-bold">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                Manual Verification Required
              </div>
              <ul className="list-disc space-y-1 pl-5">
                {extraction.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {category === 'Medicine' && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-purple-200 bg-purple-50 p-3 text-xs text-purple-900">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-purple-600" />
              <span>
                Medicine detected. ExpiryEye tracks reminders only — always verify medicine expiry and usage with a pharmacist or healthcare professional.
              </span>
            </div>
          )}

          <form onSubmit={handleSave} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>Product Name *</span>
                  {isFieldUncertain('productName') && (
                    <span className="text-[11px] font-bold text-amber-600">Needs review</span>
                  )}
                </label>
                <input
                  type="text"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="Enter or verify product name"
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:ring-2 ${
                    isFieldUncertain('productName')
                      ? 'border-amber-400 bg-amber-50/40 focus:border-amber-500 focus:ring-amber-100'
                      : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-100'
                  }`}
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Category *</label>
                <select
                  value={category}
                  onChange={(e) => {
                    const nextCat = e.target.value as Category;
                    setCategory(nextCat);
                    setStorageZone(defaultZoneForCategory(nextCat));
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Storage Zone</label>
                <select
                  value={storageZone}
                  onChange={(e) => setStorageZone(e.target.value as StorageZone)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                >
                  {STORAGE_ZONES.map((z) => (
                    <option key={z} value={z}>
                      {getZoneEmoji(z)} {z}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Batch Number
                </label>
                <input
                  type="text"
                  value={batchNumber}
                  onChange={(e) => setBatchNumber(e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>Manufacturing Date (MFG)</span>
                  {isFieldUncertain('mfgDate') && (
                    <span className="text-[11px] font-bold text-amber-600">Check date</span>
                  )}
                </label>
                <input
                  type="date"
                  value={mfgDate}
                  onChange={(e) => setMfgDate(e.target.value)}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:ring-2 ${
                    isFieldUncertain('mfgDate')
                      ? 'border-amber-400 bg-amber-50/40 focus:border-amber-500 focus:ring-amber-100'
                      : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-100'
                  }`}
                />
              </div>

              <div>
                <label className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>Expiry Date (EXP) *</span>
                  {isFieldUncertain('expiryDate') && (
                    <span className="text-[11px] font-bold text-red-600">Confirm required</span>
                  )}
                </label>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:ring-2 ${
                    isFieldUncertain('expiryDate')
                      ? 'border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-100'
                      : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-100'
                  }`}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Qty</label>
                  <input
                    type="number"
                    step="any"
                    min="0.01"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Unit</label>
                  <input
                    type="text"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Est. Value ({CURRENCY_META[currency].symbol})
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={estimatedValue}
                  onChange={(e) => setEstimatedValue(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional storage instructions"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>

            {extraction && extraction.uncertainFields.length > 0 && (
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={verifiedUncertain}
                  onChange={(e) => setVerifiedUncertain(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>
                  I have checked the physical product label and confirm the expiry date and details above are accurate.
                </span>
              </label>
            )}

            <button
              type="submit"
              disabled={saving}
              className="gradient-brand flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white shadow-md shadow-indigo-500/20 hover:opacity-95 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              Save Verified Product
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
