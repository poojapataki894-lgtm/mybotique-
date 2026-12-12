import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownUp,
  Edit3,
  Layers,
  Plus,
  Search,
  Shirt,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useErpData } from '../../contexts/ErpDataContext';
import { formatCurrency } from '../../lib/pdfInvoice';
import {
  FABRIC_CATEGORIES,
  GARMENT_CATEGORIES,
  type Fabric,
  type FabricCategory,
  type GarmentCategory,
  type ReadyMadeProduct,
} from '../../types/boutique';
import { ConfirmDialog } from '../ConfirmDialog';

interface InventoryModuleProps {
  initialTab?: 'fabrics' | 'products';
  lockedTab?: 'fabrics' | 'products';
  title?: string;
  subtitle?: string;
}

export const InventoryModule: React.FC<InventoryModuleProps> = ({
  initialTab = 'fabrics',
  lockedTab,
  title,
  subtitle,
}) => {
  const { user } = useAuth();
  const {
    data,
    saveFabric,
    adjustFabricStock,
    deleteFabric,
    saveProduct,
    deleteProduct,
    notify,
  } = useErpData();

  const [subTab, setSubTab] = useState<'fabrics' | 'products'>(lockedTab ?? initialTab);
  const activeView = lockedTab ?? subTab;
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const [fabricModalOpen, setFabricModalOpen] = useState(false);
  const [adjustTarget, setAdjustTarget] = useState<Fabric | null>(null);
  const [deleteFabricTarget, setDeleteFabricTarget] = useState<Fabric | null>(null);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [deleteProductTarget, setDeleteProductTarget] = useState<ReadyMadeProduct | null>(null);

  const [saving, setSaving] = useState(false);

  const [fabricForm, setFabricForm] = useState({
    fabricId: '',
    fabricCode: '',
    name: '',
    category: 'Silk' as FabricCategory,
    color: '',
    materialType: '',
    availableQuantity: 0,
    unit: 'meters',
    purchasePrice: 0,
    supplierName: '',
    minStockLevel: 10,
    imageUrl: '',
  });

  const [adjustForm, setAdjustForm] = useState({
    type: 'usage' as 'restock' | 'usage' | 'adjustment',
    quantityChange: 2,
    orderId: '',
    notes: '',
  });

  const [productForm, setProductForm] = useState({
    productId: '',
    sku: '',
    name: '',
    category: 'Kurtis' as GarmentCategory,
    size: 'M',
    color: '',
    price: 0,
    stock: 10,
    imageUrl: '',
    description: '',
  });

  const summary = useMemo(() => {
    const lowFabrics = data.fabrics.filter((f) => f.availableQuantity <= f.minStockLevel).length;
    const lowProducts = data.products.filter((p) => p.stock <= 3).length;
    const fabricVal = data.fabrics.reduce((s, f) => s + f.availableQuantity * f.purchasePrice, 0);
    const productVal = data.products.reduce((s, p) => s + p.stock * p.price, 0);
    return {
      totalItems: data.fabrics.length + data.products.length,
      lowAlerts: lowFabrics + lowProducts,
      totalValuation: fabricVal + productVal,
    };
  }, [data.fabrics, data.products]);

  const filteredFabrics = useMemo(() => {
    const term = search.trim().toLowerCase();
    return data.fabrics.filter((f) => {
      if (categoryFilter !== 'all' && f.category !== categoryFilter) return false;
      if (lowStockOnly && f.availableQuantity > f.minStockLevel) return false;
      if (!term) return true;
      return (
        f.name.toLowerCase().includes(term) ||
        f.fabricCode.toLowerCase().includes(term) ||
        f.color.toLowerCase().includes(term) ||
        f.supplierName.toLowerCase().includes(term)
      );
    });
  }, [data.fabrics, search, categoryFilter, lowStockOnly]);

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();
    return data.products.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (lowStockOnly && p.stock > 3) return false;
      if (!term) return true;
      return (
        p.name.toLowerCase().includes(term) ||
        p.sku.toLowerCase().includes(term) ||
        p.color.toLowerCase().includes(term)
      );
    });
  }, [data.products, search, categoryFilter, lowStockOnly]);

  const openCreateFabric = () => {
    setFabricForm({
      fabricId: '',
      fabricCode: `FAB-${Math.floor(100 + Math.random() * 900)}`,
      name: '',
      category: 'Silk',
      color: '',
      materialType: '',
      availableQuantity: 25,
      unit: 'meters',
      purchasePrice: 950,
      supplierName: '',
      minStockLevel: 10,
      imageUrl: '',
    });
    setFabricModalOpen(true);
  };

  const openEditFabric = (f: Fabric) => {
    setFabricForm({
      fabricId: f.fabricId,
      fabricCode: f.fabricCode,
      name: f.name,
      category: f.category,
      color: f.color,
      materialType: f.materialType || '',
      availableQuantity: f.availableQuantity,
      unit: f.unit,
      purchasePrice: f.purchasePrice,
      supplierName: f.supplierName || '',
      minStockLevel: f.minStockLevel,
      imageUrl: f.imageUrl || '',
    });
    setFabricModalOpen(true);
  };

  const handleSaveFabric = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveFabric({
        fabricId: fabricForm.fabricId || undefined,
        fabricCode: fabricForm.fabricCode,
        name: fabricForm.name,
        category: fabricForm.category,
        color: fabricForm.color,
        materialType: fabricForm.materialType,
        availableQuantity: Number(fabricForm.availableQuantity) || 0,
        unit: fabricForm.unit || 'meters',
        purchasePrice: Number(fabricForm.purchasePrice) || 0,
        supplierName: fabricForm.supplierName,
        minStockLevel: Number(fabricForm.minStockLevel) || 0,
        imageUrl: fabricForm.imageUrl,
      });
      setFabricModalOpen(false);
      notify('success', fabricForm.fabricId ? 'Fabric updated.' : 'Fabric added to inventory.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save fabric.');
    } finally {
      setSaving(false);
    }
  };

  const handleStockAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    setSaving(true);
    try {
      await adjustFabricStock({
        fabric: adjustTarget,
        type: adjustForm.type,
        quantityChange: Number(adjustForm.quantityChange) || 0,
        orderId: adjustForm.orderId,
        notes: adjustForm.notes,
        recordedBy: user?.email || 'Admin',
      });
      setAdjustTarget(null);
      notify('success', 'Stock updated and ledger entry recorded.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to update stock.');
    } finally {
      setSaving(false);
    }
  };

  const openCreateProduct = () => {
    setProductForm({
      productId: '',
      sku: `BE-RTW-${Math.floor(100 + Math.random() * 900)}`,
      name: '',
      category: 'Kurtis',
      size: 'M',
      color: '',
      price: 3500,
      stock: 8,
      imageUrl: '',
      description: '',
    });
    setProductModalOpen(true);
  };

  const openEditProduct = (p: ReadyMadeProduct) => {
    setProductForm({
      productId: p.productId,
      sku: p.sku,
      name: p.name,
      category: p.category,
      size: p.size,
      color: p.color,
      price: p.price,
      stock: p.stock,
      imageUrl: p.imageUrl || '',
      description: p.description || '',
    });
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveProduct({
        productId: productForm.productId || undefined,
        sku: productForm.sku,
        name: productForm.name,
        category: productForm.category,
        size: productForm.size,
        color: productForm.color,
        price: Number(productForm.price) || 0,
        stock: Number(productForm.stock) || 0,
        imageUrl: productForm.imageUrl,
        description: productForm.description,
      });
      setProductModalOpen(false);
      notify('success', productForm.productId ? 'Garment updated.' : 'Ready-made garment added to POS.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {title || 'Inventory & Stock Control'}
          </h1>
          <p className="text-sm text-slate-500">
            {subtitle ||
              'Manage fabric bolts, ready-made POS garments, and real-time low-stock alerts.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {lockedTab !== 'products' && (
            <button
              type="button"
              onClick={openCreateFabric}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 text-slate-800 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Fabric</span>
            </button>
          )}
          {lockedTab !== 'fabrics' && (
            <button
              type="button"
              onClick={openCreateProduct}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-lg hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Ready-Made Garment</span>
            </button>
          )}
        </div>
      </div>

      {/* KPIs */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs font-medium text-slate-500">Total Inventory SKUs</span>
          <p className="text-2xl font-bold tabular-nums text-slate-900 mt-1">{summary.totalItems}</p>
          <p className="text-[11px] text-slate-400">
            {data.fabrics.length} fabric rolls · {data.products.length} retail garments
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs font-medium text-slate-500">Total Stock Valuation</span>
          <p className="text-2xl font-bold tabular-nums text-slate-900 mt-1">
            {formatCurrency(summary.totalValuation)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <span className="text-xs font-medium text-slate-500">Low-Stock Alerts</span>
            <p className="text-2xl font-bold tabular-nums text-rose-700 mt-1">
              {summary.lowAlerts}
            </p>
          </div>
          <AlertTriangle className="w-5 h-5 text-rose-600" />
        </div>
      </div>

      {/* Sub-tabs + Search/Filter */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {!lockedTab ? (
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs font-semibold self-start">
            <button
              type="button"
              onClick={() => {
                setSubTab('fabrics');
                setCategoryFilter('all');
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md cursor-pointer whitespace-nowrap ${
                activeView === 'fabrics' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Fabrics ({data.fabrics.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSubTab('products');
                setCategoryFilter('all');
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md cursor-pointer whitespace-nowrap ${
                activeView === 'products' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              <Shirt className="w-3.5 h-3.5" />
              <span>Ready-Made Garments ({data.products.length})</span>
            </button>
          </div>
        ) : (
          <div className="text-xs font-semibold text-slate-700 flex items-center gap-2">
            {activeView === 'fabrics' ? (
              <>
                <Layers className="w-4 h-4 text-orange-500" />
                <span>Fabric Rolls &amp; Textile Yardage ({data.fabrics.length})</span>
              </>
            ) : (
              <>
                <Shirt className="w-4 h-4 text-orange-500" />
                <span>Ready-Made Garments ({data.products.length})</span>
              </>
            )}
          </div>
        )}

        <div className="flex flex-1 flex-wrap items-center gap-2 lg:justify-end">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, code, colour..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
          >
            <option value="all">All Categories</option>
            {(activeView === 'fabrics' ? FABRIC_CATEGORIES : GARMENT_CATEGORIES).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setLowStockOnly((v) => !v)}
            className={`px-3 py-2 text-xs font-medium rounded-lg border cursor-pointer whitespace-nowrap ${
              lowStockOnly
                ? 'bg-rose-50 border-rose-300 text-rose-700'
                : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            {lowStockOnly ? 'Showing Low Stock' : 'Low Stock Only'}
          </button>
        </div>
      </div>

      {/* Fabrics Table */}
      {activeView === 'fabrics' ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <th className="py-3 px-4 font-semibold">Code</th>
                  <th className="py-3 px-4 font-semibold">Fabric</th>
                  <th className="py-3 px-4 font-semibold">Category · Colour</th>
                  <th className="py-3 px-4 font-semibold">Supplier</th>
                  <th className="py-3 px-4 font-semibold text-right">Available</th>
                  <th className="py-3 px-4 font-semibold text-right">Rate / Unit</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredFabrics.map((f) => {
                  const isLow = f.availableQuantity <= f.minStockLevel;
                  return (
                    <tr key={f.fabricId} className="hover:bg-slate-50">
                      <td className="py-3.5 px-4 font-mono text-slate-900">{f.fabricCode}</td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{f.name}</div>
                        <div className="text-[11px] text-slate-500">{f.materialType}</div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {f.category} · {f.color}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">{f.supplierName || '—'}</td>
                      <td
                        className={`py-3.5 px-4 text-right font-mono tabular-nums font-semibold ${
                          isLow ? 'text-rose-600' : 'text-slate-900'
                        }`}
                      >
                        {f.availableQuantity} {f.unit}
                        {isLow && ' (Low)'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900">
                        {formatCurrency(f.purchasePrice)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setAdjustTarget(f);
                              setAdjustForm({ type: 'usage', quantityChange: 2, orderId: '', notes: '' });
                            }}
                            title="Adjust stock"
                            className="p-1.5 rounded-md text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                          >
                            <ArrowDownUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditFabric(f)}
                            className="p-1.5 rounded-md text-slate-600 hover:bg-slate-100 cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteFabricTarget(f)}
                            className="p-1.5 rounded-md text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Ready-Made Products Table */
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <th className="py-3 px-4 font-semibold">SKU</th>
                  <th className="py-3 px-4 font-semibold">Garment Name</th>
                  <th className="py-3 px-4 font-semibold">Category</th>
                  <th className="py-3 px-4 font-semibold">Size · Colour</th>
                  <th className="py-3 px-4 font-semibold text-right">Stock</th>
                  <th className="py-3 px-4 font-semibold text-right">POS Price</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((p) => (
                  <tr key={p.productId} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4 font-mono text-slate-900">{p.sku}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{p.name}</div>
                      <div className="text-[11px] text-slate-500 truncate max-w-[220px]">
                        {p.description}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{p.category}</td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {p.size} · {p.color}
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right font-mono tabular-nums font-semibold ${
                        p.stock <= 3 ? 'text-rose-600' : 'text-emerald-700'
                      }`}
                    >
                      {p.stock} pcs
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {formatCurrency(p.price)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEditProduct(p)}
                          className="p-1.5 rounded-md text-slate-600 hover:bg-slate-100 cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteProductTarget(p)}
                          className="p-1.5 rounded-md text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Fabric Modal */}
      {fabricModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                {fabricForm.fabricId ? 'Edit Fabric' : 'Add Fabric Bolt'}
              </h2>
              <button
                type="button"
                onClick={() => setFabricModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveFabric} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Code *</label>
                  <input
                    type="text"
                    required
                    value={fabricForm.fabricCode}
                    onChange={(e) => setFabricForm((f) => ({ ...f, fabricCode: e.target.value }))}
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Name *</label>
                  <input
                    type="text"
                    required
                    value={fabricForm.name}
                    onChange={(e) => setFabricForm((f) => ({ ...f, name: e.target.value }))}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                  <select
                    value={fabricForm.category}
                    onChange={(e) =>
                      setFabricForm((f) => ({ ...f, category: e.target.value as FabricCategory }))
                    }
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    {FABRIC_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Colour *</label>
                  <input
                    type="text"
                    required
                    value={fabricForm.color}
                    onChange={(e) => setFabricForm((f) => ({ ...f, color: e.target.value }))}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Material</label>
                  <input
                    type="text"
                    value={fabricForm.materialType}
                    onChange={(e) => setFabricForm((f) => ({ ...f, materialType: e.target.value }))}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div className="grid sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Qty *</label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    required
                    value={fabricForm.availableQuantity}
                    onChange={(e) =>
                      setFabricForm((f) => ({ ...f, availableQuantity: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Unit *</label>
                  <input
                    type="text"
                    required
                    value={fabricForm.unit}
                    onChange={(e) => setFabricForm((f) => ({ ...f, unit: e.target.value }))}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Rate (₹) *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={fabricForm.purchasePrice}
                    onChange={(e) =>
                      setFabricForm((f) => ({ ...f, purchasePrice: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Min Stock</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={fabricForm.minStockLevel}
                    onChange={(e) =>
                      setFabricForm((f) => ({ ...f, minStockLevel: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Supplier Name</label>
                <input
                  type="text"
                  value={fabricForm.supplierName}
                  onChange={(e) => setFabricForm((f) => ({ ...f, supplierName: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setFabricModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium bg-slate-100 text-slate-700 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-lg cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Fabric'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Ready-Made Garment Modal */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                {productForm.productId ? 'Edit Ready-Made Garment' : 'Add POS Ready-Made Garment'}
              </h2>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">SKU *</label>
                  <input
                    type="text"
                    required
                    value={productForm.sku}
                    onChange={(e) => setProductForm((f) => ({ ...f, sku: e.target.value }))}
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Category *</label>
                  <select
                    value={productForm.category}
                    onChange={(e) =>
                      setProductForm((f) => ({ ...f, category: e.target.value as GarmentCategory }))
                    }
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    {GARMENT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Garment Name *
                </label>
                <input
                  type="text"
                  required
                  value={productForm.name}
                  onChange={(e) => setProductForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Size</label>
                  <input
                    type="text"
                    required
                    value={productForm.size}
                    onChange={(e) => setProductForm((f) => ({ ...f, size: e.target.value }))}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Colour</label>
                  <input
                    type="text"
                    required
                    value={productForm.color}
                    onChange={(e) => setProductForm((f) => ({ ...f, color: e.target.value }))}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Price (₹)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={productForm.price}
                    onChange={(e) => setProductForm((f) => ({ ...f, price: Number(e.target.value) }))}
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Stock</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={productForm.stock}
                    onChange={(e) => setProductForm((f) => ({ ...f, stock: Number(e.target.value) }))}
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
                <input
                  type="text"
                  value={productForm.description}
                  onChange={(e) => setProductForm((f) => ({ ...f, description: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium bg-slate-100 text-slate-700 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-lg cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Garment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fabric Stock Adjust Modal */}
      {adjustTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Adjust Fabric Stock</h2>
                <p className="text-xs text-slate-500">
                  {adjustTarget.name} · Current: {adjustTarget.availableQuantity}{' '}
                  {adjustTarget.unit}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="p-1.5 rounded-lg text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleStockAdjust} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
                <select
                  value={adjustForm.type}
                  onChange={(e) =>
                    setAdjustForm((f) => ({
                      ...f,
                      type: e.target.value as 'restock' | 'usage' | 'adjustment',
                    }))
                  }
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <option value="usage">Workshop Usage (Deduct)</option>
                  <option value="restock">Restock (Add)</option>
                  <option value="adjustment">Manual Adjustment (+/-)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Quantity ({adjustTarget.unit})
                </label>
                <input
                  type="number"
                  step="0.5"
                  required
                  value={adjustForm.quantityChange}
                  onChange={(e) =>
                    setAdjustForm((f) => ({ ...f, quantityChange: Number(e.target.value) }))
                  }
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
                <input
                  type="text"
                  value={adjustForm.notes}
                  onChange={(e) => setAdjustForm((f) => ({ ...f, notes: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustTarget(null)}
                  className="px-4 py-2 text-xs font-medium bg-slate-100 text-slate-700 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-lg cursor-pointer"
                >
                  Apply Update
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteFabricTarget)}
        title="Delete Fabric"
        message={`Delete ${deleteFabricTarget?.name || ''} from inventory?`}
        loading={saving}
        onConfirm={async () => {
          if (!deleteFabricTarget) return;
          setSaving(true);
          try {
            await deleteFabric(deleteFabricTarget.fabricId);
            setDeleteFabricTarget(null);
            notify('success', 'Fabric deleted.');
          } finally {
            setSaving(false);
          }
        }}
        onCancel={() => setDeleteFabricTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteProductTarget)}
        title="Delete Ready-Made Garment"
        message={`Remove ${deleteProductTarget?.name || ''} (${deleteProductTarget?.sku || ''}) from POS catalogue?`}
        loading={saving}
        onConfirm={async () => {
          if (!deleteProductTarget) return;
          setSaving(true);
          try {
            await deleteProduct(deleteProductTarget.productId);
            setDeleteProductTarget(null);
            notify('success', 'Garment deleted.');
          } finally {
            setSaving(false);
          }
        }}
        onCancel={() => setDeleteProductTarget(null)}
      />
    </div>
  );
};
