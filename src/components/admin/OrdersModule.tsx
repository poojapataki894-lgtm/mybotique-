import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Search, ShoppingBag, Trash2, X } from 'lucide-react';
import { deleteOrder, saveOrder, updateOrderStatus } from '../../lib/firestoreService';
import { formatCurrency } from '../../lib/pdfInvoice';
import {
  GARMENT_CATEGORIES,
  ORDER_STATUSES,
  type Customer,
  type Fabric,
  type GarmentCategory,
  type Order,
  type OrderStatus,
} from '../../types/boutique';
import { ConfirmDialog } from '../ConfirmDialog';

interface OrdersModuleProps {
  orders: Order[];
  customers: Customer[];
  fabrics: Fabric[];
  adminEmail: string;
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

const todayIso = () => new Date().toISOString().slice(0, 10);

export const OrdersModule: React.FC<OrdersModuleProps> = ({
  orders,
  customers,
  fabrics,
  adminEmail,
  onRefresh,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortField, setSortField] = useState<'orderDate' | 'deliveryDate' | 'totalAmount'>('orderDate');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Order | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    orderId: '',
    orderNumber: '',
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
    return [...orders]
      .filter((o) => {
        if (statusFilter !== 'all' && o.status !== statusFilter) return false;
        if (categoryFilter !== 'all' && o.garmentCategory !== categoryFilter) return false;
        if (!term) return true;
        return (
          o.orderNumber.toLowerCase().includes(term) ||
          o.customerName.toLowerCase().includes(term) ||
          o.description.toLowerCase().includes(term)
        );
      })
      .sort((a, b) => {
        if (sortField === 'totalAmount') return b.totalAmount - a.totalAmount;
        if (sortField === 'deliveryDate') return a.deliveryDate.localeCompare(b.deliveryDate);
        return b.orderDate.localeCompare(a.orderDate);
      });
  }, [orders, search, statusFilter, categoryFilter, sortField]);

  const openCreate = () => {
    const firstCust = customers[0];
    setForm({
      orderId: '',
      orderNumber: '',
      customerId: firstCust?.customerId || '',
      garmentCategory: 'Dresses',
      description: '',
      fabricId: '',
      quantity: 1,
      orderDate: todayIso(),
      trialDate: '',
      deliveryDate: todayIso(),
      totalAmount: 0,
      amountPaid: 0,
      status: 'Order Received',
      assignedTailor: '',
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
    const customer = customers.find((c) => c.customerId === form.customerId);
    if (!customer) {
      onNotify('error', 'Please select a valid customer before saving an order.');
      return;
    }
    if (form.totalAmount < 0 || form.amountPaid < 0 || form.amountPaid > form.totalAmount) {
      onNotify('error', 'Advance payment cannot exceed total price.');
      return;
    }

    const fabric = fabrics.find((f) => f.fabricId === form.fabricId);
    setSaving(true);
    try {
      await saveOrder(
        {
          orderId: form.orderId || undefined,
          orderNumber: form.orderNumber || undefined,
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
          notes: form.notes,
        },
        form.orderId
          ? undefined
          : {
              createInitialInvoice: form.autoCreateInvoice,
              createInitialProduction: form.autoCreateProduction,
              recordedBy: adminEmail,
            }
      );
      await onRefresh();
      setModalOpen(false);
      onNotify('success', form.orderId ? 'Order updated in Firestore.' : 'Order created and saved to Firestore.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save order.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (order: Order, nextStatus: OrderStatus) => {
    try {
      await updateOrderStatus(order.orderId, nextStatus);
      await onRefresh();
      onNotify('success', `Order ${order.orderNumber} updated to ${nextStatus}.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteOrder(deleteTarget.orderId);
      await onRefresh();
      setDeleteTarget(null);
      onNotify('success', 'Order removed from Firestore.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete order.');
    } finally {
      setSaving(false);
    }
  };

  const previewBalance = Math.max(0, (Number(form.totalAmount) || 0) - (Number(form.amountPaid) || 0));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-semibold text-[#232023]">Order Management</h1>
          <p className="text-sm text-[#6E6566]">
            Book bespoke garments, assign fabrics and trial dates, and track every stage to delivery.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          disabled={customers.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#232023] text-[#FAF7F2] rounded-lg hover:bg-[#3A353A] disabled:opacity-40 transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Order</span>
        </button>
      </div>

      {customers.length === 0 && (
        <div className="p-4 rounded-xl bg-[#FDF6F7] border border-[#E4B8BD] text-xs text-[#7D2830]">
          Add at least one customer in the Customer Directory before creating a garment order.
        </div>
      )}

      {/* Search, Filter & Sort Toolbar */}
      <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-[#6E6566] absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order ID, client, or garment..."
            className="w-full pl-10 pr-3 py-2 text-xs bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg focus:outline-none focus:border-[#B67B7E]"
          />
        </div>
        <div className="md:col-span-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg focus:outline-none focus:border-[#B67B7E]"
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
            className="w-full px-3 py-2 text-xs bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg focus:outline-none focus:border-[#B67B7E]"
          >
            <option value="all">All Categories</option>
            {GARMENT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <select
            value={sortField}
            onChange={(e) => setSortField(e.target.value as typeof sortField)}
            className="w-full px-3 py-2 text-xs bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg focus:outline-none focus:border-[#B67B7E]"
          >
            <option value="orderDate">Newest Order</option>
            <option value="deliveryDate">Delivery Date</option>
            <option value="totalAmount">Highest Value</option>
          </select>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl overflow-hidden">
        {filteredOrders.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <ShoppingBag className="w-8 h-8 text-[#9E6367] mx-auto" />
            <p className="text-base font-medium text-[#232023]">No orders found</p>
            <p className="text-xs text-[#6E6566]">Create a new garment order or adjust your filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[#FAF7F2] border-b border-[#E5D9C8] text-[#6E6566]">
                  <th className="py-3 px-4 font-medium">Order ID</th>
                  <th className="py-3 px-4 font-medium">Customer</th>
                  <th className="py-3 px-4 font-medium">Garment</th>
                  <th className="py-3 px-4 font-medium">Delivery</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Total</th>
                  <th className="py-3 px-4 font-medium text-right">Balance</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE7DC]">
                {filteredOrders.map((o) => (
                  <tr key={o.orderId} className="hover:bg-[#FAF7F2]">
                    <td className="py-3.5 px-4 font-mono font-medium text-[#232023] whitespace-nowrap">
                      {o.orderNumber}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#232023]">{o.customerName}</div>
                      <div className="text-[11px] font-mono text-[#6E6566]">{o.customerContact}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-[#232023]">
                        {o.garmentCategory} × {o.quantity}
                      </div>
                      <div className="text-[11px] text-[#6E6566] truncate max-w-[180px]">
                        {o.fabricName || o.description || 'Custom fabric'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-[#232023] whitespace-nowrap">
                      {o.deliveryDate}
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={o.status}
                        onChange={(e) => void handleQuickStatus(o, e.target.value as OrderStatus)}
                        className="px-2.5 py-1 text-xs bg-[#FAF7F2] border border-[#E5D9C8] rounded-md text-[#232023] focus:outline-none focus:border-[#B67B7E]"
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#232023] whitespace-nowrap">
                      {formatCurrency(o.totalAmount)}
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap ${
                        o.remainingBalance > 0 ? 'text-[#9E3B42]' : 'text-[#2F6B48]'
                      }`}
                    >
                      {formatCurrency(o.remainingBalance)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(o)}
                          title="Edit order"
                          className="p-1.5 rounded-md text-[#6E6566] hover:bg-[#EFE7DC] hover:text-[#232023] cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(o)}
                          title="Delete order"
                          className="p-1.5 rounded-md text-[#9E3B42] hover:bg-[#FDF6F7] cursor-pointer"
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

      {/* Create/Edit Order Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#232023]/40 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#FFFDFB] border border-[#E5D9C8] rounded-2xl p-6 sm:p-7 space-y-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E5D9C8] pb-3">
              <h2 className="text-2xl font-display font-semibold text-[#232023]">
                {form.orderId ? `Edit Order ${form.orderNumber}` : 'Create Bespoke Order'}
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
                  <label className="block text-xs font-medium text-[#232023] mb-1">Customer *</label>
                  <select
                    required
                    value={form.customerId}
                    onChange={(e) => setForm((f) => ({ ...f, customerId: e.target.value }))}
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  >
                    {customers.map((c) => (
                      <option key={c.customerId} value={c.customerId}>
                        {c.name} ({c.phone})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">Garment Category *</label>
                  <select
                    value={form.garmentCategory}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, garmentCategory: e.target.value as GarmentCategory }))
                    }
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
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
                <label className="block text-xs font-medium text-[#232023] mb-1">Garment Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Silhouette, embroidery, neckline, lining details..."
                  className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                />
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">Fabric Selection</label>
                  <select
                    value={form.fabricId}
                    onChange={(e) => setForm((f) => ({ ...f, fabricId: e.target.value }))}
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  >
                    <option value="">Client Provided / Custom</option>
                    {fabrics.map((fab) => (
                      <option key={fab.fabricId} value={fab.fabricId}>
                        {fab.name} ({fab.availableQuantity} {fab.unit})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">Quantity *</label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    required
                    value={form.quantity}
                    onChange={(e) => setForm((f) => ({ ...f, quantity: Number(e.target.value) }))}
                    className="w-full px-3 py-2 text-sm font-mono bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">Order Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as OrderStatus }))}
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">Order Date *</label>
                  <input
                    type="date"
                    required
                    value={form.orderDate}
                    onChange={(e) => setForm((f) => ({ ...f, orderDate: e.target.value }))}
                    className="w-full px-3 py-2 text-sm font-mono bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">Trial Date</label>
                  <input
                    type="date"
                    value={form.trialDate}
                    onChange={(e) => setForm((f) => ({ ...f, trialDate: e.target.value }))}
                    className="w-full px-3 py-2 text-sm font-mono bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">
                    Expected Delivery *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.deliveryDate}
                    onChange={(e) => setForm((f) => ({ ...f, deliveryDate: e.target.value }))}
                    className="w-full px-3 py-2 text-sm font-mono bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4 bg-[#FAF7F2] border border-[#E5D9C8] rounded-xl p-4">
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">Total Price (INR) *</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    value={form.totalAmount}
                    onChange={(e) => setForm((f) => ({ ...f, totalAmount: Number(e.target.value) }))}
                    className="w-full px-3 py-2 text-sm font-mono bg-[#FFFDFB] border border-[#E5D9C8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">Advance Paid (INR)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.amountPaid}
                    onChange={(e) => setForm((f) => ({ ...f, amountPaid: Number(e.target.value) }))}
                    className="w-full px-3 py-2 text-sm font-mono bg-[#FFFDFB] border border-[#E5D9C8] rounded-lg"
                  />
                </div>
                <div>
                  <span className="block text-xs font-medium text-[#6E6566] mb-1">Remaining Balance</span>
                  <div className="px-3 py-2 text-sm font-mono font-semibold text-[#232023] bg-[#EFE7DC] rounded-lg tabular-nums">
                    {formatCurrency(previewBalance)}
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">Assigned Tailor</label>
                  <input
                    type="text"
                    value={form.assignedTailor}
                    onChange={(e) => setForm((f) => ({ ...f, assignedTailor: e.target.value }))}
                    placeholder="Kavita Rao"
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">
                    Additional Instructions
                  </label>
                  <input
                    type="text"
                    value={form.notes}
                    onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                    placeholder="Concealed zipper, padded cups..."
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  />
                </div>
              </div>

              {!form.orderId && (
                <div className="flex flex-wrap gap-6 text-xs text-[#232023] pt-1">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.autoCreateInvoice}
                      onChange={(e) => setForm((f) => ({ ...f, autoCreateInvoice: e.target.checked }))}
                    />
                    <span>Automatically generate linked Invoice</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.autoCreateProduction}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, autoCreateProduction: e.target.checked }))
                      }
                    />
                    <span>Create Production Tracker schedule</span>
                  </label>
                </div>
              )}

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
        message={`Delete order ${deleteTarget?.orderNumber || ''} for ${deleteTarget?.customerName || ''}?`}
        loading={saving}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
