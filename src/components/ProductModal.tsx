import { useEffect, useState } from 'react';
import { X, Loader2, ShieldAlert } from 'lucide-react';
import type { Category, CurrencyCode, Product, ProductPayload, StorageZone } from '../types';
import { CATEGORIES, CURRENCY_META, STORAGE_ZONES, defaultZoneForCategory, getZoneEmoji } from '../lib/expiry';

interface ProductModalProps {
  open: boolean;
  editingProduct: Product | null;
  currency: CurrencyCode;
  onClose: () => void;
  onSubmit: (payload: ProductPayload, id?: string) => Promise<void>;
}

const DEFAULT_UNITS = ['pcs', 'L', 'mL', 'loaf', 'jar', 'bottle', 'tub', 'pack', 'kg', 'g', 'tablets', 'box'];

export function ProductModal({
  open,
  editingProduct,
  currency,
  onClose,
  onSubmit,
}: ProductModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>('Grocery');
  const [storageZone, setStorageZone] = useState<StorageZone>('Pantry');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('pcs');
  const [mfgDate, setMfgDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [batchNumber, setBatchNumber] = useState('');
  const [estimatedValue, setEstimatedValue] = useState('');
  const [notes, setNotes] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingProduct) {
      setName(editingProduct.name);
      setCategory(editingProduct.category);
      setStorageZone(editingProduct.storageZone || defaultZoneForCategory(editingProduct.category));
      setQuantity(String(editingProduct.quantity));
      setUnit(editingProduct.unit);
      setMfgDate(editingProduct.mfgDate || '');
      setExpiryDate(editingProduct.expiryDate);
      setBatchNumber(editingProduct.batchNumber || '');
      setEstimatedValue(String(editingProduct.estimatedValue ?? 0));
      setNotes(editingProduct.notes || '');
      setImageUrl(editingProduct.imageUrl || null);
    } else {
      setName('');
      setCategory('Grocery');
      setStorageZone('Pantry');
      setQuantity('1');
      setUnit('pcs');
      setMfgDate('');
      setExpiryDate('');
      setBatchNumber('');
      setEstimatedValue('4.50');
      setNotes('');
      setImageUrl(null);
    }
  }, [open, editingProduct]);

  if (!open) return null;

  const handleImageFile = (file: File | undefined) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please choose a JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > 1_500_000) {
      setError('Image must be under 1.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setImageUrl(typeof reader.result === 'string' ? reader.result : null);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Product name is required.');
      return;
    }
    if (!expiryDate) {
      setError('Expiry date is required.');
      return;
    }
    if (mfgDate && expiryDate < mfgDate) {
      setError('Expiry date cannot be earlier than the manufacturing date.');
      return;
    }
    const qtyNum = Number(quantity);
    if (!Number.isFinite(qtyNum) || qtyNum <= 0) {
      setError('Quantity must be a positive number.');
      return;
    }
    const valNum = Number(estimatedValue || 0);
    if (!Number.isFinite(valNum) || valNum < 0) {
      setError('Estimated value cannot be negative.');
      return;
    }

    setSaving(true);
    try {
      await onSubmit(
        {
          name: name.trim(),
          category,
          storageZone,
          quantity: qtyNum,
          unit: unit.trim() || 'pcs',
          mfgDate: mfgDate || null,
          expiryDate,
          batchNumber: batchNumber.trim() || null,
          estimatedValue: valNum,
          notes: notes.trim(),
          imageUrl,
          isDemo: editingProduct ? editingProduct.isDemo : false,
        },
        editingProduct?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {editingProduct ? 'Edit Product' : 'Add New Product'}
            </h2>
            <p className="text-xs text-slate-500">
              Track expiry dates accurately. Fields marked * are required.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700">
              {error}
            </div>
          )}

          {category === 'Medicine' && (
            <div className="flex items-start gap-2.5 rounded-xl border border-purple-200 bg-purple-50 px-3.5 py-2.5 text-xs text-purple-900">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-purple-600" />
              <span>
                Medicine items are tracked for expiry reminders only. Always consult a pharmacist or healthcare professional before using any medicine.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Product Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Whole Fresh Milk"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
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
                  if (!editingProduct) {
                    setStorageZone(defaultZoneForCategory(nextCat));
                  }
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

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Quantity *
                </label>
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
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                >
                  {DEFAULT_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Manufacturing Date (MFG)
              </label>
              <input
                type="date"
                value={mfgDate}
                onChange={(e) => setMfgDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Expiry Date (EXP) *
              </label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Batch Number (optional)
              </label>
              <input
                type="text"
                value={batchNumber}
                onChange={(e) => setBatchNumber(e.target.value)}
                placeholder="e.g. MLK-2026-A4"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Estimated Value ({CURRENCY_META[currency].symbol})
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={estimatedValue}
                onChange={(e) => setEstimatedValue(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Product Photo (optional)
              </label>
              <div className="flex items-center gap-3">
                {imageUrl && (
                  <img
                    src={imageUrl}
                    alt="Product preview"
                    className="h-12 w-12 rounded-xl border border-slate-200 object-cover"
                  />
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => handleImageFile(e.target.files?.[0])}
                  className="text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
                />
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => setImageUrl(null)}
                    className="text-xs font-medium text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Notes</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Storage instructions, opened date, etc."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="gradient-brand inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 hover:opacity-95 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingProduct ? 'Save Changes' : 'Add Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
