import React, { useState, useEffect, useCallback } from 'react';
import {
  UtensilsCrossed,
  Plus,
  Edit2,
  Trash2,
  CheckCircle,
  XCircle,
  IndianRupee,
  Layers,
  Image as ImageIcon,
  Save,
  X,
  RefreshCw,
  Sliders,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useNotification } from '../contexts/NotificationContext';
import { api } from '../services/api';
import { Product, ProductVariant, Category, CutType } from '../types';
import { LoadingSpinner } from '../components/common/LoadingSpinner';

export const ProductsPackages: React.FC = () => {
  const { t, language } = useLanguage();
  const { addToast } = useNotification();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Editing Product Modal State
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);

  // Variant editing state inside the modal
  const [activeVariants, setActiveVariants] = useState<ProductVariant[]>([]);

  const fetchCatalog = useCallback(async () => {
    setIsLoading(true);
    try {
      const [prods, cats] = await Promise.all([
        api.getProducts(),
        api.getCategories(),
      ]);
      setProducts(prods);
      setCategories(cats);
    } catch (err) {
      console.error('Failed to load catalogue', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog]);

  const handleToggleAvailability = async (product: Product) => {
    try {
      const updated = await api.toggleProductAvailability(product.id, !product.isAvailable);
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, isAvailable: updated.isAvailable } : p))
      );
      addToast(
        'info',
        'Product Availability Updated',
        'பொருள் இருப்பு நிலை புதுப்பிக்கப்பட்டது',
        `${product.nameEn} is now ${updated.isAvailable ? 'available' : 'unavailable'} for ordering.`,
        `${product.nameTa} தற்போது ஆர்டருக்கு ${updated.isAvailable ? 'கிடைக்கும்' : 'கிடைக்காது'}.`
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update availability';
      addToast('error', 'Update Failed', 'பிழை ஏற்பட்டது', msg, msg);
    }
  };

  const handleOpenEditModal = (product: Product) => {
    setEditingProduct({ ...product });
    setActiveVariants(JSON.parse(JSON.stringify(product.variants || [])));
    setIsNewProduct(false);
  };

  const handleOpenCreateModal = () => {
    const defaultNewProduct: Product = {
      id: `prod-${Date.now()}`,
      categoryId: categories[0]?.id || 'cat-curry-fry',
      slug: `custom-cut-${Date.now()}`,
      nameEn: '',
      nameTa: '',
      shortDescEn: '',
      shortDescTa: '',
      descriptionEn: '',
      descriptionTa: '',
      imageUrl: '/images/products/chicken-curry-cut.jpg',
      isAvailable: true,
      allowSkinSelection: false,
      supportedCuts: ['standard_cut'],
      displayOrder: products.length + 1,
      variants: [
        {
          id: `var_${Date.now()}_500`,
          productId: '',
          weightGrams: 500,
          weightLabelEn: '500g',
          weightLabelTa: '500 கிராம்',
          price: 150,
          isAvailable: true,
          stockCount: 30,
        },
        {
          id: `var_${Date.now()}_1000`,
          productId: '',
          weightGrams: 1000,
          weightLabelEn: '1 kg',
          weightLabelTa: '1 கிலோ',
          price: 290,
          isAvailable: true,
          stockCount: 25,
        },
      ],
    };
    setEditingProduct(defaultNewProduct);
    setActiveVariants(defaultNewProduct.variants);
    setIsNewProduct(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    try {
      const payload = {
        ...editingProduct,
        variants: activeVariants,
      };

      if (isNewProduct) {
        await api.createProduct(payload);
        addToast(
          'success',
          'Product Created',
          'புதிய வெட்டு வகை சேர்க்கப்பட்டது',
          `${editingProduct.nameEn} added to catalogue.`,
          `${editingProduct.nameTa} பட்டியலில் சேர்க்கப்பட்டது.`
        );
      } else {
        await api.updateProduct(editingProduct.id, payload);
        // Also update variants prices and stock
        for (const v of activeVariants) {
          await api.updateVariantPriceAndStock(editingProduct.id, v.id, {
            price: v.price,
            stockCount: v.stockCount,
            isAvailable: v.isAvailable,
          });
        }
        addToast(
          'success',
          'Product Updated',
          'பொருள் விவரங்கள் புதுப்பிக்கப்பட்டன',
          `${editingProduct.nameEn} details and package prices updated.`,
          `${editingProduct.nameTa} விலை மற்றும் விவரங்கள் மாற்றப்பட்டன.`
        );
      }

      setEditingProduct(null);
      await fetchCatalog();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save product';
      addToast('error', 'Save Failed', 'சேமிப்பில் பிழை', msg, msg);
    }
  };

  const handleVariantChange = (index: number, field: keyof ProductVariant, value: any) => {
    setActiveVariants((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleAddPackageSize = (weightGrams: number, labelEn: string, labelTa: string) => {
    const newVariant: ProductVariant = {
      id: `var_${Date.now()}_${weightGrams}`,
      productId: editingProduct?.id || '',
      weightGrams,
      weightLabelEn: labelEn,
      weightLabelTa: labelTa,
      price: weightGrams === 250 ? 85 : weightGrams === 500 ? 160 : weightGrams === 1000 ? 300 : 580,
      isAvailable: true,
      stockCount: 25,
    };
    setActiveVariants((prev) => [...prev, newVariant]);
  };

  const handleRemoveVariant = (index: number) => {
    setActiveVariants((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-xl border border-neutral-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading uppercase tracking-wide text-neutral-900">
            {t.productsHeading}
          </h1>
          <p className="text-xs sm:text-sm text-neutral-500 font-sans mt-0.5">
            Configure fresh broiler cuts, package weights, prices, and skin options
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={fetchCatalog}
            className="p-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 transition"
            title={t.refresh}
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            onClick={handleOpenCreateModal}
            className="px-4 py-2 bg-raakky-red hover:bg-raakky-red-dark text-white rounded-lg text-xs font-bold transition shadow-sm flex items-center gap-1.5 active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>{t.addProduct}</span>
          </button>
        </div>
      </div>

      {/* Catalogue Notice: Broiler only */}
      <div className="p-3.5 bg-neutral-900 text-white rounded-xl flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-raakky-orange flex-shrink-0" />
          <span>
            <strong>Authentic Broiler Catalogue:</strong> All 13 fresh broiler products from App B are synchronized. Package prices apply to future orders.
          </span>
        </div>
        <span className="hidden md:inline font-mono text-neutral-400">
          Total Cuts: {products.length}
        </span>
      </div>

      {/* Products Grid */}
      {isLoading ? (
        <div className="flex items-center justify-center min-h-[300px]">
          <LoadingSpinner size="lg" label="Loading Catalogue..." />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {products.map((product) => (
            <div
              key={product.id}
              className={`bg-white rounded-xl border shadow-sm overflow-hidden flex flex-col justify-between transition ${
                product.isAvailable ? 'border-neutral-200' : 'border-neutral-200 opacity-60'
              }`}
            >
              <div>
                {/* Product Image and Availability Badge */}
                <div className="relative h-44 bg-neutral-100 overflow-hidden border-b border-neutral-100">
                  <img
                    src={product.imageUrl}
                    alt={product.nameEn}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = '/images/products/chicken-curry-cut.jpg';
                    }}
                  />
                  <div className="absolute top-3 left-3">
                    <button
                      onClick={() => handleToggleAvailability(product)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold shadow-md backdrop-blur-xs flex items-center gap-1.5 transition ${
                        product.isAvailable
                          ? 'bg-green-600 text-white'
                          : 'bg-neutral-800 text-neutral-300'
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full ${product.isAvailable ? 'bg-white' : 'bg-neutral-500'}`} />
                      <span>{product.isAvailable ? 'Available' : 'Disabled'}</span>
                    </button>
                  </div>

                  {product.allowSkinSelection && (
                    <div className="absolute top-3 right-3 bg-amber-500 text-neutral-950 font-black text-[10px] px-2 py-0.5 rounded shadow-sm">
                      Skin Selection Allowed
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="p-4 sm:p-5">
                  <h3 className="font-heading font-black text-xl text-neutral-900 leading-snug">
                    {language === 'ta' ? product.nameTa : product.nameEn}
                  </h3>
                  <div className="text-xs text-neutral-400 font-semibold mt-0.5">
                    {language === 'ta' ? product.nameEn : product.nameTa}
                  </div>
                  <p className="text-xs text-neutral-600 font-sans mt-2 line-clamp-2">
                    {language === 'ta' ? product.descriptionTa : product.descriptionEn}
                  </p>

                  {/* Package Variants & Independent Selling Prices */}
                  <div className="mt-4 pt-3 border-t border-neutral-100">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-2">
                      {t.variantsHeading} ({product.variants.length})
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {product.variants.map((v) => (
                        <div
                          key={v.id}
                          className="p-2 rounded-lg bg-neutral-50 border border-neutral-200/80 flex items-center justify-between"
                        >
                          <span className="text-xs font-semibold text-neutral-700">
                            {language === 'ta' ? v.weightLabelTa : v.weightLabelEn}
                          </span>
                          <span className="font-heading font-black text-sm text-neutral-900">
                            ₹{v.price}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Actions */}
              <div className="p-4 bg-neutral-50 border-t border-neutral-100 flex items-center justify-between">
                <span className="text-[11px] text-neutral-500">
                  Cuts: {product.supportedCuts.length} options
                </span>

                <button
                  onClick={() => handleOpenEditModal(product)}
                  className="px-3.5 py-1.5 bg-neutral-900 hover:bg-black text-white text-xs font-bold rounded-lg transition flex items-center gap-1.5 shadow-2xs active:scale-95"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Configure</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit / Create Product Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl border border-neutral-200 max-w-2xl w-full my-8 p-6 text-neutral-900">
            <div className="flex items-center justify-between border-b pb-4 mb-5 border-neutral-200">
              <h3 className="font-heading font-black text-2xl uppercase tracking-wide">
                {isNewProduct ? t.addProduct : t.editProduct}
              </h3>
              <button
                onClick={() => setEditingProduct(null)}
                className="p-1 text-neutral-400 hover:text-neutral-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-neutral-700 mb-1">
                    {t.productNameEn}
                  </label>
                  <input
                    type="text"
                    required
                    value={editingProduct.nameEn}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, nameEn: e.target.value })
                    }
                    className="w-full px-3 py-2 border rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-neutral-700 mb-1">
                    {t.productNameTa}
                  </label>
                  <input
                    type="text"
                    required
                    value={editingProduct.nameTa}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, nameTa: e.target.value })
                    }
                    className="w-full px-3 py-2 border rounded-lg text-sm font-tamil"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-neutral-700 mb-1">
                  Image Path / URL
                </label>
                <input
                  type="text"
                  required
                  value={editingProduct.imageUrl}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, imageUrl: e.target.value })
                  }
                  className="w-full px-3 py-2 border rounded-lg text-sm font-mono text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-neutral-700 mb-1">
                    {t.descriptionEn}
                  </label>
                  <textarea
                    rows={2}
                    value={editingProduct.descriptionEn}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, descriptionEn: e.target.value })
                    }
                    className="w-full px-3 py-2 border rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-neutral-700 mb-1">
                    {t.descriptionTa}
                  </label>
                  <textarea
                    rows={2}
                    value={editingProduct.descriptionTa}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, descriptionTa: e.target.value })
                    }
                    className="w-full px-3 py-2 border rounded-lg text-sm font-tamil"
                  />
                </div>
              </div>

              {/* Skin Selection Configuration */}
              <div className="p-3.5 bg-neutral-50 rounded-lg border border-neutral-200">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProduct.allowSkinSelection}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        allowSkinSelection: e.target.checked,
                      })
                    }
                    className="w-4 h-4 text-raakky-red rounded"
                  />
                  <span className="text-xs font-bold text-neutral-900">
                    {t.allowSkinSelection}
                  </span>
                </label>
                <p className="text-[11px] text-neutral-500 mt-1 pl-6">
                  {t.allowSkinSelectionHelp}
                </p>
              </div>

              {/* Package Variants & Independent Prices */}
              <div className="pt-2">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-neutral-800">
                    Package Sizes & Independent Prices
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleAddPackageSize(250, '250g', '250 கிராம்')}
                      className="px-2 py-1 bg-neutral-100 hover:bg-neutral-200 rounded text-[11px] font-semibold"
                    >
                      + 250g
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddPackageSize(500, '500g', '500 கிராம்')}
                      className="px-2 py-1 bg-neutral-100 hover:bg-neutral-200 rounded text-[11px] font-semibold"
                    >
                      + 500g
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddPackageSize(1000, '1 kg', '1 கிலோ')}
                      className="px-2 py-1 bg-neutral-100 hover:bg-neutral-200 rounded text-[11px] font-semibold"
                    >
                      + 1 kg
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddPackageSize(2000, '2 kg', '2 கிலோ')}
                      className="px-2 py-1 bg-neutral-100 hover:bg-neutral-200 rounded text-[11px] font-semibold"
                    >
                      + 2 kg
                    </button>
                  </div>
                </div>

                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {activeVariants.map((v, idx) => (
                    <div
                      key={v.id || idx}
                      className="p-3 bg-neutral-50 border border-neutral-200 rounded-lg flex items-center gap-3 text-xs"
                    >
                      <div className="w-24 font-bold text-neutral-800">
                        {v.weightLabelEn}
                      </div>

                      <div className="flex-1 flex items-center gap-2">
                        <label className="text-[10px] uppercase font-bold text-neutral-500">
                          Price ₹
                        </label>
                        <input
                          type="number"
                          step="1"
                          required
                          value={v.price}
                          onChange={(e) =>
                            handleVariantChange(idx, 'price', Number(e.target.value))
                          }
                          className="w-24 px-2 py-1 border rounded text-xs font-mono font-bold"
                        />
                      </div>

                      <div className="flex-1 flex items-center gap-2">
                        <label className="text-[10px] uppercase font-bold text-neutral-500">
                          Stock
                        </label>
                        <input
                          type="number"
                          step="1"
                          required
                          value={v.stockCount}
                          onChange={(e) =>
                            handleVariantChange(idx, 'stockCount', Number(e.target.value))
                          }
                          className="w-20 px-2 py-1 border rounded text-xs font-mono font-bold"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveVariant(idx)}
                        className="p-1 text-red-500 hover:text-red-700"
                        title="Remove Variant"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2 text-sm font-medium text-neutral-600 hover:bg-neutral-100 rounded-lg"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 text-sm font-bold bg-raakky-red hover:bg-raakky-red-dark text-white rounded-lg shadow-sm"
                >
                  {t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
