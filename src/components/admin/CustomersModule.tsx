import React, { useMemo, useState } from 'react';
import { Edit3, Eye, Plus, Ruler, Search, Trash2, Users, X } from 'lucide-react';
import { useErpData } from '../../contexts/ErpDataContext';
import { formatCurrency } from '../../lib/pdfInvoice';
import type { Customer, Order } from '../../types/boutique';
import { ConfirmDialog } from '../ConfirmDialog';

interface CustomersModuleProps {
  onOpenDesignStudio: (customerId: string) => void;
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

export const CustomersModule: React.FC<CustomersModuleProps> = ({ onOpenDesignStudio }) => {
  const { data, saveCustomer, deleteCustomer, notify } = useErpData();
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'active' | 'balance'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [detailCustomer, setDetailCustomer] = useState<Customer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const ordersByCustomer = useMemo(() => {
    const map = new Map<string, Order[]>();
    data.orders.forEach((o) => {
      const list = map.get(o.customerId) || [];
      list.push(o);
      map.set(o.customerId, list);
    });
    return map;
  }, [data.orders]);

  const filteredCustomers = useMemo(() => {
    const term = search.trim().toLowerCase();
    return data.customers.filter((c) => {
      const custOrders = ordersByCustomer.get(c.customerId) || [];
      if (filterMode === 'active' && !custOrders.some((o) => o.status !== 'Delivered')) return false;
      if (filterMode === 'balance' && !custOrders.some((o) => o.remainingBalance > 0)) return false;
      if (!term) return true;
      return (
        c.name.toLowerCase().includes(term) ||
        c.email.toLowerCase().includes(term) ||
        c.phone.toLowerCase().includes(term) ||
        c.address.toLowerCase().includes(term)
      );
    });
  }, [data.customers, search, filterMode, ordersByCustomer]);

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
      notify('error', 'Client name and phone number are required.');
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
      setModalOpen(false);
      notify('success', form.customerId ? 'Client updated.' : 'New client added.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Could not save client.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteCustomer(deleteTarget.customerId);
      if (detailCustomer?.customerId === deleteTarget.customerId) setDetailCustomer(null);
      setDeleteTarget(null);
      notify('success', 'Client removed from directory.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to delete client.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Clients Directory</h1>
          <p className="text-sm text-slate-500">
            Manage client contacts, body measurement profiles, and complete order history.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#0F172A] text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Add Client</span>
        </button>
      </div>

      {/* Search & Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by client name, email, phone, or city..."
            className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs font-medium self-start">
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
                filterMode === key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredCustomers.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Users className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-900">No matching clients found</p>
            <p className="text-xs text-slate-500">Add a new client or adjust your search filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <th className="py-3 px-4 font-semibold">Client Name</th>
                  <th className="py-3 px-4 font-semibold">Phone</th>
                  <th className="py-3 px-4 font-semibold">Email</th>
                  <th className="py-3 px-4 font-semibold">Address</th>
                  <th className="py-3 px-4 font-semibold text-right">Orders</th>
                  <th className="py-3 px-4 font-semibold text-right">Measurements</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCustomers.map((c) => {
                  const custOrders = ordersByCustomer.get(c.customerId) || [];
                  const custMeasCount = data.measurements.filter(
                    (m) => m.customerId === c.customerId
                  ).length;
                  return (
                    <tr key={c.customerId} className="hover:bg-slate-50">
                      <td className="py-3.5 px-4 font-semibold text-slate-900">{c.name}</td>
                      <td className="py-3.5 px-4 font-mono text-slate-700 whitespace-nowrap">
                        {c.phone}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">{c.email || '—'}</td>
                      <td className="py-3.5 px-4 text-slate-500 max-w-[220px] truncate">
                        {c.address || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900">
                        {custOrders.length}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-indigo-600">
                        {custMeasCount}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenDesignStudio(c.customerId)}
                            title="Open in Design & Measurement Studio"
                            className="p-1.5 rounded-md text-orange-600 hover:bg-orange-50 cursor-pointer"
                          >
                            <Ruler className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDetailCustomer(c)}
                            title="View client details"
                            className="p-1.5 rounded-md text-slate-600 hover:bg-slate-100 cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(c)}
                            title="Edit client"
                            className="p-1.5 rounded-md text-slate-600 hover:bg-slate-100 cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(c)}
                            title="Delete client"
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
        )}
      </div>

      {/* Client Details Drawer */}
      {detailCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex justify-end">
          <div className="w-full max-w-xl bg-white h-full overflow-y-auto p-6 sm:p-8 border-l border-slate-200 space-y-6">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">{detailCustomer.name}</h2>
                <p className="text-xs text-slate-500 font-mono mt-1">
                  {detailCustomer.phone} · {detailCustomer.email || 'No email'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailCustomer(null)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-xs bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div>
                <span className="text-slate-500 block">Address</span>
                <span className="text-slate-900 font-medium">
                  {detailCustomer.address || 'Not recorded'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Saved Measurement Sheets</span>
                <span className="text-indigo-600 font-mono font-semibold">
                  {
                    data.measurements.filter((m) => m.customerId === detailCustomer.customerId)
                      .length
                  }{' '}
                  profiles
                </span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-500 block">Atelier Notes</span>
                <span className="text-slate-800">
                  {detailCustomer.notes || 'No custom notes added.'}
                </span>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  const id = detailCustomer.customerId;
                  setDetailCustomer(null);
                  onOpenDesignStudio(id);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-orange-600 text-white rounded-lg hover:bg-orange-500 cursor-pointer"
              >
                <Ruler className="w-4 h-4" />
                <span>Open Design &amp; Measurement Studio</span>
              </button>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">Order History</h3>
              {(ordersByCustomer.get(detailCustomer.customerId) || []).length === 0 ? (
                <p className="text-xs text-slate-500">No orders placed for this client yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {(ordersByCustomer.get(detailCustomer.customerId) || []).map((ord) => (
                    <div
                      key={ord.orderId}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-4 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="font-mono font-semibold text-slate-900">
                          {ord.orderNumber} · {ord.garmentCategory}
                        </div>
                        <div className="text-slate-500">
                          {ord.status} · Delivery {ord.deliveryDate}
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        <div className="font-semibold text-slate-900">
                          {formatCurrency(ord.totalAmount)}
                        </div>
                        <div
                          className={
                            ord.remainingBalance > 0 ? 'text-rose-600' : 'text-emerald-700'
                          }
                        >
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

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                {form.customerId ? 'Edit Client' : 'Add New Client'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Style &amp; Fit Notes
                </label>
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                />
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
                  className="px-5 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-lg disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Client'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Client"
        message={`Remove ${deleteTarget?.name || 'this client'} from your directory?`}
        loading={saving}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
