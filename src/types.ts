export type Category =
  | 'Grocery'
  | 'Dairy'
  | 'Medicine'
  | 'Household'
  | 'Beverages'
  | 'Personal Care';

export type StorageZone =
  | 'Fridge'
  | 'Freezer'
  | 'Pantry'
  | 'Medicine Cabinet'
  | 'Bathroom'
  | 'Other';

export type ThemeMode = 'light' | 'dark';
export type AccentTheme = 'indigo' | 'emerald' | 'ocean';

export type ProductStatus = 'active' | 'consumed' | 'discarded';
export type ExpiryStatus = 'safe' | 'upcoming' | 'expiring_soon' | 'expired';
export type CurrencyCode = 'USD' | 'INR' | 'EUR' | 'GBP';

export type AppPage =
  | 'dashboard'
  | 'scan'
  | 'inventory'
  | 'calendar'
  | 'recommendations'
  | 'analytics'
  | 'shopping'
  | 'notifications'
  | 'settings';

export interface Product {
  id: string;
  name: string;
  category: Category;
  storageZone: StorageZone;
  quantity: number;
  unit: string;
  mfgDate: string | null;
  expiryDate: string;
  batchNumber: string | null;
  estimatedValue: number;
  status: ProductStatus;
  statusChangedAt: string | null;
  notes: string;
  imageUrl: string | null;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
  daysRemaining: number | null;
  expiryStatus: ExpiryStatus;
  expiryStatusLabel: string;
  isMedicine: boolean;
  isExpired: boolean;
}

export interface ProductPayload {
  name: string;
  category: Category;
  storageZone?: StorageZone;
  quantity: number;
  unit: string;
  mfgDate?: string | null;
  expiryDate: string;
  batchNumber?: string | null;
  estimatedValue: number;
  notes?: string;
  imageUrl?: string | null;
  isDemo?: boolean;
}

export interface AiModeInfo {
  geminiEnabled: boolean;
  provider: 'gemini' | 'local';
  model: string;
}

export interface ExtractionResult {
  productName: string;
  category: Category;
  mfgDate: string | null;
  expiryDate: string | null;
  batchNumber: string | null;
  confidence: number;
  uncertainFields: string[];
  warnings: string[];
  source: 'gemini' | 'local-parser';
  rawDates?: {
    mfgMatched: string | null;
    expMatched: string | null;
  };
}

export interface RecipeSuggestion {
  id: string;
  title: string;
  prepTime: string;
  difficulty: 'Easy' | 'Medium';
  ingredientsUsed: string[];
  extraStaples?: string[];
  instructions: string;
  urgencyNote: string;
  source: 'gemini' | 'local';
}

export interface RecommendationsResponse {
  aiMode: AiModeInfo;
  safetyNotice: string;
  consumeFirst: Array<{
    rank: number;
    product: Product;
    urgency: 'critical' | 'high' | 'medium' | 'low';
    reason: string;
  }>;
  wasteRiskItems: Product[];
  estimatedWasteAtRisk: number;
  expiredDoNotConsume: Product[];
  medicineNotices: Array<{
    product: Product;
    guidance: string;
  }>;
  householdReminders: Product[];
  duplicateInsights: Array<{
    firstProductId: string;
    firstProductName: string;
    firstDaysRemaining: number | null;
    secondProductId: string;
    secondProductName: string;
    secondDaysRemaining: number | null;
    message: string;
  }>;
  recipes: RecipeSuggestion[];
}

export interface EcoImpact {
  co2KgAvoided: number;
  waterLitersSaved: number;
  foodItemsSaved: number;
  equivalentCarKm: number;
  equivalentShowerMinutes: number;
}

export interface ShoppingItem {
  id: string;
  name: string;
  category: Category;
  quantity: number;
  unit: string;
  isChecked: boolean;
  sourceProductId: string | null;
  reason: string;
  createdAt: string;
}

export interface AnalyticsResponse {
  totals: {
    totalTracked: number;
    safe: number;
    upcoming: number;
    expiringSoon: number;
    expired: number;
    consumedCount: number;
    discardedCount: number;
    estimatedMoneySaved: number;
    estimatedMoneyLost: number;
    activeInventoryValue: number;
    valueAtRisk: number;
    wastePreventionRate: number;
    demoActiveCount: number;
    hasDemoData: boolean;
  };
  ecoImpact: EcoImpact;
  charts: {
    productsByCategory: Array<{ category: string; count: number }>;
    monthlyExpiryTrends: Array<{ month: string; monthKey: string; count: number; expired: number }>;
    monthlyWasteReduction: Array<{
      month: string;
      monthKey: string;
      consumed: number;
      discarded: number;
      savedValue: number;
      wastedValue: number;
      preventionPct: number;
    }>;
    statusDistribution: Array<{ name: string; value: number; key: string; color: string }>;
  };
  recentHistory: Product[];
}

export interface AppNotification {
  id: string;
  productId: string;
  productName: string;
  category: Category;
  expiryDate: string;
  daysRemaining: number;
  tier: string;
  severity: 'critical' | 'urgent' | 'high' | 'warning' | 'info';
  title: string;
  message: string;
  isMedicine: boolean;
  isRead: boolean;
  isDemo: boolean;
}

export interface NotificationsResponse {
  notifications: AppNotification[];
  unreadCount: number;
  thresholds: number[];
}

export interface AppSettings {
  currency: CurrencyCode;
  reminderDays: number[];
  browserNotifications: boolean;
  householdName: string;
  updatedAt: string;
}

export interface SettingsResponse {
  settings: AppSettings;
  aiMode: AiModeInfo;
  database: string;
}
