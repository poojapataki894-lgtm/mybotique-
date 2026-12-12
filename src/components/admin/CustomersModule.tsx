import React, { useMemo, useState } from 'react';
import { Edit3, Eye, Plus, Search, Trash2, Users, X } from 'lucide-react';
import { deleteCustomer, saveCustomer } from '../../lib/firestoreService';
import { formatCurrency } from '../../lib/pdfInvoice';
import type { Customer, Measurement, Order } from '../../types/boutique';
import { ConfirmDialog } from '../ConfirmDialog';

interface CustomersModuleProps {
  customers: Customer[];
  orders: Order[];
  measurements: Measurement[];
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

const EMPTY_FORM = {
  customerId: '',
  customerUid: '',
  name: '',
  email: '',
  phone: '',
  address: '',
  notes: '',
};

export const CustomersModule: React.FC<CustomersModuleProps> = ({
  customers,
  orders,
  measurements,
  onRefresh,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'active' | 'balance'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [detailCustomer, setDetailCustomer] = useState<Customer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const ordersByCustomer = useMemo(() => {
    const map = new Map<string, Order[]>();
    orders.forEach((o) => {
      const list = map.get(o.customerId) || [];
      list.push(o);
      map.set(o.customerId, list);
    });
    return map;
  }, [orders]);

  const filteredCustomers = useMemo(() => {
    const term = search.trim().toLowerCase();
    return customers.filter((c) => {
      const custOrders = ordersByCustomer.get(c.customerId) || [];
      if (filterMode === 'active' && !custOrders.some((o) => o.status !== 'Delivered')) return false;
      if (filterMode === 'balance' && !custOrders.some((o) => o.remainingBalance > 0)) return false;
      if (!term) return true;
      return (
        c.name.toLowerCase().includes(term) ||
        c.email.toLowerCase().includes(term) ||
        c.phone.toLowerCase().includes(term)
      );
    });
  }, [customers, search, filterMode, ordersByCustomer]);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (cust: Customer) => {
    setForm({
      customerId: cust.customerId,
      customerUid: cust.customerUid || '',
      name: cust.name,
      email: cust.email,
      phone: cust.phone,
      address: cust.address || '',
      notes: cust.notes || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) {
      onNotify('error', 'Customer name and phone number are required.');
      return;
    }
    setSaving(true);
    try {
      await saveCustomer({
        customerId: form.customerId || undefined,
        customerUid: form.customerUid,
        name: form.name,
        email: form.email,
        phone: form.phone,
        address: form.address,
        notes: form.notes,
      });
      await onRefresh();
      setModalOpen(false);
      onNotify('success', form.customerId ? 'Customer record updated in Firestore.' : 'New customer added to Firestore.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not save customer.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteCustomer(deleteTarget.customerId);
      await onRefresh();
      if (detailCustomer?.customerId === deleteTarget.customerId) setDetailCustomer(null);
      setDeleteTarget(null);
      onNotify('success', 'Customer deleted from Firestore.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete customer.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-semibold text-[#232023]">Customer Directory</h1>
          <p className="text-sm text-[#6E6566]">
            Manage boutique client contacts, style notes, and inspect full order histories.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#232023] text-[#FAF7F2] rounded-lg hover:bg-[#3A353A] transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Customer</span>
        </button>
      </div>

      {/* Search & Filter Controls */}
      <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#6E6566] absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by client name, email, or phone..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg focus:outline-none focus:border-[#B67B7E]"
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#EFE7DC] rounded-lg text-xs font-medium self-start">
          {(
            [
              ['all', 'All Clients'],
              ['active', 'Active Orders'],
              ['balance', 'Balance Due'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilterMode(key)}
              className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                filterMode === key ? 'bg-[#FFFDFB] text-[#232023] shadow-sm' : 'text-[#6E6566]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Customer Table */}
      <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl overflow-hidden">
        {filteredCustomers.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Users className="w-8 h-8 text-[#9E6367] mx-auto" />
            <p className="text-base font-medium text-[#232023]">No matching customers found</p>
            <p className="text-xs text-[#6E6566]">
              Add a new boutique client or adjust your search filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[#FAF7F2] border-b border-[#E5D9C8] text-[#6E6566]">
                  <th className="py-3 px-4 font-medium">Client Name</th>
                  <th className="py-3 px-4 font-medium">Phone</th>
                  <th className="py-3 px-4 font-medium">Email</th>
                  <th className="py-3 px-4 font-medium">Address</th>
                  <th className="py-3 px-4 font-medium text-right">Orders</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE7DC]">
                {filteredCustomers.map((c) => {
                  const custOrders = ordersByCustomer.get(c.customerId) || [];
                  return (
                    <tr key={c.customerId} className="hover:bg-[#FAF7F2]">
                      <td className="py-3.5 px-4 font-medium text-[#232023]">{c.name}</td>
                      <td className="py-3.5 px-4 font-mono text-[#232023]">{c.phone}</td>
                      <td className="py-3.5 px-4 text-[#6E6566]">{c.email || '—'}</td>
                      <td className="py-3.5 px-4 text-[#6E6566] max-w-[200px] truncate">
                        {c.address || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#232023]">
                        {custOrders.length}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailCustomer(c)}
                            title="View details & order history"
                            className="p-1.5 rounded-md text-[#6E6566] hover:bg-[#EFE7DC] hover:text-[#232023] cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(c)}
                            title="Edit customer"
                            className="p-1.5 rounded-md text-[#6E6566] hover:bg-[#EFE7DC] hover:text-[#232023] cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(c)}
                            title="Delete customer"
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

      {/* Customer Details Drawer / Modal */}
      {detailCustomer && (
        <div className="fixed inset-0 z-50 bg-[#232023]/40 flex justify-end">
          <div className="w-full max-w-xl bg-[#FFFDFB] h-full overflow-y-auto p-6 sm:p-8 border-l border-[#E5D9C8] space-y-6">
            <div className="flex items-start justify-between border-b border-[#E5D9C8] pb-4">
              <div>
                <h2 className="text-2xl font-display font-semibold text-[#232023]">
                  {detailCustomer.name}
                </h2>
                <p className="text-xs text-[#6E6566] font-mono mt-1">
                  {detailCustomer.phone} · {detailCustomer.email || 'No email'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailCustomer(null)}
                className="p-2 rounded-lg text-[#6E6566] hover:bg-[#EFE7DC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-xs bg-[#FAF7F2] border border-[#E5D9C8] rounded-xl p-4">
              <div>
                <span className="text-[#6E6566] block">Address</span>
                <span className="text-[#232023] font-medium">{detailCustomer.address || 'Not recorded'}</span>
              </div>
              <div>
                <span className="text-[#6E6566] block">Saved Measurement Sheets</span>
                <span className="text-[#232023] font-mono font-medium">
                  {measurements.filter((m) => m.customerId === detailCustomer.customerId).length} profiles
                </span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-[#6E6566] block">Atelier Notes</span>
                <span className="text-[#232023]">{detailCustomer.notes || 'No custom notes added.'}</span>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-lg font-display font-semibold text-[#232023]">Order History</h3>
              {(ordersByCustomer.get(detailCustomer.customerId) || []).length === 0 ? (
                <p className="text-xs text-[#6E6566]">No orders placed for this client yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {(ordersByCustomer.get(detailCustomer.customerId) || []).map((ord) => (
                    <div
                      key={ord.orderId}
                      className="p-4 rounded-xl border border-[#E5D9C8] bg-[#FAF7F2] flex items-center justify-between gap-4 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="font-mono font-medium text-[#232023]">
                          {ord.orderNumber} · {ord.garmentCategory}
                        </div>
                        <div className="text-[#6E6566]">
                          {ord.status} · Delivery {ord.deliveryDate}
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        <div className="font-semibold text-[#232023]">{formatCurrency(ord.totalAmount)}</div>
                        <div className="text-[#9E3B42]">
                          Bal: {formatCurrency(ord.remainingBalance)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Customer Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#232023]/40 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#FFFDFB] border border-[#E5D9C8] rounded-2xl p-6 sm:p-7 space-y-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E5D9C8] pb-3">
              <h2 className="text-2xl font-display font-semibold text-[#232023]">
                {form.customerId ? 'Edit Customer' : 'Add New Customer'}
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
              <div>
                <label className="block text-xs font-medium text-[#232023] mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full px-3.5 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg focus:outline-none focus:border-[#B67B7E]"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    className="w-full px-3.5 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg focus:outline-none focus:border-[#B67B7E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">Email Address</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    className="w-full px-3.5 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg focus:outline-none focus:border-[#B67B7E]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#232023] mb-1">Address</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                  className="w-full px-3.5 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg focus:outline-none focus:border-[#B67B7E]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#232023] mb-1">Style &amp; Fit Notes</label>
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  className="w-full px-3.5 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg focus:outline-none focus:border-[#B67B7E]"
                />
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
                  {saving ? 'Saving...' : 'Save Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Customer"
        message={`Are you sure you want to remove ${deleteTarget?.name || 'this customer'} from your directory?`}
        loading={saving}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
