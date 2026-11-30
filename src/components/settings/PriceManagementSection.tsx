import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Edit3,
  Image as ImageIcon,
  IndianRupee,
  Package,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../../services/api';
import { Category, Product, ProductVariant } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { useConnection } from '../../contexts/ConnectionContext';
import { useNotification } from '../../contexts/NotificationContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { formatRelativeTime } from '../../utils/orderUi';

const PRODUCT_IMAGE_PRESETS = [
  { label: 'Curry Cut', url: '/images/products/chicken-curry-cut.jpg' },
  { label: 'Curry Pieces', url: '/images/products/chicken-curry.jpg' },
  { label: 'Boneless Cubes', url: '/images/products/chicken-boneless-cubes.jpg' },
  { label: 'Breast Fillet', url: '/images/products/chicken-breast-fillet.jpg' },
  { label: 'Drumsticks', url: '/images/products/chicken-leg-drumsticks.jpg' },
  { label: 'Wings', url: '/images/products/chicken-wings.jpg' },
  { label: 'Thigh Cuts', url: '/images/products/chicken-thigh-quarters.jpg' },
  { label: '65 Fry Pieces', url: '/images/products/chicken-65-fry.jpg' },
  { label: 'Biryani Cut', url: '/images/products/chicken-biryani.jpg' },
  { label: 'Lollipop', url: '/images/products/chicken-lollipop.jpg' },
  { label: 'Keema / Minced', url: '/images/products/chicken-minced.jpg' },
  { label: 'Liver', url: '/images/products/chicken-liver.jpg' },
  { label: 'Chicken Feet', url: '/images/products/chicken-feet.jpg' },
];

const CUT_OPTIONS = [
  { id: 'curry_medium', label: 'Medium Curry' },
  { id: 'curry_small', label: 'Small Curry' },
  { id: 'chukka_cut', label: 'Chukka' },
  { id: 'fry_bite_size', label: '65 Fry Bite' },
  { id: 'boneless_cubes', label: 'Boneless Cubes' },
  { id: 'drumstick_cut', label: 'Drumstick' },
  { id: 'wings_cut', label: 'Wings' },
  { id: 'standard_cut', label: 'Standard Cut' },
];

interface NewVariantDraft {
  key: string;
  weightGrams: string;
  weightLabelEn: string;
  weightLabelTa: string;
  price: string;
  stockCount: string;
}

const createInitialVariants = (): NewVariantDraft[] => [
  {
    key: 'v1',
    weightGrams: '500',
    weightLabelEn: '500g',
    weightLabelTa: '500 கிராம்',
    price: '',
    stockCount: '30',
  },
  {
    key: 'v2',
    weightGrams: '1000',
    weightLabelEn: '1 kg',
    weightLabelTa: '1 கிலோ',
    price: '',
    stockCount: '25',
  },
];

export const PriceManagementSection: React.FC = () => {
  const { user } = useAuth();
  const { isOffline } = useConnection();
  const { addToast } = useNotification();
  const { language, t } = useLanguage();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  // Inline price edit state
  const [editingVariantId, setEditingVariantId] = useState<string | null>(null);
  const [draftPrice, setDraftPrice] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [savingVariantId, setSavingVariantId] = useState<string | null>(null);
  const [recentlySavedIds, setRecentlySavedIds] = useState<Record<string, boolean>>({});
  const [togglingProductId, setTogglingProductId] = useState<string | null>(null);

  // Add New Product modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newNameEn, setNewNameEn] = useState('');
  const [newNameTa, setNewNameTa] = useState('');
  const [newCategoryId, setNewCategoryId] = useState('');
  const [newImageUrl, setNewImageUrl] = useState(PRODUCT_IMAGE_PRESETS[0].url);
  const [newShortDescEn, setNewShortDescEn] = useState('');
  const [newShortDescTa, setNewShortDescTa] = useState('');
  const [newAllowSkin, setNewAllowSkin] = useState(false);
  const [newCuts, setNewCuts] = useState<string[]>(['curry_medium', 'curry_small']);
  const [newVariants, setNewVariants] = useState<NewVariantDraft[]>(createInitialVariants);
  const [formError, setFormError] = useState<string | null>(null);
  const [creatingProduct, setCreatingProduct] = useState(false);

  const canModifyPrices = user?.role !== 'STAFF';

  const loadCatalog = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      setLoadError(null);
      try {
        const [cats, prods] = await Promise.all([
          api.getAdminCategories(),
          api.getAdminProducts(),
        ]);
        setCategories(cats);
        setProducts(prods);
        setNewCategoryId((prev) => prev || cats[0]?.id || '');
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Unable to load product catalogue.';
        setLoadError(msg);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    loadCatalog(false);
  }, [loadCatalog]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== 'ALL' && p.categoryId !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.nameEn.toLowerCase().includes(q) ||
        p.nameTa.toLowerCase().includes(q) ||
        (p.categoryNameEn || '').toLowerCase().includes(q)
      );
    });
  }, [products, selectedCategory, searchQuery]);

  const startEditVariant = (variant: ProductVariant) => {
    if (!canModifyPrices || isOffline || savingVariantId) return;
    setEditingVariantId(variant.id);
    setDraftPrice(String(variant.price));
    setEditError(null);
  };

  const cancelEditVariant = () => {
    setEditingVariantId(null);
    setDraftPrice('');
    setEditError(null);
  };

  const saveVariantPrice = async (product: Product, variant: ProductVariant) => {
    if (!canModifyPrices || isOffline || savingVariantId) return;

    const parsed = Number(draftPrice.trim());
    if (!draftPrice.trim() || !Number.isFinite(parsed) || parsed <= 0 || parsed > 50000) {
      setEditError(
        language === 'ta'
          ? '₹1 முதல் ₹50,000 வரை சரியான விலையை உள்ளிடவும்.'
          : 'Enter a valid price between ₹1 and ₹50,000.'
      );
      return;
    }

    const rounded = Math.round(parsed * 100) / 100;
    if (rounded === variant.price) {
      cancelEditVariant();
      return;
    }

    setSavingVariantId(variant.id);
    setEditError(null);
    try {
      const updatedProduct = await api.updateProductVariant(product.id, variant.id, {
        price: rounded,
      });
      setProducts((prev) =>
        prev.map((item) => (item.id === updatedProduct.id ? updatedProduct : item))
      );
      setEditingVariantId(null);
      setDraftPrice('');
      setRecentlySavedIds((prev) => ({ ...prev, [variant.id]: true }));
      window.setTimeout(() => {
        setRecentlySavedIds((prev) => {
          const next = { ...prev };
          delete next[variant.id];
          return next;
        });
      }, 3500);
      addToast(
        'success',
        'Price Updated',
        'விலை புதுப்பிக்கப்பட்டது',
        `${product.nameEn} (${variant.weightLabelEn}) updated to ₹${rounded}. App B customers see this price automatically.`,
        `${product.nameTa} (${variant.weightLabelTa}) விலை ₹${rounded} ஆக சேமிக்கப்பட்டது.`
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to save price update.';
      setEditError(msg);
      addToast('error', 'Update Failed', 'புதுப்பிப்பு தோல்வி', msg, msg);
    } finally {
      setSavingVariantId(null);
    }
  };

  const handleToggleProductAvailability = async (product: Product) => {
    if (!canModifyPrices || isOffline || togglingProductId) return;
    setTogglingProductId(product.id);
    try {
      const updated = await api.toggleProductAvailability(product.id, !product.isAvailable);
      setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      addToast(
        'info',
        updated.isAvailable ? 'Product Active' : 'Product Hidden',
        updated.isAvailable ? 'பொருள் செயலில்' : 'பொருள் மறைக்கப்பட்டது',
        `${updated.nameEn} is now ${updated.isAvailable ? 'visible in App B' : 'hidden from App B'}.`
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to update availability.';
      addToast('error', 'Action Failed', 'தோல்வி', msg, msg);
    } finally {
      setTogglingProductId(null);
    }
  };

  const openAddProductModal = () => {
    setFormError(null);
    setNewNameEn('');
    setNewNameTa('');
    setNewCategoryId(categories[0]?.id || '');
    setNewImageUrl(PRODUCT_IMAGE_PRESETS[0].url);
    setNewShortDescEn('');
    setNewShortDescTa('');
    setNewAllowSkin(false);
    setNewCuts(['curry_medium', 'curry_small']);
    setNewVariants(createInitialVariants());
    setShowAddModal(true);
  };

  const addVariantRow = () => {
    if (newVariants.length >= 6) return;
    setNewVariants((prev) => [
      ...prev,
      {
        key: `v_${Date.now()}_${prev.length}`,
        weightGrams: '',
        weightLabelEn: '',
        weightLabelTa: '',
        price: '',
        stockCount: '25',
      },
    ]);
  };

  const removeVariantRow = (key: string) => {
    if (newVariants.length <= 1) return;
    setNewVariants((prev) => prev.filter((v) => v.key !== key));
  };

  const updateVariantRow = (key: string, field: keyof NewVariantDraft, value: string) => {
    setNewVariants((prev) =>
      prev.map((row) => {
        if (row.key !== key) return row;
        const next = { ...row, [field]: value };
        if (field === 'weightGrams') {
          const grams = Number(value);
          if (Number.isInteger(grams) && grams >= 50) {
            next.weightLabelEn =
              grams >= 1000 && grams % 1000 === 0 ? `${grams / 1000} kg` : `${grams}g`;
            next.weightLabelTa =
              grams >= 1000 && grams % 1000 === 0 ? `${grams / 1000} கிலோ` : `${grams} கிராம்`;
          }
        }
        return next;
      })
    );
  };

  const toggleCutSelection = (cutId: string) => {
    setNewCuts((prev) =>
      prev.includes(cutId)
        ? prev.length > 1
          ? prev.filter((c) => c !== cutId)
          : prev
        : [...prev, cutId]
    );
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canModifyPrices || isOffline || creatingProduct) return;
    setFormError(null);

    const trimmedName = newNameEn.trim();
    if (trimmedName.length < 2) {
      setFormError('Please enter a valid English product name (at least 2 characters).');
      return;
    }

    const dupLocal = products.find(
      (p) => p.nameEn.toLowerCase() === trimmedName.toLowerCase()
    );
    if (dupLocal) {
      setFormError(`"${dupLocal.nameEn}" already exists in the catalogue.`);
      return;
    }

    if (!newCategoryId) {
      setFormError('Please choose a product category.');
      return;
    }

    const cleanImage = newImageUrl.trim();
    if (!cleanImage || (!cleanImage.startsWith('/images/') && !cleanImage.startsWith('https://'))) {
      setFormError('Select a product photo or enter a valid /images/... or https:// image URL.');
      return;
    }

    const seenWeights = new Set<number>();
    const parsedVariants: Array<{
      weightGrams: number;
      weightLabelEn: string;
      weightLabelTa: string;
      price: number;
      stockCount: number;
    }> = [];

    for (const row of newVariants) {
      const grams = Number(row.weightGrams);
      const price = Number(row.price);
      const stock = Number(row.stockCount || '30');

      if (!Number.isInteger(grams) || grams < 50 || grams > 25000) {
        setFormError('Each weight option must be between 50g and 25,000g.');
        return;
      }
      if (seenWeights.has(grams)) {
        setFormError(`Duplicate weight option (${grams}g). Keep each package weight unique.`);
        return;
      }
      seenWeights.add(grams);

      if (!Number.isFinite(price) || price <= 0 || price > 50000) {
        setFormError(`Enter a valid positive price for ${grams}g (₹1 to ₹50,000).`);
        return;
      }
      if (!Number.isInteger(stock) || stock < 0) {
        setFormError(`Enter a valid stock count for ${grams}g.`);
        return;
      }

      parsedVariants.push({
        weightGrams: grams,
        weightLabelEn: row.weightLabelEn.trim() || `${grams}g`,
        weightLabelTa: row.weightLabelTa.trim() || `${grams} கிராம்`,
        price: Math.round(price * 100) / 100,
        stockCount: stock,
      });
    }

    setCreatingProduct(true);
    try {
      const created = await api.createProduct({
        nameEn: trimmedName,
        nameTa: newNameTa.trim() || trimmedName,
        categoryId: newCategoryId,
        imageUrl: cleanImage,
        shortDescEn: newShortDescEn.trim(),
        shortDescTa: newShortDescTa.trim(),
        allowSkinSelection: newAllowSkin,
        supportedCuts: newCuts,
        isAvailable: true,
        variants: parsedVariants,
      });

      setProducts((prev) => [...prev, created]);
      setShowAddModal(false);
      addToast(
        'success',
        'Product Added',
        'புதிய பொருள் சேர்க்கப்பட்டது',
        `${created.nameEn} is now saved and live in App B.`,
        `${created.nameTa} வெற்றிகரமாக சேர்க்கப்பட்டது.`
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to create product.';
      setFormError(msg);
      addToast('error', 'Creation Failed', 'சேர்க்க முடியவில்லை', msg, msg);
    } finally {
      setCreatingProduct(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Controls Card */}
      <div className="bg-surface-card border border-line rounded-2xl p-4 sm:p-5 space-y-4 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-line">
          <div>
            <h3 className="font-heading font-bold text-lg uppercase tracking-wide text-ink-primary flex items-center gap-2">
              <IndianRupee className="w-5 h-5 text-raakky-red" />
              <span>{t.priceManagement}</span>
            </h3>
            <p className="text-xs text-ink-muted mt-0.5">
              Changes save directly to Raakky D1 and sync live to App B without redeployment.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadCatalog(true)}
              disabled={refreshing || isOffline}
              className="min-h-[40px] px-3 py-2 rounded-xl bg-surface-subtle hover:bg-line border border-line text-ink-primary text-xs font-bold inline-flex items-center gap-1.5 transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{t.refresh}</span>
            </button>

            {canModifyPrices && (
              <button
                type="button"
                onClick={openAddProductModal}
                disabled={isOffline || loading}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-raakky-red hover:bg-raakky-red-dark disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 transition shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Product</span>
              </button>
            )}
          </div>
        </div>

        {!canModifyPrices && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>Only shop owners or managers can edit prices or add new products.</span>
          </div>
        )}

        {/* Search + Category Filter */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chicken cuts (English or Tamil)..."
              className="w-full min-h-[40px] bg-surface-bg border border-line-strong rounded-xl pl-9 pr-3 py-2 text-xs sm:text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-raakky-red/25 focus:border-raakky-red"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
            <button
              type="button"
              onClick={() => setSelectedCategory('ALL')}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                selectedCategory === 'ALL'
                  ? 'bg-raakky-red text-white'
                  : 'bg-surface-subtle border border-line text-ink-secondary hover:text-ink-primary'
              }`}
            >
              All ({products.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                  selectedCategory === cat.id
                    ? 'bg-raakky-red text-white'
                    : 'bg-surface-subtle border border-line text-ink-secondary hover:text-ink-primary'
                }`}
              >
                {language === 'ta' ? cat.nameTa : cat.nameEn}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Loading / Error / Empty */}
      {loading ? (
        <div className="bg-surface-card border border-line rounded-2xl p-8 text-center text-xs text-ink-muted">
          Loading live product catalogue...
        </div>
      ) : loadError ? (
        <div className="bg-surface-card border border-red-300 dark:border-red-800 rounded-2xl p-6 text-center space-y-3">
          <AlertCircle className="w-7 h-7 text-raakky-red mx-auto" />
          <p className="text-sm font-semibold text-ink-primary">{loadError}</p>
          <button
            type="button"
            onClick={() => loadCatalog(false)}
            className="min-h-[38px] px-4 py-1.5 rounded-xl bg-raakky-red text-white text-xs font-bold"
          >
            {t.retry}
          </button>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-surface-card border border-line rounded-2xl p-8 text-center space-y-2">
          <Package className="w-8 h-8 text-ink-muted mx-auto" />
          <p className="text-sm font-semibold text-ink-primary">No matching products found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredProducts.map((product) => (
            <div
              key={product.id}
              className="bg-surface-card border border-line rounded-2xl p-4 shadow-card space-y-3"
            >
              {/* Product Row Header */}
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <img
                    src={product.imageUrl}
                    alt={product.nameEn}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src =
                        '/images/products/chicken-curry-cut.jpg';
                    }}
                    className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-cover bg-surface-subtle border border-line flex-shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-bold text-sm sm:text-base text-ink-primary truncate">
                        {product.nameEn}
                      </h4>
                      {product.categoryNameEn && (
                        <span className="px-2 py-0.5 rounded-md bg-surface-subtle border border-line text-[11px] font-semibold text-ink-secondary">
                          {product.categoryNameEn}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-ink-muted truncate">{product.nameTa}</p>
                    <p className="text-[11px] text-ink-muted mt-0.5">
                      Last updated:{' '}
                      <span
                        title={
                          product.updatedAt
                            ? new Date(product.updatedAt).toLocaleString('en-IN')
                            : ''
                        }
                        className="font-medium text-ink-secondary"
                      >
                        {product.updatedAt
                          ? `${formatRelativeTime(product.updatedAt)} · ${new Date(
                              product.updatedAt
                            ).toLocaleDateString('en-IN')}`
                          : 'Synced'}
                      </span>
                    </p>
                  </div>
                </div>

                {canModifyPrices && (
                  <button
                    type="button"
                    disabled={togglingProductId === product.id || isOffline}
                    onClick={() => handleToggleProductAvailability(product)}
                    className={`min-h-[34px] px-3 py-1 rounded-full text-[11px] font-bold border transition ${
                      product.isAvailable
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                        : 'bg-surface-subtle border-line-strong text-ink-muted'
                    }`}
                  >
                    {product.isAvailable ? 'Active in App B' : 'Hidden in App B'}
                  </button>
                )}
              </div>

              {/* Variants List */}
              <div className="divide-y divide-line border border-line rounded-xl bg-surface-bg overflow-hidden">
                {product.variants.map((variant) => {
                  const isEditingThis = editingVariantId === variant.id;
                  const isSavingThis = savingVariantId === variant.id;
                  const isSavedJustNow = !!recentlySavedIds[variant.id];

                  return (
                    <div
                      key={variant.id}
                      className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-[140px]">
                        <span className="px-2.5 py-1 rounded-lg bg-surface-card border border-line text-xs font-bold text-ink-primary">
                          {variant.weightLabelEn}
                        </span>
                        <span className="text-[11px] text-ink-muted">
                          Stock: {variant.stockCount}
                        </span>
                        {isSavedJustNow && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Saved
                          </span>
                        )}
                      </div>

                      {isEditingThis ? (
                        <div className="flex flex-col items-end gap-1.5">
                          <div className="flex items-center gap-2">
                            <div className="relative">
                              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-ink-muted">
                                ₹
                              </span>
                              <input
                                type="number"
                                min={1}
                                max={50000}
                                step="1"
                                autoFocus
                                value={draftPrice}
                                onChange={(e) => {
                                  setDraftPrice(e.target.value);
                                  if (editError) setEditError(null);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    saveVariantPrice(product, variant);
                                  } else if (e.key === 'Escape') {
                                    cancelEditVariant();
                                  }
                                }}
                                aria-label={`Edit price for ${product.nameEn} ${variant.weightLabelEn}`}
                                className="w-28 min-h-[36px] bg-surface-card border border-raakky-red rounded-lg pl-6 pr-2 py-1 text-sm font-bold text-ink-primary focus:outline-none"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => saveVariantPrice(product, variant)}
                              disabled={isSavingThis}
                              className="min-h-[36px] px-3 py-1 rounded-lg bg-raakky-red hover:bg-raakky-red-dark disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1 transition"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{isSavingThis ? 'Saving...' : 'Save'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={cancelEditVariant}
                              disabled={isSavingThis}
                              className="min-h-[36px] px-2.5 py-1 rounded-lg border border-line-strong text-xs font-semibold text-ink-secondary hover:text-ink-primary transition"
                            >
                              {t.cancel}
                            </button>
                          </div>
                          {editError && (
                            <p className="text-[11px] font-semibold text-raakky-red">{editError}</p>
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-extrabold text-sm sm:text-base text-ink-primary">
                            ₹{variant.price}
                          </span>
                          {canModifyPrices && (
                            <button
                              type="button"
                              onClick={() => startEditVariant(variant)}
                              disabled={isOffline || Boolean(savingVariantId)}
                              className="min-h-[34px] px-2.5 py-1 rounded-lg border border-line-strong bg-surface-card hover:border-raakky-red hover:text-raakky-red text-xs font-bold text-ink-secondary inline-flex items-center gap-1 transition disabled:opacity-45"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add New Product Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-product-modal-title"
        >
          <div className="w-full max-w-2xl bg-surface-card border border-line rounded-2xl shadow-2xl max-h-[90dvh] overflow-y-auto">
            <div className="sticky top-0 z-10 bg-surface-card border-b border-line px-4 sm:px-6 py-3.5 flex items-center justify-between">
              <div>
                <h3
                  id="add-product-modal-title"
                  className="font-heading font-bold text-lg uppercase tracking-wide text-ink-primary"
                >
                  Add New Product
                </h3>
                <p className="text-xs text-ink-muted">
                  Saved products appear immediately in App B with authoritative D1 pricing.
                </p>
              </div>
              <button
                type="button"
                onClick={() => !creatingProduct && setShowAddModal(false)}
                className="p-1.5 rounded-lg text-ink-muted hover:text-ink-primary hover:bg-surface-subtle"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateProduct} className="p-4 sm:p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-300 dark:border-red-800 text-xs text-raakky-red font-semibold flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-secondary mb-1">
                    Product Name (English) *
                  </label>
                  <input
                    type="text"
                    required
                    value={newNameEn}
                    onChange={(e) => setNewNameEn(e.target.value)}
                    placeholder="e.g., Chicken Drumettes"
                    className="w-full min-h-[42px] bg-surface-bg border border-line-strong rounded-xl px-3 py-2 text-sm text-ink-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-secondary mb-1">
                    Product Name (Tamil)
                  </label>
                  <input
                    type="text"
                    value={newNameTa}
                    onChange={(e) => setNewNameTa(e.target.value)}
                    placeholder="e.g., சிக்கன் டிரம்மெட்ஸ்"
                    className="w-full min-h-[42px] bg-surface-bg border border-line-strong rounded-xl px-3 py-2 text-sm text-ink-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-secondary mb-1">
                    Category *
                  </label>
                  <select
                    value={newCategoryId}
                    onChange={(e) => setNewCategoryId(e.target.value)}
                    required
                    className="w-full min-h-[42px] bg-surface-bg border border-line-strong rounded-xl px-3 py-2 text-sm text-ink-primary"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-secondary mb-1">
                    Image Path or URL *
                  </label>
                  <input
                    type="text"
                    required
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    placeholder="/images/products/chicken-curry-cut.jpg"
                    className="w-full min-h-[42px] bg-surface-bg border border-line-strong rounded-xl px-3 py-2 text-sm text-ink-primary font-mono"
                  />
                </div>
              </div>

              {/* Existing Image Presets */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase text-ink-muted flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Select Existing Storefront Image Asset</span>
                </span>
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  {PRODUCT_IMAGE_PRESETS.map((preset) => {
                    const selected = newImageUrl === preset.url;
                    return (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => setNewImageUrl(preset.url)}
                        className={`flex-shrink-0 flex items-center gap-1.5 pr-2.5 pl-1 py-1 rounded-xl border text-[11px] font-semibold transition ${
                          selected
                            ? 'border-raakky-red bg-raakky-red-soft text-raakky-red'
                            : 'border-line bg-surface-bg text-ink-secondary hover:text-ink-primary'
                        }`}
                      >
                        <img
                          src={preset.url}
                          alt={preset.label}
                          className="w-7 h-7 rounded-lg object-cover"
                        />
                        <span>{preset.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-secondary mb-1">
                    Short Description (EN)
                  </label>
                  <input
                    type="text"
                    value={newShortDescEn}
                    onChange={(e) => setNewShortDescEn(e.target.value)}
                    placeholder="Freshly prepared broiler cut"
                    className="w-full min-h-[40px] bg-surface-bg border border-line-strong rounded-xl px-3 py-2 text-xs text-ink-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-ink-secondary mb-1">
                    Short Description (TA)
                  </label>
                  <input
                    type="text"
                    value={newShortDescTa}
                    onChange={(e) => setNewShortDescTa(e.target.value)}
                    placeholder="புதிய பிராய்லர் சிக்கன் வெட்டு"
                    className="w-full min-h-[40px] bg-surface-bg border border-line-strong rounded-xl px-3 py-2 text-xs text-ink-primary"
                  />
                </div>
              </div>

              {/* Cut options & skin toggle */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase text-ink-secondary">
                    Supported Cuts
                  </span>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink-primary cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newAllowSkin}
                      onChange={(e) => setNewAllowSkin(e.target.checked)}
                      className="w-4 h-4 accent-raakky-red rounded"
                    />
                    <span>Allow Skin-on / Skinless choice</span>
                  </label>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CUT_OPTIONS.map((cut) => {
                    const active = newCuts.includes(cut.id);
                    return (
                      <button
                        key={cut.id}
                        type="button"
                        onClick={() => toggleCutSelection(cut.id)}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition ${
                          active
                            ? 'border-raakky-red bg-raakky-red-soft text-raakky-red'
                            : 'border-line bg-surface-bg text-ink-secondary'
                        }`}
                      >
                        {cut.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Weight & Price Variants */}
              <div className="space-y-2.5 pt-2 border-t border-line">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-ink-secondary">
                    Weight & Price Options *
                  </span>
                  <button
                    type="button"
                    onClick={addVariantRow}
                    disabled={newVariants.length >= 6}
                    className="text-xs font-bold text-raakky-red hover:underline inline-flex items-center gap-1 disabled:opacity-45"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Weight Option</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {newVariants.map((row) => (
                    <div
                      key={row.key}
                      className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-surface-bg border border-line"
                    >
                      <div className="col-span-4 sm:col-span-3">
                        <label className="block text-[10px] font-bold text-ink-muted uppercase">
                          Grams *
                        </label>
                        <input
                          type="number"
                          min={50}
                          max={25000}
                          required
                          value={row.weightGrams}
                          onChange={(e) =>
                            updateVariantRow(row.key, 'weightGrams', e.target.value)
                          }
                          placeholder="500"
                          className="w-full min-h-[36px] bg-surface-card border border-line-strong rounded-lg px-2 py-1 text-xs font-bold text-ink-primary"
                        />
                      </div>
                      <div className="col-span-4 sm:col-span-3">
                        <label className="block text-[10px] font-bold text-ink-muted uppercase">
                          Label *
                        </label>
                        <input
                          type="text"
                          required
                          value={row.weightLabelEn}
                          onChange={(e) =>
                            updateVariantRow(row.key, 'weightLabelEn', e.target.value)
                          }
                          placeholder="500g"
                          className="w-full min-h-[36px] bg-surface-card border border-line-strong rounded-lg px-2 py-1 text-xs text-ink-primary"
                        />
                      </div>
                      <div className="col-span-4 sm:col-span-3">
                        <label className="block text-[10px] font-bold text-ink-muted uppercase">
                          Price (₹) *
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={50000}
                          step="1"
                          required
                          value={row.price}
                          onChange={(e) => updateVariantRow(row.key, 'price', e.target.value)}
                          placeholder="150"
                          className="w-full min-h-[36px] bg-surface-card border border-line-strong rounded-lg px-2 py-1 text-xs font-bold text-ink-primary"
                        />
                      </div>
                      <div className="col-span-10 sm:col-span-2">
                        <label className="block text-[10px] font-bold text-ink-muted uppercase">
                          Stock
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={row.stockCount}
                          onChange={(e) =>
                            updateVariantRow(row.key, 'stockCount', e.target.value)
                          }
                          className="w-full min-h-[36px] bg-surface-card border border-line-strong rounded-lg px-2 py-1 text-xs text-ink-primary"
                        />
                      </div>
                      <div className="col-span-2 sm:col-span-1 flex justify-end pt-3">
                        <button
                          type="button"
                          onClick={() => removeVariantRow(row.key)}
                          disabled={newVariants.length <= 1}
                          className="p-1.5 rounded-lg text-ink-muted hover:text-raakky-red disabled:opacity-30"
                          aria-label="Remove weight option"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-line">
                <button
                  type="button"
                  disabled={creatingProduct}
                  onClick={() => setShowAddModal(false)}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-line-strong text-xs font-bold text-ink-secondary hover:text-ink-primary"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={creatingProduct || isOffline}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-raakky-red hover:bg-raakky-red-dark disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>{creatingProduct ? 'Saving Product...' : 'Create Product'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
