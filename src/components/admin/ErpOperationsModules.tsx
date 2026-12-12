import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  Check,
  Edit3,
  IndianRupee,
  Plus,
  RotateCcw,
  Save,
  Search,
  Settings as SettingsIcon,
  ShieldCheck,
  Trash2,
  Truck,
  UserPlus,
  Wallet,
  X,
} from 'lucide-react';
import { useErpData } from '../../contexts/ErpDataContext';
import { formatCurrency } from '../../lib/pdfInvoice';
import {
  BOUTIQUE_LOCATIONS,
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  type AdminTab,
  type BoutiqueSettings,
  type ExpenseCategory,
  type ExpenseRecord,
  type PaymentMethod,
  type PurchaseRecord,
  type RolePermission,
  type StaffUser,
  type Supplier,
} from '../../types/boutique';
import { ConfirmDialog } from '../ConfirmDialog';

const todayIso = () => new Date().toISOString().slice(0, 10);

// =====================================================================
// 1. SUPPLIERS MODULE
// =====================================================================
export const SuppliersModule: React.FC = () => {
  const { data, saveSupplier, deleteSupplier, notify } = useErpData();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Omit<Supplier, 'supplierId'> & { supplierId?: string }>({
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    city: '',
    gstNumber: '',
    materialsSupplied: '',
    notes: '',
  });

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return data.suppliers.filter(
      (s) =>
        !term ||
        s.name.toLowerCase().includes(term) ||
        s.contactPerson.toLowerCase().includes(term) ||
        s.city.toLowerCase().includes(term) ||
        s.materialsSupplied.toLowerCase().includes(term)
    );
  }, [data.suppliers, search]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) {
      notify('error', 'Supplier name and phone number are required.');
      return;
    }
    setSaving(true);
    try {
      await saveSupplier(form);
      setModalOpen(false);
      notify('success', form.supplierId ? 'Supplier updated.' : 'Supplier added.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to save supplier.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Suppliers Directory</h1>
          <p className="text-sm text-slate-500">
            Manage textile mills, boutique wholesalers, GST details, and supply contacts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm({
              name: '',
              contactPerson: '',
              phone: '',
              email: '',
              city: '',
              gstNumber: '',
              materialsSupplied: '',
              notes: '',
            });
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-lg hover:bg-slate-800 cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Add Supplier</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search vendor, city, or material..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <th className="py-3 px-4 font-semibold">Supplier Name</th>
                <th className="py-3 px-4 font-semibold">Contact Person</th>
                <th className="py-3 px-4 font-semibold">City &amp; GSTIN</th>
                <th className="py-3 px-4 font-semibold">Materials Supplied</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    No suppliers found.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s.supplierId} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{s.name}</div>
                      <div className="text-[11px] text-slate-500">{s.email || '—'}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-slate-900">{s.contactPerson || '—'}</div>
                      <div className="font-mono text-[11px] text-slate-500">{s.phone}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-slate-800">{s.city || '—'}</div>
                      <div className="font-mono text-[11px] text-slate-500">{s.gstNumber || 'No GST'}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-[240px]">
                      {s.materialsSupplied || '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setForm({ ...s });
                            setModalOpen(true);
                          }}
                          className="p-1.5 rounded-md text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(s)}
                          className="p-1.5 rounded-md text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                {form.supplierId ? 'Edit Supplier' : 'Add Supplier'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Business Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Contact Person</label>
                  <input
                    type="text"
                    value={form.contactPerson}
                    onChange={(e) => setForm((f) => ({ ...f, contactPerson: e.target.value }))}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Phone *</label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">GST Number</label>
                  <input
                    type="text"
                    value={form.gstNumber}
                    onChange={(e) => setForm((f) => ({ ...f, gstNumber: e.target.value }))}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Materials Supplied</label>
                <input
                  type="text"
                  value={form.materialsSupplied}
                  onChange={(e) => setForm((f) => ({ ...f, materialsSupplied: e.target.value }))}
                  placeholder="e.g. Banarasi Silk, Zari Borders, Linings"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium bg-slate-100 text-slate-700 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-lg cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Supplier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Supplier"
        message={`Remove ${deleteTarget?.name || ''} from suppliers?`}
        loading={saving}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setSaving(true);
          try {
            await deleteSupplier(deleteTarget.supplierId);
            setDeleteTarget(null);
            notify('success', 'Supplier removed.');
          } catch (err) {
            notify('error', err instanceof Error ? err.message : 'Unable to delete supplier.');
          } finally {
            setSaving(false);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

// =====================================================================
// 2. PURCHASES MODULE
// =====================================================================
export const PurchasesModule: React.FC = () => {
  const { data, savePurchase, deletePurchase, notify } = useErpData();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Paid' | 'Pending'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PurchaseRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState<{
    purchaseId?: string;
    purchaseNumber?: string;
    supplierId: string;
    supplierName: string;
    itemType: PurchaseRecord['itemType'];
    itemName: string;
    quantity: number;
    unit: string;
    unitCost: number;
    purchaseDate: string;
    paymentStatus: 'Paid' | 'Pending';
    notes: string;
  }>({
    supplierId: '',
    supplierName: '',
    itemType: 'Fabric',
    itemName: '',
    quantity: 10,
    unit: 'meters',
    unitCost: 450,
    purchaseDate: todayIso(),
    paymentStatus: 'Paid',
    notes: '',
  });

  const totals = useMemo(() => {
    const total = data.purchases.reduce((s, p) => s + p.totalCost, 0);
    const paid = data.purchases
      .filter((p) => p.paymentStatus === 'Paid')
      .reduce((s, p) => s + p.totalCost, 0);
    const pending = total - paid;
    return { total, paid, pending };
  }, [data.purchases]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return data.purchases.filter((p) => {
      if (statusFilter !== 'all' && p.paymentStatus !== statusFilter) return false;
      if (!term) return true;
      return (
        p.purchaseNumber.toLowerCase().includes(term) ||
        p.supplierName.toLowerCase().includes(term) ||
        p.itemName.toLowerCase().includes(term)
      );
    });
  }, [data.purchases, search, statusFilter]);

  const openCreate = () => {
    const firstSup = data.suppliers[0];
    setForm({
      supplierId: firstSup?.supplierId || '',
      supplierName: firstSup?.name || '',
      itemType: 'Fabric',
      itemName: '',
      quantity: 10,
      unit: 'meters',
      unitCost: 500,
      purchaseDate: todayIso(),
      paymentStatus: 'Paid',
      notes: '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.itemName.trim()) {
      notify('error', 'Purchased item name is required.');
      return;
    }
    const sup = data.suppliers.find((s) => s.supplierId === form.supplierId);
    const totalCost = Math.max(0, Number(form.quantity) * Number(form.unitCost));
    setSaving(true);
    try {
      await savePurchase({
        purchaseId: form.purchaseId,
        purchaseNumber: form.purchaseNumber,
        supplierId: form.supplierId,
        supplierName: sup?.name || form.supplierName || 'Direct Supplier',
        itemType: form.itemType,
        itemName: form.itemName.trim(),
        quantity: Number(form.quantity),
        unit: form.unit.trim() || 'units',
        unitCost: Number(form.unitCost),
        totalCost,
        purchaseDate: form.purchaseDate,
        paymentStatus: form.paymentStatus,
        notes: form.notes.trim(),
      });
      setModalOpen(false);
      notify('success', form.purchaseId ? 'Purchase updated.' : 'Purchase recorded.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to save purchase.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Procurement &amp; Purchases</h1>
          <p className="text-sm text-slate-500">
            Track fabric procurement, ready-made stock purchases, trims, and vendor payables.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-lg hover:bg-slate-800 cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Record Purchase</span>
        </button>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs font-medium text-slate-500">Total Procurement</span>
          <p className="text-xl font-bold tabular-nums text-slate-900 mt-1">
            {formatCurrency(totals.total)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs font-medium text-slate-500">Paid to Vendors</span>
          <p className="text-xl font-bold tabular-nums text-emerald-700 mt-1">
            {formatCurrency(totals.paid)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs font-medium text-slate-500">Pending Payables</span>
          <p className="text-xl font-bold tabular-nums text-amber-700 mt-1">
            {formatCurrency(totals.pending)}
          </p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search purchase #, vendor, or item..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'Paid' | 'Pending')}
          className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
        >
          <option value="all">All Statuses</option>
          <option value="Paid">Paid</option>
          <option value="Pending">Pending</option>
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <th className="py-3 px-4 font-semibold">Purchase #</th>
                <th className="py-3 px-4 font-semibold">Date</th>
                <th className="py-3 px-4 font-semibold">Supplier</th>
                <th className="py-3 px-4 font-semibold">Item &amp; Type</th>
                <th className="py-3 px-4 font-semibold">Quantity</th>
                <th className="py-3 px-4 font-semibold text-right">Total Cost</th>
                <th className="py-3 px-4 font-semibold">Payment</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p) => (
                <tr key={p.purchaseId} className="hover:bg-slate-50">
                  <td className="py-3.5 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                    {p.purchaseNumber}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-500 whitespace-nowrap">
                    {p.purchaseDate}
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-900">{p.supplierName}</td>
                  <td className="py-3.5 px-4">
                    <div className="font-medium text-slate-900">{p.itemName}</div>
                    <div className="text-[11px] text-slate-500">{p.itemType}</div>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-700">
                    {p.quantity} {p.unit} @ {formatCurrency(p.unitCost)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {formatCurrency(p.totalCost)}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`font-semibold ${
                        p.paymentStatus === 'Paid' ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {p.paymentStatus}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setForm({ ...p });
                          setModalOpen(true);
                        }}
                        className="p-1.5 rounded-md text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                {form.purchaseId ? 'Edit Purchase' : 'Record New Purchase'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Supplier</label>
                  <select
                    value={form.supplierId}
                    onChange={(e) => {
                      const sup = data.suppliers.find((s) => s.supplierId === e.target.value);
                      setForm((f) => ({
                        ...f,
                        supplierId: e.target.value,
                        supplierName: sup?.name || '',
                      }));
                    }}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <option value="">Direct Purchase</option>
                    {data.suppliers.map((s) => (
                      <option key={s.supplierId} value={s.supplierId}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Item Category</label>
                  <select
                    value={form.itemType}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        itemType: e.target.value as PurchaseRecord['itemType'],
                      }))
                    }
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <option value="Fabric">Fabric</option>
                    <option value="Ready-Made Clothing">Ready-Made Clothing</option>
                    <option value="Trims & Materials">Trims &amp; Materials</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Item Name *</label>
                <input
                  type="text"
                  required
                  value={form.itemName}
                  onChange={(e) => setForm((f) => ({ ...f, itemName: e.target.value }))}
                  placeholder="e.g. Kanjivaram Silk Bolt (Ivory)"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Qty *</label>
                  <input
                    type="number"
                    min={0.5}
                    step="0.5"
                    required
                    value={form.quantity}
                    onChange={(e) => setForm((f) => ({ ...f, quantity: Number(e.target.value) }))}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Unit</label>
                  <input
                    type="text"
                    value={form.unit}
                    onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Unit Cost (₹)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={form.unitCost}
                    onChange={(e) => setForm((f) => ({ ...f, unitCost: Number(e.target.value) }))}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Purchase Date</label>
                  <input
                    type="date"
                    value={form.purchaseDate}
                    onChange={(e) => setForm((f) => ({ ...f, purchaseDate: e.target.value }))}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Payment Status</label>
                  <select
                    value={form.paymentStatus}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        paymentStatus: e.target.value as 'Paid' | 'Pending',
                      }))
                    }
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                <span className="text-slate-600">Calculated Total Cost</span>
                <span className="font-mono font-bold text-slate-900">
                  {formatCurrency(form.quantity * form.unitCost)}
                </span>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium bg-slate-100 text-slate-700 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-lg cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Purchase'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Purchase"
        message={`Delete purchase ${deleteTarget?.purchaseNumber || ''}?`}
        loading={saving}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setSaving(true);
          try {
            await deletePurchase(deleteTarget.purchaseId);
            setDeleteTarget(null);
            notify('success', 'Purchase record deleted.');
          } catch (err) {
            notify('error', err instanceof Error ? err.message : 'Unable to delete purchase.');
          } finally {
            setSaving(false);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

// =====================================================================
// 3. EXPENSES MODULE
// =====================================================================
export const ExpensesModule: React.FC = () => {
  const { data, saveExpense, deleteExpense, notify } = useErpData();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ExpenseRecord | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState<{
    expenseId?: string;
    expenseNumber?: string;
    category: ExpenseCategory;
    description: string;
    amount: number;
    expenseDate: string;
    paymentMethod: PaymentMethod;
    vendor: string;
    notes: string;
  }>({
    category: 'Rent',
    description: '',
    amount: 0,
    expenseDate: todayIso(),
    paymentMethod: 'Bank Transfer',
    vendor: '',
    notes: '',
  });

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return data.expenses.filter((e) => {
      if (catFilter !== 'all' && e.category !== catFilter) return false;
      if (!term) return true;
      return (
        e.expenseNumber.toLowerCase().includes(term) ||
        e.description.toLowerCase().includes(term) ||
        e.vendor.toLowerCase().includes(term)
      );
    });
  }, [data.expenses, search, catFilter]);

  const totalSpend = useMemo(
    () => data.expenses.reduce((s, e) => s + e.amount, 0),
    [data.expenses]
  );

  const salariesTotal = useMemo(
    () =>
      data.expenses
        .filter((e) => e.category === 'Salaries')
        .reduce((s, e) => s + e.amount, 0),
    [data.expenses]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.description.trim() || form.amount <= 0) {
      notify('error', 'Description and a positive amount are required.');
      return;
    }
    setSaving(true);
    try {
      await saveExpense({
        ...form,
        description: form.description.trim(),
        vendor: form.vendor.trim(),
        notes: form.notes.trim(),
        amount: Number(form.amount),
      });
      setModalOpen(false);
      notify('success', form.expenseId ? 'Expense updated.' : 'Expense recorded.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to save expense.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Operating Expenses</h1>
          <p className="text-sm text-slate-500">
            Track boutique rent, tailor salaries, electricity, transport, and maintenance costs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm({
              category: 'Rent',
              description: '',
              amount: 0,
              expenseDate: todayIso(),
              paymentMethod: 'Bank Transfer',
              vendor: '',
              notes: '',
            });
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-lg hover:bg-slate-800 cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Add Expense</span>
        </button>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs font-medium text-slate-500">Total Recorded Expenses</span>
          <p className="text-xl font-bold tabular-nums text-rose-700 mt-1">
            {formatCurrency(totalSpend)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs font-medium text-slate-500">Payroll / Tailor Salaries</span>
          <p className="text-xl font-bold tabular-nums text-slate-900 mt-1">
            {formatCurrency(salariesTotal)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs font-medium text-slate-500">Expense Vouchers</span>
          <p className="text-xl font-bold tabular-nums text-slate-900 mt-1">
            {data.expenses.length}
          </p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search voucher #, description, or payee..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
        >
          <option value="all">All Categories</option>
          {EXPENSE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <th className="py-3 px-4 font-semibold">Voucher #</th>
                <th className="py-3 px-4 font-semibold">Date</th>
                <th className="py-3 px-4 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold">Description &amp; Payee</th>
                <th className="py-3 px-4 font-semibold">Method</th>
                <th className="py-3 px-4 font-semibold text-right">Amount</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((exp) => (
                <tr key={exp.expenseId} className="hover:bg-slate-50">
                  <td className="py-3.5 px-4 font-mono font-semibold text-slate-900">
                    {exp.expenseNumber}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-500">{exp.expenseDate}</td>
                  <td className="py-3.5 px-4 font-medium text-indigo-700">{exp.category}</td>
                  <td className="py-3.5 px-4">
                    <div className="font-medium text-slate-900">{exp.description}</div>
                    <div className="text-[11px] text-slate-500">{exp.vendor || '—'}</div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600">{exp.paymentMethod}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-rose-700">
                    {formatCurrency(exp.amount)}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setForm({ ...exp });
                          setModalOpen(true);
                        }}
                        className="p-1.5 rounded-md text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(exp)}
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                {form.expenseId ? 'Edit Expense' : 'Record Expense'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Category *</label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, category: e.target.value as ExpenseCategory }))
                    }
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    {EXPENSE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Amount (₹) *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={form.amount}
                    onChange={(e) => setForm((f) => ({ ...f, amount: Number(e.target.value) }))}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Description *</label>
                <input
                  type="text"
                  required
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="e.g. Monthly Atelier Rent — Kala Ghoda"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={form.expenseDate}
                    onChange={(e) => setForm((f) => ({ ...f, expenseDate: e.target.value }))}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Method</label>
                  <select
                    value={form.paymentMethod}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, paymentMethod: e.target.value as PaymentMethod }))
                    }
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Payee / Vendor</label>
                <input
                  type="text"
                  value={form.vendor}
                  onChange={(e) => setForm((f) => ({ ...f, vendor: e.target.value }))}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium bg-slate-100 text-slate-700 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-lg cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Expense"
        message={`Delete voucher ${deleteTarget?.expenseNumber || ''}?`}
        loading={saving}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setSaving(true);
          try {
            await deleteExpense(deleteTarget.expenseId);
            setDeleteTarget(null);
            notify('success', 'Expense voucher deleted.');
          } catch (err) {
            notify('error', err instanceof Error ? err.message : 'Unable to delete expense.');
          } finally {
            setSaving(false);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

// =====================================================================
// 4. FINANCE MODULE
// =====================================================================
export const FinanceModule: React.FC<{ onNavigateTab: (tab: AdminTab) => void }> = ({
  onNavigateTab,
}) => {
  const { data } = useErpData();

  const finance = useMemo(() => {
    const posIncome = data.sales.reduce((s, t) => s + t.totalAmount, 0);
    const orderInvoiced = data.invoices
      .filter((i) => i.orderId !== 'pos_direct')
      .reduce((s, i) => s + i.totalAmount, 0);
    const collectedTotal =
      data.payments.reduce((s, p) => s + p.amount, 0) ||
      data.invoices.reduce((s, i) => s + i.amountPaid, 0);
    const pendingReceivables = data.invoices.reduce((s, i) => s + i.remainingBalance, 0);
    const purchasesTotal = data.purchases.reduce((s, p) => s + p.totalCost, 0);
    const pendingPayables = data.purchases
      .filter((p) => p.paymentStatus === 'Pending')
      .reduce((s, p) => s + p.totalCost, 0);
    const expensesTotal = data.expenses.reduce((s, e) => s + e.amount, 0);
    const totalOutflow = purchasesTotal + expensesTotal;
    const netProfit = collectedTotal - totalOutflow;

    const expenseByCategory = EXPENSE_CATEGORIES.map((cat) => ({
      category: cat,
      amount: data.expenses
        .filter((e) => e.category === cat)
        .reduce((s, e) => s + e.amount, 0),
    })).filter((x) => x.amount > 0);

    const byMethod = PAYMENT_METHODS.map((m) => ({
      method: m,
      amount: data.payments
        .filter((p) => p.method === m)
        .reduce((s, p) => s + p.amount, 0),
    }));

    return {
      posIncome,
      orderInvoiced,
      collectedTotal,
      pendingReceivables,
      purchasesTotal,
      pendingPayables,
      expensesTotal,
      totalOutflow,
      netProfit,
      expenseByCategory,
      byMethod,
    };
  }, [data]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Financial Ledger &amp; Profit Summary
          </h1>
          <p className="text-sm text-slate-500">
            Income vs expenditure reconciliation, customer receivables, vendor payables, and net profit in ₹.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigateTab('sales')}
            className="px-3.5 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            Collect Payments
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('expenses')}
            className="px-3.5 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-lg hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            Record Expense
          </button>
        </div>
      </div>

      {/* Primary Financial Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500">Cash &amp; Bank Collected</span>
          <p className="text-2xl font-bold tabular-nums text-emerald-700 mt-1">
            {formatCurrency(finance.collectedTotal)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            POS ({formatCurrency(finance.posIncome)}) + Custom Orders
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500">Total Outflow (Purchases + Exp)</span>
          <p className="text-2xl font-bold tabular-nums text-rose-700 mt-1">
            {formatCurrency(finance.totalOutflow)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            Purchases {formatCurrency(finance.purchasesTotal)} · Exp {formatCurrency(finance.expensesTotal)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <span className="text-xs font-medium text-slate-500">Pending Receivables / Payables</span>
          <p className="text-2xl font-bold tabular-nums text-amber-700 mt-1">
            {formatCurrency(finance.pendingReceivables)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            Vendor Payables: {formatCurrency(finance.pendingPayables)}
          </p>
        </div>

        <div className="bg-[#0F172A] text-white rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-300">Net Profit Position</span>
            <Wallet className="w-4 h-4 text-orange-400" />
          </div>
          <p
            className={`text-2xl font-bold tabular-nums mt-1 ${
              finance.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {formatCurrency(finance.netProfit)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">Collected minus Purchases &amp; Expenses</p>
        </div>
      </div>

      {/* Breakdown Grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Expenditure Breakdown */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Operating Expense Breakdown</h2>
          {finance.expenseByCategory.length === 0 ? (
            <p className="text-xs text-slate-500">No operating expenses logged yet.</p>
          ) : (
            <div className="space-y-3">
              {finance.expenseByCategory.map((item) => {
                const pct =
                  finance.expensesTotal > 0
                    ? Math.round((item.amount / finance.expensesTotal) * 100)
                    : 0;
                return (
                  <div key={item.category} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-slate-800">{item.category}</span>
                      <span className="font-mono tabular-nums text-slate-600">
                        {formatCurrency(item.amount)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${Math.max(4, pct)}%` }}
                        className="h-full bg-indigo-500 rounded-full"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Collections by Payment Channel */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Collections by Payment Channel</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {finance.byMethod.map((ch) => (
              <div
                key={ch.method}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
              >
                <div>
                  <span className="text-xs font-medium text-slate-500">{ch.method}</span>
                  <p className="text-lg font-bold tabular-nums text-slate-900 mt-0.5">
                    {formatCurrency(ch.amount)}
                  </p>
                </div>
                <IndianRupee className="w-4 h-4 text-slate-400" />
              </div>
            ))}
          </div>
          <div className="pt-2 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between">
            <span>Custom Order Invoiced Gross</span>
            <span className="font-mono font-semibold text-slate-900">
              {formatCurrency(finance.orderInvoiced)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

// =====================================================================
// 5. USERS (STAFF) MODULE
// =====================================================================
export const UsersModule: React.FC = () => {
  const { data, saveStaffUser, deleteStaffUser, notify } = useErpData();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<StaffUser | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState<Omit<StaffUser, 'staffId'> & { staffId?: string }>({
    name: '',
    email: '',
    phone: '',
    roleName: 'Tailor',
    location: BOUTIQUE_LOCATIONS[0],
    status: 'Active',
    responsibilities: '',
  });

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return data.staffUsers.filter(
      (u) =>
        !term ||
        u.name.toLowerCase().includes(term) ||
        u.email.toLowerCase().includes(term) ||
        u.roleName.toLowerCase().includes(term)
    );
  }, [data.staffUsers, search]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      notify('error', 'Staff name and email are required.');
      return;
    }
    setSaving(true);
    try {
      await saveStaffUser({
        ...form,
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        responsibilities: form.responsibilities.trim(),
      });
      setModalOpen(false);
      notify('success', form.staffId ? 'Team member updated.' : 'Team member added.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to save staff member.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Team &amp; Staff Directory
          </h1>
          <p className="text-sm text-slate-500">
            Manage boutique managers, master tailors, sales stylists, and branch assignments.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm({
              name: '',
              email: '',
              phone: '',
              roleName: 'Tailor',
              location: BOUTIQUE_LOCATIONS[0],
              status: 'Active',
              responsibilities: '',
            });
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-lg hover:bg-slate-800 cursor-pointer shrink-0 whitespace-nowrap"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add Staff Member</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search staff by name, email, or role..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <th className="py-3 px-4 font-semibold">Employee</th>
                <th className="py-3 px-4 font-semibold">Role</th>
                <th className="py-3 px-4 font-semibold">Branch Location</th>
                <th className="py-3 px-4 font-semibold">Assigned Responsibilities</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((u) => (
                <tr key={u.staffId} className="hover:bg-slate-50">
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-slate-900">{u.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {u.email} · {u.phone}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-indigo-700">{u.roleName}</td>
                  <td className="py-3.5 px-4 text-slate-700">{u.location}</td>
                  <td className="py-3.5 px-4 text-slate-600 max-w-[260px]">
                    {u.responsibilities || '—'}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`font-semibold ${
                        u.status === 'Active' ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      {u.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setForm({ ...u });
                          setModalOpen(true);
                        }}
                        className="p-1.5 rounded-md text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(u)}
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                {form.staffId ? 'Edit Staff User' : 'Add Staff User'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Role</label>
                  <select
                    value={form.roleName}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        roleName: e.target.value as StaffUser['roleName'],
                      }))
                    }
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <option value="Admin">Admin</option>
                    <option value="Manager">Manager</option>
                    <option value="Tailor">Tailor</option>
                    <option value="Sales Staff">Sales Staff</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        status: e.target.value as 'Active' | 'Inactive',
                      }))
                    }
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Branch Location</label>
                <select
                  value={form.location}
                  onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                >
                  {BOUTIQUE_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Responsibilities</label>
                <textarea
                  rows={2}
                  value={form.responsibilities}
                  onChange={(e) => setForm((f) => ({ ...f, responsibilities: e.target.value }))}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium bg-slate-100 text-slate-700 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-lg cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Staff'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove Staff Member"
        message={`Remove ${deleteTarget?.name || ''} from the staff directory?`}
        loading={saving}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setSaving(true);
          try {
            await deleteStaffUser(deleteTarget.staffId);
            setDeleteTarget(null);
            notify('success', 'Staff member removed.');
          } catch (err) {
            notify('error', err instanceof Error ? err.message : 'Unable to remove staff.');
          } finally {
            setSaving(false);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

// =====================================================================
// 6. ROLES & PERMISSIONS MODULE
// =====================================================================
const PERMISSION_KEYS: { key: keyof RolePermission['permissions']; label: string }[] = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'pos', label: 'POS' },
  { key: 'clients', label: 'Clients' },
  { key: 'inventory', label: 'Inventory' },
  { key: 'orders', label: 'Orders' },
  { key: 'suppliers', label: 'Suppliers' },
  { key: 'purchases', label: 'Purchases' },
  { key: 'sales', label: 'Sales' },
  { key: 'expenses', label: 'Expenses' },
  { key: 'finance', label: 'Finance' },
  { key: 'analytics', label: 'Analytics' },
  { key: 'users', label: 'Users' },
  { key: 'roles', label: 'Roles' },
  { key: 'settings', label: 'Settings' },
];

export const RolesModule: React.FC = () => {
  const { data, saveRole, notify } = useErpData();
  const [savingId, setSavingId] = useState<string | null>(null);

  const togglePermission = async (
    roleObj: RolePermission,
    key: keyof RolePermission['permissions']
  ) => {
    setSavingId(roleObj.roleId);
    try {
      const updated: RolePermission = {
        ...roleObj,
        permissions: {
          ...roleObj.permissions,
          [key]: !roleObj.permissions[key],
        },
      };
      await saveRole(updated);
      notify('success', `${roleObj.roleName} permissions updated.`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to update role permissions.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Roles &amp; Access Permissions
        </h1>
        <p className="text-sm text-slate-500">
          Configure module access matrix for Admin, Manager, Tailor, and Sales Staff.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {data.roles.map((r) => {
          const enabledCount = Object.values(r.permissions).filter(Boolean).length;
          return (
            <div key={r.roleId} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 text-sm">{r.roleName}</span>
                <ShieldCheck className="w-4 h-4 text-indigo-600" />
              </div>
              <p className="text-xs text-slate-500">{r.description}</p>
              <p className="text-xs font-mono font-semibold text-slate-800 pt-1">
                {enabledCount} / {PERMISSION_KEYS.length} modules enabled
              </p>
            </div>
          );
        })}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <th className="py-3 px-4 font-semibold">Module</th>
                {data.roles.map((r) => (
                  <th key={r.roleId} className="py-3 px-4 font-semibold text-center whitespace-nowrap">
                    {r.roleName}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PERMISSION_KEYS.map((perm) => (
                <tr key={perm.key} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-medium text-slate-900">{perm.label}</td>
                  {data.roles.map((r) => {
                    const allowed = r.permissions[perm.key];
                    return (
                      <td key={r.roleId} className="py-3 px-4 text-center">
                        <button
                          type="button"
                          disabled={savingId === r.roleId}
                          onClick={() => void togglePermission(r, perm.key)}
                          className={`inline-flex items-center justify-center w-7 h-7 rounded-md border transition-colors cursor-pointer ${
                            allowed
                              ? 'bg-[#0F172A] border-[#0F172A] text-white'
                              : 'bg-white border-slate-200 text-slate-300 hover:border-slate-400'
                          }`}
                          aria-label={`Toggle ${perm.label} for ${r.roleName}`}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// =====================================================================
// 7. NOTIFICATIONS MODULE
// =====================================================================
export const NotificationsModule: React.FC<{ onNavigateTab: (tab: AdminTab) => void }> = ({
  onNavigateTab,
}) => {
  const { data } = useErpData();
  const [filter, setFilter] = useState<'all' | 'inventory' | 'deliveries' | 'payments'>('all');

  const alerts = useMemo(() => {
    const today = new Date();
    const nextWeek = new Date();
    nextWeek.setDate(today.getDate() + 7);
    const nextWeekIso = nextWeek.toISOString().slice(0, 10);

    const list: {
      id: string;
      category: 'inventory' | 'deliveries' | 'payments';
      title: string;
      detail: string;
      severity: 'high' | 'medium';
      targetTab: AdminTab;
      cta: string;
    }[] = [];

    data.fabrics
      .filter((f) => f.availableQuantity <= f.minStockLevel)
      .forEach((f) => {
        list.push({
          id: `fab_${f.fabricId}`,
          category: 'inventory',
          title: `Low Fabric Stock: ${f.name}`,
          detail: `Only ${f.availableQuantity} ${f.unit} remaining (threshold: ${f.minStockLevel} ${f.unit}).`,
          severity: 'high',
          targetTab: 'inventory',
          cta: 'Restock Fabric',
        });
      });

    data.products
      .filter((p) => p.stock <= 3)
      .forEach((p) => {
        list.push({
          id: `prd_${p.productId}`,
          category: 'inventory',
          title: `Low Ready-Made SKU: ${p.name}`,
          detail: `${p.sku} (${p.size}) has ${p.stock} units in stock.`,
          severity: 'medium',
          targetTab: 'inventory',
          cta: 'Check Catalogue',
        });
      });

    data.orders
      .filter((o) => o.status !== 'Delivered' && o.deliveryDate <= nextWeekIso)
      .forEach((o) => {
        list.push({
          id: `del_${o.orderId}`,
          category: 'deliveries',
          title: `Upcoming Delivery: ${o.orderNumber} (${o.customerName})`,
          detail: `${o.garmentCategory} due ${o.deliveryDate} · Current stage: ${o.status}.`,
          severity: o.deliveryDate < todayIso() ? 'high' : 'medium',
          targetTab: 'orders',
          cta: 'Inspect Order',
        });
      });

    data.invoices
      .filter((i) => i.remainingBalance > 0)
      .forEach((i) => {
        list.push({
          id: `inv_${i.invoiceId}`,
          category: 'payments',
          title: `Pending Payment: ${i.invoiceNumber} — ${i.customerName}`,
          detail: `Outstanding balance of ${formatCurrency(i.remainingBalance)} (Due ${i.dueDate}).`,
          severity: i.paymentStatus === 'Unpaid' ? 'high' : 'medium',
          targetTab: 'sales',
          cta: 'Record Payment',
        });
      });

    return list;
  }, [data]);

  const visibleAlerts = useMemo(
    () => (filter === 'all' ? alerts : alerts.filter((a) => a.category === filter)),
    [alerts, filter]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Operational Notifications Center
          </h1>
          <p className="text-sm text-slate-500">
            Live alerts for low inventory thresholds, upcoming tailoring deliveries, and unpaid invoices.
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs font-semibold">
          {(
            [
              { id: 'all', label: `All (${alerts.length})` },
              { id: 'inventory', label: 'Inventory' },
              { id: 'deliveries', label: 'Deliveries' },
              { id: 'payments', label: 'Payments' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md cursor-pointer whitespace-nowrap ${
                filter === tab.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {visibleAlerts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-2">
          <Bell className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-medium text-slate-700">All clear — no alerts in this category.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleAlerts.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                    item.severity === 'high'
                      ? 'bg-rose-50 text-rose-600'
                      : 'bg-amber-50 text-amber-600'
                  }`}
                >
                  {item.category === 'inventory' ? (
                    <AlertTriangle className="w-4 h-4" />
                  ) : item.category === 'deliveries' ? (
                    <CalendarClock className="w-4 h-4" />
                  ) : (
                    <Truck className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{item.detail}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab(item.targetTab)}
                className="px-3.5 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-lg hover:bg-slate-800 cursor-pointer shrink-0 whitespace-nowrap"
              >
                {item.cta}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// =====================================================================
// 8. SETTINGS MODULE
// =====================================================================
export const SettingsModule: React.FC = () => {
  const { data, saveSettings, isDemoMode, resetDemoData, notify } = useErpData();
  const [form, setForm] = useState<BoutiqueSettings>(data.settings);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveSettings(form);
      notify('success', 'Boutique ERP settings saved.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Boutique ERP Settings</h1>
        <p className="text-sm text-slate-500">
          Configure boutique branding, GSTIN tax details, default studio location, and invoice formatting.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
      >
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
          <SettingsIcon className="w-4 h-4 text-indigo-600" />
          <h2 className="text-sm font-semibold text-slate-900">Business Identity &amp; Tax Config</h2>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Boutique Name</label>
            <input
              type="text"
              required
              value={form.boutiqueName}
              onChange={(e) => setForm((f) => ({ ...f, boutiqueName: e.target.value }))}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Tagline</label>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => setForm((f) => ({ ...f, tagline: e.target.value }))}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">GSTIN</label>
            <input
              type="text"
              value={form.gstin}
              onChange={(e) => setForm((f) => ({ ...f, gstin: e.target.value }))}
              className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Invoice Prefix</label>
            <input
              type="text"
              value={form.invoicePrefix}
              onChange={(e) => setForm((f) => ({ ...f, invoicePrefix: e.target.value }))}
              className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Primary Phone</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Contact Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Default Studio Location</label>
            <select
              value={form.activeLocation}
              onChange={(e) => setForm((f) => ({ ...f, activeLocation: e.target.value }))}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
            >
              {BOUTIQUE_LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Default GST Rate (%)</label>
            <input
              type="number"
              min={0}
              max={28}
              value={form.taxRatePercent}
              onChange={(e) => setForm((f) => ({ ...f, taxRatePercent: Number(e.target.value) }))}
              className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Boutique Address</label>
          <input
            type="text"
            value={form.address}
            onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Invoice Footer Note</label>
          <input
            type="text"
            value={form.invoiceFooterNote}
            onChange={(e) => setForm((f) => ({ ...f, invoiceFooterNote: e.target.value }))}
            className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-lg hover:bg-slate-800 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </div>
      </form>

      {isDemoMode && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-amber-900">Demo Sandbox Data Management</h3>
            <p className="text-xs text-amber-800 mt-0.5">
              Demo Mode uses isolated local browser storage. Reset anytime to restore the original sample boutique records.
            </p>
          </div>
          <button
            type="button"
            onClick={resetDemoData}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-amber-600 text-white rounded-lg hover:bg-amber-700 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Demo Data</span>
          </button>
        </div>
      )}
    </div>
  );
};
