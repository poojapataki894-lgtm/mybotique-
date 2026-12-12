import React, { useMemo, useState } from 'react';
import { AlertTriangle, ArrowDownUp, Edit3, Package, Plus, Search, Trash2, X } from 'lucide-react';
import { adjustFabricStock, deleteFabric, saveFabric } from '../../lib/firestoreService';
import { formatCurrency } from '../../lib/pdfInvoice';
import {
  FABRIC_CATEGORIES,
  type Fabric,
  type FabricCategory,
  type InventoryTransaction,
  type Order,
} from '../../types/boutique';
import { ConfirmDialog } from '../ConfirmDialog';

interface InventoryModuleProps {
  fabrics: Fabric[];
  transactions: InventoryTransaction[];
  orders: Order[];
  adminEmail: string;
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export const InventoryModule: React.FC<InventoryModuleProps> = ({
  fabrics,
  transactions,
  orders,
  adminEmail,
  onRefresh,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [adjustFabricTarget, setAdjustFabricTarget] = useState<Fabric | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Fabric | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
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
    quantityChange: 1,
    orderId: '',
    notes: '',
  });

  const summary = useMemo(() => {
    const totalSkus = fabrics.length;
    const lowStockCount = fabrics.filter((f) => f.availableQuantity <= f.minStockLevel).length;
    const inventoryValue = fabrics.reduce(
      (sum, f) => sum + f.availableQuantity * f.purchasePrice,
      0
    );
    return { totalSkus, lowStockCount, inventoryValue };
  }, [fabrics]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return fabrics.filter((f) => {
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
  }, [fabrics, search, categoryFilter, lowStockOnly]);

  const openCreate = () => {
    setForm({
      fabricId: '',
      fabricCode: `FAB-${Math.floor(100 + Math.random() * 900)}`,
      name: '',
      category: 'Silk',
      color: '',
      materialType: '',
      availableQuantity: 25,
      unit: 'meters',
      purchasePrice: 800,
      supplierName: '',
      minStockLevel: 10,
      imageUrl: '',
    });
    setModalOpen(true);
  };

  const openEdit = (f: Fabric) => {
    setForm({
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
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.fabricCode.trim() || !form.color.trim()) {
      onNotify('error', 'Fabric code, name, and colour are required.');
      return;
    }
    setSaving(true);
    try {
      await saveFabric({
        fabricId: form.fabricId || undefined,
        fabricCode: form.fabricCode,
        name: form.name,
        category: form.category,
        color: form.color,
        materialType: form.materialType,
        availableQuantity: Number(form.availableQuantity) || 0,
        unit: form.unit || 'meters',
        purchasePrice: Number(form.purchasePrice) || 0,
        supplierName: form.supplierName,
        minStockLevel: Number(form.minStockLevel) || 0,
        imageUrl: form.imageUrl,
      });
      await onRefresh();
      setModalOpen(false);
      onNotify('success', form.fabricId ? 'Fabric updated in Firestore.' : 'Fabric added to inventory.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save fabric.');
    } finally {
      setSaving(false);
    }
  };

  const handleStockAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustFabricTarget) return;
    setSaving(true);
    try {
      await adjustFabricStock({
        fabric: adjustFabricTarget,
        type: adjustForm.type,
        quantityChange: Number(adjustForm.quantityChange) || 0,
        orderId: adjustForm.orderId,
        notes: adjustForm.notes,
        recordedBy: adminEmail,
      });
      await onRefresh();
      setAdjustFabricTarget(null);
      onNotify('success', 'Stock quantity updated and transaction logged.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to adjust stock.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteFabric(deleteTarget.fabricId);
      await onRefresh();
      setDeleteTarget(null);
      onNotify('success', 'Fabric deleted from inventory.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete fabric.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-semibold text-[#232023]">
            Fabric &amp; Inventory Management
          </h1>
          <p className="text-sm text-[#6E6566]">
            Track fabric rolls, supplier rates, usage per order, and low-stock thresholds.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#232023] text-[#FAF7F2] rounded-lg hover:bg-[#3A353A] transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Fabric</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-5">
          <span className="text-xs text-[#6E6566]">Total Fabric Rolls / SKUs</span>
          <p className="text-2xl font-display font-semibold tabular-nums mt-1 text-[#232023]">
            {summary.totalSkus}
          </p>
        </div>
        <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-5">
          <span className="text-xs text-[#6E6566]">Estimated Stock Valuation</span>
          <p className="text-2xl font-display font-semibold tabular-nums mt-1 text-[#232023]">
            {formatCurrency(summary.inventoryValue)}
          </p>
        </div>
        <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-5 flex items-center justify-between">
          <div>
            <span className="text-xs text-[#6E6566]">Low-Stock Alerts</span>
            <p className="text-2xl font-display font-semibold tabular-nums mt-1 text-[#9E3B42]">
              {summary.lowStockCount}
            </p>
          </div>
          <AlertTriangle className="w-5 h-5 text-[#9E3B42]" />
        </div>
      </div>

      {/* Filters */}
      <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-4 flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6E6566] absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search fabric name, code, colour, or supplier..."
            className="w-full pl-10 pr-3 py-2 text-xs bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="md:w-48 px-3 py-2 text-xs bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
        >
          <option value="all">All Categories</option>
          {FABRIC_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setLowStockOnly((v) => !v)}
          className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
            lowStockOnly
              ? 'bg-[#FDF6F7] border-[#9E3B42] text-[#7D2830]'
              : 'bg-[#FAF7F2] border-[#E5D9C8] text-[#232023]'
          }`}
        >
          {lowStockOnly ? 'Showing Low Stock Only' : 'Filter Low Stock'}
        </button>
      </div>

      {/* Inventory Table */}
      <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Package className="w-8 h-8 text-[#9E6367] mx-auto" />
            <p className="text-base font-medium text-[#232023]">No fabrics found</p>
            <p className="text-xs text-[#6E6566]">Add fabrics to start tracking stock levels and order usage.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[#FAF7F2] border-b border-[#E5D9C8] text-[#6E6566]">
                  <th className="py-3 px-4 font-medium">Code</th>
                  <th className="py-3 px-4 font-medium">Fabric</th>
                  <th className="py-3 px-4 font-medium">Category · Colour</th>
                  <th className="py-3 px-4 font-medium">Supplier</th>
                  <th className="py-3 px-4 font-medium text-right">Available</th>
                  <th className="py-3 px-4 font-medium text-right">Min Level</th>
                  <th className="py-3 px-4 font-medium text-right">Rate</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE7DC]">
                {filtered.map((f) => {
                  const isLow = f.availableQuantity <= f.minStockLevel;
                  return (
                    <tr key={f.fabricId} className="hover:bg-[#FAF7F2]">
                      <td className="py-3.5 px-4 font-mono text-[#232023]">{f.fabricCode}</td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-[#232023]">{f.name}</div>
                        {f.materialType && (
                          <div className="text-[11px] text-[#6E6566]">{f.materialType}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-[#6E6566]">
                        {f.category} · {f.color}
                      </td>
                      <td className="py-3.5 px-4 text-[#6E6566]">{f.supplierName || '—'}</td>
                      <td
                        className={`py-3.5 px-4 text-right font-mono tabular-nums font-medium ${
                          isLow ? 'text-[#9E3B42]' : 'text-[#232023]'
                        }`}
                      >
                        {f.availableQuantity} {f.unit}
                        {isLow && ' (Low)'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#6E6566]">
                        {f.minStockLevel} {f.unit}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#232023]">
                        {formatCurrency(f.purchasePrice)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setAdjustFabricTarget(f);
                              setAdjustForm({ type: 'usage', quantityChange: 2, orderId: '', notes: '' });
                            }}
                            title="Log stock usage or restock"
                            className="p-1.5 rounded-md text-[#9E6367] hover:bg-[#F7E6E8] cursor-pointer"
                          >
                            <ArrowDownUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(f)}
                            title="Edit fabric"
                            className="p-1.5 rounded-md text-[#6E6566] hover:bg-[#EFE7DC] cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(f)}
                            title="Delete fabric"
                            className="p-1.5 rounded-md text-[#9E3B42] hover:bg-[#FDF6F7] cursor-pointer"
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
        )}
      </div>

      {/* Recent Inventory Transactions */}
      {transactions.length > 0 && (
        <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-6 space-y-3">
          <h2 className="text-xl font-display font-semibold text-[#232023]">Recent Stock Ledger</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5D9C8] text-[#6E6566]">
                  <th className="py-2 pr-3 font-medium">Fabric</th>
                  <th className="py-2 px-3 font-medium">Type</th>
                  <th className="py-2 px-3 font-medium text-right">Change</th>
                  <th className="py-2 px-3 font-medium text-right">Resulting Stock</th>
                  <th className="py-2 pl-3 font-medium">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE7DC]">
                {transactions.slice(0, 8).map((tx) => (
                  <tr key={tx.transactionId}>
                    <td className="py-2.5 pr-3 font-medium text-[#232023]">{tx.fabricName}</td>
                    <td className="py-2.5 px-3 capitalize text-[#6E6566]">{tx.type}</td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono tabular-nums ${
                        tx.quantityDelta < 0 ? 'text-[#9E3B42]' : 'text-[#2F6B48]'
                      }`}
                    >
                      {tx.quantityDelta > 0 ? `+${tx.quantityDelta}` : tx.quantityDelta}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#232023]">
                      {tx.newStock}
                    </td>
                    <td className="py-2.5 pl-3 text-[#6E6566]">{tx.notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Fabric Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#232023]/40 flex items-center justify-center p-4">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-[#FFFDFB] border border-[#E5D9C8] rounded-2xl p-6 sm:p-7 space-y-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E5D9C8] pb-3">
              <h2 className="text-2xl font-display font-semibold text-[#232023]">
                {form.fabricId ? 'Edit Fabric Item' : 'Add New Fabric'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-[#6E6566] hover:bg-[#EFE7DC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">Fabric Code *</label>
                  <input
                    type="text"
                    required
                    value={form.fabricCode}
                    onChange={(e) => setForm((f) => ({ ...f, fabricCode: e.target.value }))}
                    className="w-full px-3 py-2 text-sm font-mono bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">Fabric Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Blush Mulberry Silk"
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as FabricCategory }))}
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  >
                    {FABRIC_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">Colour *</label>
                  <input
                    type="text"
                    required
                    value={form.color}
                    onChange={(e) => setForm((f) => ({ ...f, color: e.target.value }))}
                    placeholder="Blush Pink"
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">Material Type</label>
                  <input
                    type="text"
                    value={form.materialType}
                    onChange={(e) => setForm((f) => ({ ...f, materialType: e.target.value }))}
                    placeholder="100% Pure Silk"
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">Available Qty *</label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    required
                    value={form.availableQuantity}
                    onChange={(e) => setForm((f) => ({ ...f, availableQuantity: Number(e.target.value) }))}
                    className="w-full px-3 py-2 text-sm font-mono bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">Unit *</label>
                  <input
                    type="text"
                    required
                    value={form.unit}
                    onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                    placeholder="meters"
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">Purchase Price *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={form.purchasePrice}
                    onChange={(e) => setForm((f) => ({ ...f, purchasePrice: Number(e.target.value) }))}
                    className="w-full px-3 py-2 text-sm font-mono bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">Min Stock *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={form.minStockLevel}
                    onChange={(e) => setForm((f) => ({ ...f, minStockLevel: Number(e.target.value) }))}
                    className="w-full px-3 py-2 text-sm font-mono bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">Supplier Name</label>
                  <input
                    type="text"
                    value={form.supplierName}
                    onChange={(e) => setForm((f) => ({ ...f, supplierName: e.target.value }))}
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">
                    External Reference Image URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={form.imageUrl}
                    onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
                    placeholder="https://..."
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium bg-[#EFE7DC] text-[#232023] rounded-lg hover:bg-[#E5D9C8] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-medium bg-[#232023] text-[#FAF7F2] rounded-lg hover:bg-[#3A353A] disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Fabric'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      {adjustFabricTarget && (
        <div className="fixed inset-0 z-50 bg-[#232023]/40 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#FFFDFB] border border-[#E5D9C8] rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E5D9C8] pb-3">
              <div>
                <h2 className="text-xl font-display font-semibold text-[#232023]">Update Stock</h2>
                <p className="text-xs text-[#6E6566]">
                  {adjustFabricTarget.name} · Current: {adjustFabricTarget.availableQuantity}{' '}
                  {adjustFabricTarget.unit}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustFabricTarget(null)}
                className="p-1.5 rounded-lg text-[#6E6566] hover:bg-[#EFE7DC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleStockAdjust} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#232023] mb-1">Transaction Type</label>
                <select
                  value={adjustForm.type}
                  onChange={(e) =>
                    setAdjustForm((f) => ({
                      ...f,
                      type: e.target.value as 'restock' | 'usage' | 'adjustment',
                    }))
                  }
                  className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                >
                  <option value="usage">Fabric Usage (Deduct)</option>
                  <option value="restock">Supplier Restock (Add)</option>
                  <option value="adjustment">Manual Adjustment (+/-)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#232023] mb-1">
                  Quantity ({adjustFabricTarget.unit})
                </label>
                <input
                  type="number"
                  step="0.5"
                  required
                  value={adjustForm.quantityChange}
                  onChange={(e) =>
                    setAdjustForm((f) => ({ ...f, quantityChange: Number(e.target.value) }))
                  }
                  className="w-full px-3 py-2 text-sm font-mono bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                />
              </div>
              {adjustForm.type === 'usage' && orders.length > 0 && (
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">
                    Linked Order (Optional)
                  </label>
                  <select
                    value={adjustForm.orderId}
                    onChange={(e) => setAdjustForm((f) => ({ ...f, orderId: e.target.value }))}
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  >
                    <option value="">General Workshop Usage</option>
                    {orders.map((o) => (
                      <option key={o.orderId} value={o.orderId}>
                        {o.orderNumber} — {o.customerName}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-[#232023] mb-1">Notes</label>
                <input
                  type="text"
                  value={adjustForm.notes}
                  onChange={(e) => setAdjustForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Cut for gown bodice..."
                  className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustFabricTarget(null)}
                  className="px-4 py-2 text-sm font-medium bg-[#EFE7DC] text-[#232023] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-medium bg-[#232023] text-[#FAF7F2] rounded-lg disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Updating...' : 'Apply Stock Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Fabric"
        message={`Delete ${deleteTarget?.name || ''} (${deleteTarget?.fabricCode || ''}) from inventory?`}
        loading={saving}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
