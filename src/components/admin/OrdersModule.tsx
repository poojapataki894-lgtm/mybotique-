import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Ruler, Scissors, Search, ShoppingBag, Trash2, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useErpData } from '../../contexts/ErpDataContext';
import { formatCurrency } from '../../lib/pdfInvoice';
import {
  GARMENT_CATEGORIES,
  ORDER_STATUSES,
  type GarmentCategory,
  type Order,
  type OrderStatus,
} from '../../types/boutique';
import { ConfirmDialog } from '../ConfirmDialog';
import { ProductionModule } from './ProductionModule';

interface OrdersModuleProps {
  selectedLocation: string;
  onOpenDesignStudio: (customerId: string, orderId?: string) => void;
}

const todayIso = () => new Date().toISOString().slice(0, 10);

export const OrdersModule: React.FC<OrdersModuleProps> = ({
  selectedLocation,
  onOpenDesignStudio,
}) => {
  const { user } = useAuth();
  const { data, saveOrder, updateOrderStatus, deleteOrder, notify } = useErpData();

  const [viewMode, setViewMode] = useState<'orders' | 'production'>('orders');
  const [search, setSearch] = useState('');
  const [orderTypeFilter, setOrderTypeFilter] = useState<'all' | 'Custom Stitching' | 'Ready-Made'>(
    'all'
  );
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Order | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    orderId: '',
    orderNumber: '',
    orderType: 'Custom Stitching' as 'Custom Stitching' | 'Ready-Made',
    customerId: '',
    garmentCategory: 'Dresses' as GarmentCategory,
    description: '',
    fabricId: '',
    quantity: 1,
    orderDate: todayIso(),
    trialDate: '',
    deliveryDate: todayIso(),
    totalAmount: 0,
    amountPaid: 0,
    status: 'Order Received' as OrderStatus,
    assignedTailor: '',
    notes: '',
    autoCreateInvoice: true,
    autoCreateProduction: true,
  });

  const filteredOrders = useMemo(() => {
    const term = search.trim().toLowerCase();
    return data.orders.filter((o) => {
      if (selectedLocation !== 'all' && o.location && o.location !== selectedLocation) return false;
      if (orderTypeFilter !== 'all' && (o.orderType || 'Custom Stitching') !== orderTypeFilter)
        return false;
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && o.garmentCategory !== categoryFilter) return false;
      if (!term) return true;
      return (
        o.orderNumber.toLowerCase().includes(term) ||
        o.customerName.toLowerCase().includes(term) ||
        o.description.toLowerCase().includes(term)
      );
    });
  }, [data.orders, selectedLocation, orderTypeFilter, statusFilter, categoryFilter, search]);

  const openCreate = () => {
    const firstCust = data.customers[0];
    setForm({
      orderId: '',
      orderNumber: '',
      orderType: 'Custom Stitching',
      customerId: firstCust?.customerId || '',
      garmentCategory: 'Dresses',
      description: '',
      fabricId: '',
      quantity: 1,
      orderDate: todayIso(),
      trialDate: '',
      deliveryDate: todayIso(),
      totalAmount: 5500,
      amountPaid: 2000,
      status: 'Order Received',
      assignedTailor: 'Imran Shaikh',
      notes: '',
      autoCreateInvoice: true,
      autoCreateProduction: true,
    });
    setModalOpen(true);
  };

  const openEdit = (o: Order) => {
    setForm({
      orderId: o.orderId,
      orderNumber: o.orderNumber,
      orderType: o.orderType || 'Custom Stitching',
      customerId: o.customerId,
      garmentCategory: o.garmentCategory,
      description: o.description || '',
      fabricId: o.fabricId || '',
      quantity: o.quantity,
      orderDate: o.orderDate,
      trialDate: o.trialDate || '',
      deliveryDate: o.deliveryDate,
      totalAmount: o.totalAmount,
      amountPaid: o.amountPaid,
      status: o.status,
      assignedTailor: o.assignedTailor || '',
      notes: o.notes || '',
      autoCreateInvoice: false,
      autoCreateProduction: false,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const customer = data.customers.find((c) => c.customerId === form.customerId);
    if (!customer) {
      notify('error', 'Please select a valid client.');
      return;
    }
    if (form.amountPaid > form.totalAmount) {
      notify('error', 'Advance paid cannot exceed total amount.');
      return;
    }
    const fabric = data.fabrics.find((f) => f.fabricId === form.fabricId);
    setSaving(true);
    try {
      await saveOrder(
        {
          orderId: form.orderId || undefined,
          orderNumber: form.orderNumber || undefined,
          orderType: form.orderType,
          customerId: customer.customerId,
          customerUid: customer.customerUid || '',
          customerEmail: customer.email || '',
          customerName: customer.name,
          customerContact: customer.phone,
          garmentCategory: form.garmentCategory,
          description: form.description,
          fabricId: fabric?.fabricId || '',
          fabricName: fabric?.name || '',
          quantity: Number(form.quantity) || 1,
          orderDate: form.orderDate,
          trialDate: form.trialDate,
          deliveryDate: form.deliveryDate,
          totalAmount: Number(form.totalAmount) || 0,
          amountPaid: Number(form.amountPaid) || 0,
          status: form.status,
          assignedTailor: form.assignedTailor,
          location:
            selectedLocation !== 'all' ? selectedLocation : data.settings.activeLocation,
          notes: form.notes,
        },
        form.orderId
          ? undefined
          : {
              createInitialInvoice: form.autoCreateInvoice,
              createInitialProduction: form.autoCreateProduction,
              recordedBy: user?.email || 'Admin',
            }
      );
      setModalOpen(false);
      notify('success', form.orderId ? 'Order updated.' : 'New order created.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save order.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (order: Order, nextStatus: OrderStatus) => {
    try {
      await updateOrderStatus(order.orderId, nextStatus);
      notify('success', `Order ${order.orderNumber} updated to ${nextStatus}.`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  const previewBalance = Math.max(
    0,
    (Number(form.totalAmount) || 0) - (Number(form.amountPaid) || 0)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Orders &amp; Workshop Production
          </h1>
          <p className="text-sm text-slate-500">
            Manage custom stitching orders, ready-made sales orders, and live tailor assignments.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenDesignStudio(data.customers[0]?.customerId || '')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 text-slate-800 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Ruler className="w-3.5 h-3.5 text-orange-600" />
            <span>Open Design Studio</span>
          </button>
          <button
            type="button"
            onClick={openCreate}
            disabled={data.customers.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-lg hover:bg-slate-800 disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Order</span>
          </button>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs font-semibold w-fit">
        <button
          type="button"
          onClick={() => setViewMode('orders')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md cursor-pointer whitespace-nowrap ${
            viewMode === 'orders' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>Orders Register ({data.orders.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setViewMode('production')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md cursor-pointer whitespace-nowrap ${
            viewMode === 'production' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          <Scissors className="w-3.5 h-3.5" />
          <span>Production Tracker ({data.productionUpdates.length})</span>
        </button>
      </div>

      {viewMode === 'production' ? (
        <ProductionModule />
      ) : (
        <>
          <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order #, client, or description..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              />
            </div>
            <div className="md:col-span-2">
              <select
                value={orderTypeFilter}
                onChange={(e) =>
                  setOrderTypeFilter(e.target.value as 'all' | 'Custom Stitching' | 'Ready-Made')
                }
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              >
                <option value="all">All Order Types</option>
                <option value="Custom Stitching">Custom Stitching</option>
                <option value="Ready-Made">Ready-Made</option>
              </select>
            </div>
            <div className="md:col-span-3">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              >
                <option value="all">All Statuses</option>
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              >
                <option value="all">All Categories</option>
                {GARMENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {filteredOrders.length === 0 ? (
              <div className="p-12 text-center text-sm text-slate-500">No matching orders found.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <th className="py-3 px-4 font-semibold">Order #</th>
                      <th className="py-3 px-4 font-semibold">Client</th>
                      <th className="py-3 px-4 font-semibold">Type · Garment</th>
                      <th className="py-3 px-4 font-semibold">Delivery</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Total</th>
                      <th className="py-3 px-4 font-semibold text-right">Balance</th>
                      <th className="py-3 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredOrders.map((o) => (
                      <tr key={o.orderId} className="hover:bg-slate-50">
                        <td className="py-3.5 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                          {o.orderNumber}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">{o.customerName}</div>
                          <div className="text-[11px] font-mono text-slate-500">
                            {o.customerContact}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="text-slate-900 font-medium">
                            {o.orderType || 'Custom Stitching'} · {o.garmentCategory} ×{o.quantity}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate max-w-[200px]">
                            {o.fabricName || o.description}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          {o.deliveryDate}
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            value={o.status}
                            onChange={(e) =>
                              void handleQuickStatus(o, e.target.value as OrderStatus)
                            }
                            className="px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-900"
                          >
                            {ORDER_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                          {formatCurrency(o.totalAmount)}
                        </td>
                        <td
                          className={`py-3.5 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                            o.remainingBalance > 0 ? 'text-rose-600' : 'text-emerald-700'
                          }`}
                        >
                          {formatCurrency(o.remainingBalance)}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => onOpenDesignStudio(o.customerId, o.orderId)}
                              title="Edit in Design & Measurement Studio"
                              className="p-1.5 rounded-md text-orange-600 hover:bg-orange-50 cursor-pointer"
                            >
                              <Ruler className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEdit(o)}
                              title="Edit order"
                              className="p-1.5 rounded-md text-slate-600 hover:bg-slate-100 cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(o)}
                              title="Delete order"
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
            )}
          </div>
        </>
      )}

      {/* Create/Edit Order Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                {form.orderId ? `Edit Order ${form.orderNumber}` : 'Create Boutique Order'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Client *</label>
                  <select
                    required
                    value={form.customerId}
                    onChange={(e) => setForm((f) => ({ ...f, customerId: e.target.value }))}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    {data.customers.map((c) => (
                      <option key={c.customerId} value={c.customerId}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Order Type</label>
                  <select
                    value={form.orderType}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        orderType: e.target.value as 'Custom Stitching' | 'Ready-Made',
                      }))
                    }
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <option value="Custom Stitching">Custom Stitching</option>
                    <option value="Ready-Made">Ready-Made</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                  <select
                    value={form.garmentCategory}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, garmentCategory: e.target.value as GarmentCategory }))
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
                <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Fabric</label>
                  <select
                    value={form.fabricId}
                    onChange={(e) => setForm((f) => ({ ...f, fabricId: e.target.value }))}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <option value="">Client Supplied / Ready-Made</option>
                    {data.fabrics.map((fab) => (
                      <option key={fab.fabricId} value={fab.fabricId}>
                        {fab.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Qty *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={form.quantity}
                    onChange={(e) => setForm((f) => ({ ...f, quantity: Number(e.target.value) }))}
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, status: e.target.value as OrderStatus }))
                    }
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Order Date</label>
                  <input
                    type="date"
                    required
                    value={form.orderDate}
                    onChange={(e) => setForm((f) => ({ ...f, orderDate: e.target.value }))}
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Trial Date</label>
                  <input
                    type="date"
                    value={form.trialDate}
                    onChange={(e) => setForm((f) => ({ ...f, trialDate: e.target.value }))}
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Delivery Date
                  </label>
                  <input
                    type="date"
                    required
                    value={form.deliveryDate}
                    onChange={(e) => setForm((f) => ({ ...f, deliveryDate: e.target.value }))}
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Total (₹)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={form.totalAmount}
                    onChange={(e) => setForm((f) => ({ ...f, totalAmount: Number(e.target.value) }))}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Advance (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.amountPaid}
                    onChange={(e) => setForm((f) => ({ ...f, amountPaid: Number(e.target.value) }))}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <span className="block text-xs font-medium text-slate-500 mb-1">Balance</span>
                  <div className="px-3 py-2 text-sm font-mono font-bold text-slate-900 bg-slate-200 rounded-lg">
                    {formatCurrency(previewBalance)}
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Assigned Tailor
                  </label>
                  <input
                    type="text"
                    value={form.assignedTailor}
                    onChange={(e) => setForm((f) => ({ ...f, assignedTailor: e.target.value }))}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
                  <input
                    type="text"
                    value={form.notes}
                    onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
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
                  {saving ? 'Saving...' : 'Save Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Order"
        message={`Delete order ${deleteTarget?.orderNumber || ''}?`}
        loading={saving}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setSaving(true);
          try {
            await deleteOrder(deleteTarget.orderId);
            setDeleteTarget(null);
            notify('success', 'Order deleted.');
          } finally {
            setSaving(false);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
