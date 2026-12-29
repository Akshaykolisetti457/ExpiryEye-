import { useCallback, useEffect, useState } from 'react';
import type {
  AccentTheme,
  AiModeInfo,
  AnalyticsResponse,
  AppPage,
  AppSettings,
  Category,
  NotificationsResponse,
  Product,
  ProductPayload,
  ProductStatus,
  RecommendationsResponse,
  ShoppingItem,
  ThemeMode,
} from './types';
import { api } from './lib/api';
import { notifyUrgentItemsOnce } from './lib/notifications';
import { applyTheme, loadSavedTheme } from './lib/theme';
import { formatCurrency } from './lib/expiry';
import { Layout } from './components/Layout';
import { ProductModal } from './components/ProductModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { CommandPalette } from './components/CommandPalette';
import { ToastContainer, type ToastItem, type ToastType } from './components/Toast';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { ScanPage } from './pages/ScanPage';
import { InventoryPage } from './pages/InventoryPage';
import { CalendarPage } from './pages/CalendarPage';
import { RecommendationsPage } from './pages/RecommendationsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ShoppingListPage } from './pages/ShoppingListPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { SettingsPage } from './pages/SettingsPage';

export function App() {
  const [showLanding, setShowLanding] = useState(true);
  const [currentPage, setCurrentPage] = useState<AppPage>('dashboard');

  const [products, setProducts] = useState<Product[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [recommendations, setRecommendations] = useState<RecommendationsResponse | null>(null);
  const [notifications, setNotifications] = useState<NotificationsResponse | null>(null);
  const [shoppingItems, setShoppingItems] = useState<ShoppingItem[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [aiMode, setAiMode] = useState<AiModeInfo | null>(null);
  const [databaseInfo, setDatabaseInfo] = useState('SQLite (persistent local file)');

  // Theme & Command Palette
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => loadSavedTheme().mode);
  const [accentTheme, setAccentTheme] = useState<AccentTheme>(() => loadSavedTheme().accent);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [recLoading, setRecLoading] = useState(false);

  // Modals & Toasts
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback((type: ToastType, message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    applyTheme(themeMode, accentTheme);
  }, [themeMode, accentTheme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowLanding(false);
        setPaletteOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const refreshCore = useCallback(async () => {
    try {
      const [prodRes, analRes, notifRes, setRes, shopRes] = await Promise.all([
        api.listProducts({ status: 'all' }),
        api.getAnalytics(),
        api.getNotifications(),
        api.getSettings(),
        api.listShopping(),
      ]);
      setProducts(prodRes.products);
      setAnalytics(analRes);
      setNotifications(notifRes);
      setSettings(setRes.settings);
      setAiMode(setRes.aiMode);
      setDatabaseInfo(setRes.database);
      setShoppingItems(shopRes.items);

      // Fire browser notifications for urgent items once per day if permitted
      notifyUrgentItemsOnce(notifRes.notifications);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Failed to connect to ExpiryEye server.');
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  const refreshRecommendations = useCallback(async () => {
    setRecLoading(true);
    try {
      const rec = await api.getRecommendations();
      setRecommendations(rec);
      setAiMode(rec.aiMode);
    } catch {
      // keep existing recs if transient error
    } finally {
      setRecLoading(false);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    await Promise.all([refreshCore(), refreshRecommendations()]);
  }, [refreshCore, refreshRecommendations]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const handleSaveProduct = async (payload: ProductPayload, id?: string) => {
    if (id) {
      await api.updateProduct(id, payload);
      pushToast('success', `Updated "${payload.name}"`);
    } else {
      await api.createProduct(payload);
      pushToast('success', `Added "${payload.name}" to your inventory`);
    }
    await refreshAll();
  };

  const handleStatusChange = async (product: Product, status: ProductStatus) => {
    try {
      await api.updateProductStatus(product.id, status);
      const curr = settings?.currency ?? 'USD';
      const label =
        status === 'consumed'
          ? `Saved ${formatCurrency(product.estimatedValue, curr)} from waste! Marked "${product.name}" consumed.`
          : status === 'discarded'
          ? `Marked "${product.name}" as discarded.`
          : `Restored "${product.name}" to active inventory.`;
      pushToast(status === 'consumed' ? 'success' : 'info', label);
      await refreshAll();
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  const handleAddShopping = async (payload: {
    name: string;
    category: Category;
    quantity: number;
    unit: string;
    reason?: string;
    sourceProductId?: string | null;
  }) => {
    try {
      await api.addShoppingItem(payload);
      const shopRes = await api.listShopping();
      setShoppingItems(shopRes.items);
      pushToast('success', `Added "${payload.name}" to your Restock List!`);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Failed to add shopping item.');
    }
  };

  const handleToggleShopping = async (id: string) => {
    try {
      await api.toggleShoppingItem(id);
      const shopRes = await api.listShopping();
      setShoppingItems(shopRes.items);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Failed to update shopping item.');
    }
  };

  const handleDeleteShopping = async (id: string) => {
    try {
      await api.deleteShoppingItem(id);
      const shopRes = await api.listShopping();
      setShoppingItems(shopRes.items);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Failed to remove shopping item.');
    }
  };

  const handleClearCheckedShopping = async () => {
    try {
      await api.clearCheckedShopping();
      const shopRes = await api.listShopping();
      setShoppingItems(shopRes.items);
      pushToast('info', 'Cleared checked items.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Failed to clear items.');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setConfirmBusy(true);
    try {
      await api.deleteProduct(deleteTarget.id);
      pushToast('success', `Deleted "${deleteTarget.name}"`);
      setDeleteTarget(null);
      await refreshAll();
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Failed to delete product.');
    } finally {
      setConfirmBusy(false);
    }
  };

  const handleResetDemo = async () => {
    setConfirmBusy(true);
    try {
      await api.resetDemoData();
      setResetConfirmOpen(false);
      pushToast('success', 'Demo dataset restored!');
      await refreshAll();
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Failed to reset demo data.');
    } finally {
      setConfirmBusy(false);
    }
  };

  const handleSaveSettings = async (patch: Partial<AppSettings>) => {
    try {
      const res = await api.updateSettings(patch);
      setSettings(res.settings);
      setAiMode(res.aiMode);
      pushToast('success', 'Settings saved!');
      const notifRes = await api.getNotifications();
      setNotifications(notifRes);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Failed to save settings.');
    }
  };

  const handleMarkRead = async (id: string) => {
    try {
      await api.markNotificationRead(id);
      const notifRes = await api.getNotifications();
      setNotifications(notifRes);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Failed to update alert.');
    }
  };

  const handleDismissNotif = async (id: string) => {
    try {
      await api.dismissNotification(id);
      const notifRes = await api.getNotifications();
      setNotifications(notifRes);
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Failed to dismiss alert.');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      const notifRes = await api.getNotifications();
      setNotifications(notifRes);
      pushToast('success', 'All notifications marked as read.');
    } catch (err) {
      pushToast('error', err instanceof Error ? err.message : 'Failed to mark all read.');
    }
  };

  const currency = settings?.currency ?? 'USD';

  if (showLanding) {
    return (
      <>
        <LandingPage
          onGetStarted={() => {
            setCurrentPage('dashboard');
            setShowLanding(false);
          }}
          onOpenScan={() => {
            setCurrentPage('scan');
            setShowLanding(false);
          }}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <>
      <Layout
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        onBackToLanding={() => setShowLanding(true)}
        onOpenAddProduct={() => {
          setEditingProduct(null);
          setModalOpen(true);
        }}
        onOpenCommandPalette={() => setPaletteOpen(true)}
        themeMode={themeMode}
        onToggleTheme={() => setThemeMode((m) => (m === 'dark' ? 'light' : 'dark'))}
        unreadNotifications={notifications?.unreadCount ?? 0}
        shoppingCount={shoppingItems.filter((i) => !i.isChecked).length}
        householdName={settings?.householdName ?? 'My Household'}
        aiMode={aiMode}
        hasDemoData={Boolean(analytics?.totals.hasDemoData)}
      >
        {currentPage === 'dashboard' && (
          <DashboardPage
            analytics={analytics}
            products={products}
            recommendations={recommendations}
            currency={currency}
            loading={loading}
            onNavigate={setCurrentPage}
            onStatusChange={handleStatusChange}
          />
        )}

        {currentPage === 'scan' && (
          <ScanPage
            currency={currency}
            onSaveProduct={async (payload) => {
              await handleSaveProduct(payload);
              setCurrentPage('inventory');
            }}
            onNotify={pushToast}
          />
        )}

        {currentPage === 'inventory' && (
          <InventoryPage
            products={products}
            currency={currency}
            onAdd={() => {
              setEditingProduct(null);
              setModalOpen(true);
            }}
            onEdit={(p) => {
              setEditingProduct(p);
              setModalOpen(true);
            }}
            onDelete={(p) => setDeleteTarget(p)}
            onStatusChange={handleStatusChange}
            onAddToRestock={async (p) => {
              await handleAddShopping({
                name: p.name,
                category: p.category,
                quantity: p.quantity,
                unit: p.unit,
                sourceProductId: p.id,
                reason: p.isExpired ? 'Replace expired item' : 'Restock soon',
              });
            }}
            onNotify={pushToast}
          />
        )}

        {currentPage === 'calendar' && (
          <CalendarPage
            products={products}
            onEdit={(p) => {
              setEditingProduct(p);
              setModalOpen(true);
            }}
            onStatusChange={handleStatusChange}
          />
        )}

        {currentPage === 'recommendations' && (
          <RecommendationsPage
            recommendations={recommendations}
            currency={currency}
            loading={recLoading}
            onRefresh={refreshRecommendations}
            onStatusChange={handleStatusChange}
          />
        )}

        {currentPage === 'analytics' && (
          <AnalyticsPage analytics={analytics} currency={currency} loading={loading} />
        )}

        {currentPage === 'shopping' && (
          <ShoppingListPage
            items={shoppingItems}
            lowProducts={products.filter(
              (p) =>
                p.status !== 'active' ||
                p.expiryStatus === 'expired' ||
                p.expiryStatus === 'expiring_soon'
            )}
            onAdd={handleAddShopping}
            onToggle={handleToggleShopping}
            onDelete={handleDeleteShopping}
            onClearChecked={handleClearCheckedShopping}
          />
        )}

        {currentPage === 'notifications' && (
          <NotificationsPage
            data={notifications}
            onMarkRead={handleMarkRead}
            onDismiss={handleDismissNotif}
            onMarkAllRead={handleMarkAllRead}
            onNotify={pushToast}
          />
        )}

        {currentPage === 'settings' && (
          <SettingsPage
            settings={settings}
            aiMode={aiMode}
            databaseInfo={databaseInfo}
            themeMode={themeMode}
            accentTheme={accentTheme}
            onChangeThemeMode={setThemeMode}
            onChangeAccentTheme={setAccentTheme}
            onSaveSettings={handleSaveSettings}
            onRequestResetDemo={() => setResetConfirmOpen(true)}
          />
        )}
      </Layout>

      <CommandPalette
        open={paletteOpen}
        products={products}
        themeMode={themeMode}
        onClose={() => setPaletteOpen(false)}
        onNavigate={setCurrentPage}
        onAddProduct={() => {
          setEditingProduct(null);
          setModalOpen(true);
        }}
        onToggleTheme={() => setThemeMode((m) => (m === 'dark' ? 'light' : 'dark'))}
        onSelectProduct={(p) => {
          setEditingProduct(p);
          setModalOpen(true);
        }}
      />

      <ProductModal
        open={modalOpen}
        editingProduct={editingProduct}
        currency={currency}
        onClose={() => {
          setModalOpen(false);
          setEditingProduct(null);
        }}
        onSubmit={handleSaveProduct}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Product"
        description={
          deleteTarget
            ? `Are you sure you want to permanently delete "${deleteTarget.name}" from your inventory?`
            : ''
        }
        confirmLabel="Delete"
        destructive
        busy={confirmBusy}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset to Demo Data"
        description="This will replace all current products and alert states with the original 6 active demo items and sample analytics history."
        confirmLabel="Reset Demo Data"
        busy={confirmBusy}
        onConfirm={handleResetDemo}
        onCancel={() => setResetConfirmOpen(false)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default App;
