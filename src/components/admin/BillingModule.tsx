import React, { useMemo, useState } from 'react';
import {
  CreditCard,
  Download,
  Eye,
  FileText,
  Plus,
  Printer,
  Search,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useErpData } from '../../contexts/ErpDataContext';
import { downloadInvoicePdf, formatCurrency } from '../../lib/pdfInvoice';
import { PAYMENT_METHODS, type Invoice, type PaymentMethod } from '../../types/boutique';
import { ConfirmDialog } from '../ConfirmDialog';

const todayIso = () => new Date().toISOString().slice(0, 10);

export const BillingModule: React.FC = () => {
  const { user } = useAuth();
  const { data, saveInvoice, recordManualPayment, deleteInvoice, notify } = useErpData();

  const [viewTab, setViewTab] = useState<'sales' | 'invoices' | 'payments'>('sales');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Paid' | 'Partially Paid' | 'Unpaid'>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [dueDate, setDueDate] = useState(todayIso());
  const [invoiceNotes, setInvoiceNotes] = useState('');

  const [paymentModalInv, setPaymentModalInv] = useState<Invoice | null>(null);
  const [paymentForm, setPaymentForm] = useState({
    amount: 0,
    method: 'UPI' as PaymentMethod,
    reference: '',
    paymentDate: todayIso(),
    notes: '',
  });

  const [viewInvoice, setViewInvoice] = useState<Invoice | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Invoice | null>(null);
  const [saving, setSaving] = useState(false);

  const summary = useMemo(() => {
    const posRevenue = data.sales.reduce((s, t) => s + t.totalAmount, 0);
    const totalInvoiced = data.invoices.reduce((s, i) => s + i.totalAmount, 0);
    const totalCollected = data.invoices.reduce((s, i) => s + i.amountPaid, 0);
    const outstanding = data.invoices.reduce((s, i) => s + i.remainingBalance, 0);
    return { posRevenue, totalInvoiced, totalCollected, outstanding };
  }, [data.sales, data.invoices]);

  const filteredSales = useMemo(() => {
    const term = search.trim().toLowerCase();
    return data.sales.filter((s) => {
      if (!term) return true;
      return (
        s.saleNumber.toLowerCase().includes(term) ||
        s.customerName.toLowerCase().includes(term) ||
        s.itemsSummary.toLowerCase().includes(term)
      );
    });
  }, [data.sales, search]);

  const filteredInvoices = useMemo(() => {
    const term = search.trim().toLowerCase();
    return data.invoices.filter((inv) => {
      if (statusFilter !== 'all' && inv.paymentStatus !== statusFilter) return false;
      if (!term) return true;
      return (
        inv.invoiceNumber.toLowerCase().includes(term) ||
        inv.orderNumber.toLowerCase().includes(term) ||
        inv.customerName.toLowerCase().includes(term)
      );
    });
  }, [data.invoices, search, statusFilter]);

  const handleGenerateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    const order = data.orders.find((o) => o.orderId === selectedOrderId);
    if (!order) {
      notify('error', 'Select an order to generate an invoice.');
      return;
    }
    setSaving(true);
    try {
      await saveInvoice({
        orderId: order.orderId,
        orderNumber: order.orderNumber,
        customerId: order.customerId,
        customerUid: order.customerUid,
        customerEmail: order.customerEmail,
        customerName: order.customerName,
        customerContact: order.customerContact,
        garmentCategory: order.garmentCategory,
        totalAmount: order.totalAmount,
        amountPaid: order.amountPaid,
        dueDate: dueDate || order.deliveryDate,
        notes: invoiceNotes || order.notes,
      });
      setCreateOpen(false);
      notify('success', 'Invoice generated.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to generate invoice.');
    } finally {
      setSaving(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalInv) return;
    if (paymentForm.amount <= 0) {
      notify('error', 'Amount must be greater than zero.');
      return;
    }
    setSaving(true);
    try {
      await recordManualPayment({
        invoice: paymentModalInv,
        amount: Number(paymentForm.amount),
        method: paymentForm.method,
        reference: paymentForm.reference,
        paymentDate: paymentForm.paymentDate,
        notes: paymentForm.notes,
        recordedBy: user?.email || 'Admin',
      });
      setPaymentModalInv(null);
      notify('success', 'Payment recorded and invoice balance updated.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to record payment.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Sales, Billing &amp; Invoices
          </h1>
          <p className="text-sm text-slate-500">
            Track POS retail sales, custom order invoices, Cash/UPI/Card/Bank payments, and PDF receipts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setSelectedOrderId(data.orders[0]?.orderId || '');
            setDueDate(data.orders[0]?.deliveryDate || todayIso());
            setInvoiceNotes('');
            setCreateOpen(true);
          }}
          disabled={data.orders.length === 0}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-lg hover:bg-slate-800 disabled:opacity-40 cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Generate Invoice</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid sm:grid-cols-4 gap-4 no-print">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs font-medium text-slate-500">POS Sales</span>
          <p className="text-xl font-bold tabular-nums text-slate-900 mt-1">
            {formatCurrency(summary.posRevenue)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs font-medium text-slate-500">Total Invoiced</span>
          <p className="text-xl font-bold tabular-nums text-slate-900 mt-1">
            {formatCurrency(summary.totalInvoiced)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs font-medium text-slate-500">Collected</span>
          <p className="text-xl font-bold tabular-nums text-emerald-700 mt-1">
            {formatCurrency(summary.totalCollected)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs font-medium text-slate-500">Pending Dues</span>
          <p className="text-xl font-bold tabular-nums text-rose-700 mt-1">
            {formatCurrency(summary.outstanding)}
          </p>
        </div>
      </div>

      {/* Sub-tabs & Search */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs font-semibold self-start">
          <button
            type="button"
            onClick={() => setViewTab('sales')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md cursor-pointer whitespace-nowrap ${
              viewTab === 'sales' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>POS Sales ({data.sales.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setViewTab('invoices')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md cursor-pointer whitespace-nowrap ${
              viewTab === 'invoices' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Invoices ({data.invoices.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setViewTab('payments')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md cursor-pointer whitespace-nowrap ${
              viewTab === 'payments' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Receipts ({data.payments.length})</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search bill #, client, or item..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
            />
          </div>
          {viewTab === 'invoices' && (
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | 'Paid' | 'Partially Paid' | 'Unpaid')
              }
              className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
            >
              <option value="all">All Statuses</option>
              <option value="Paid">Paid</option>
              <option value="Partially Paid">Partially Paid</option>
              <option value="Unpaid">Unpaid</option>
            </select>
          )}
        </div>
      </div>

      {/* Sales Table */}
      {viewTab === 'sales' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden no-print">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <th className="py-3 px-4 font-semibold">Bill #</th>
                  <th className="py-3 px-4 font-semibold">Date</th>
                  <th className="py-3 px-4 font-semibold">Customer</th>
                  <th className="py-3 px-4 font-semibold">Items Sold</th>
                  <th className="py-3 px-4 font-semibold">Method</th>
                  <th className="py-3 px-4 font-semibold text-right">Discount</th>
                  <th className="py-3 px-4 font-semibold text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSales.map((s) => (
                  <tr key={s.saleId} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                      {s.saleNumber}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-500 whitespace-nowrap">
                      {s.saleDate}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-900">{s.customerName}</td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-[260px] truncate">
                      {s.itemsSummary}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">{s.paymentMethod}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-500">
                      {formatCurrency(s.discount)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700">
                      {formatCurrency(s.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Invoices Table */}
      {viewTab === 'invoices' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden no-print">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <th className="py-3 px-4 font-semibold">Invoice #</th>
                  <th className="py-3 px-4 font-semibold">Order</th>
                  <th className="py-3 px-4 font-semibold">Customer</th>
                  <th className="py-3 px-4 font-semibold text-right">Total</th>
                  <th className="py-3 px-4 font-semibold text-right">Paid</th>
                  <th className="py-3 px-4 font-semibold text-right">Balance</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInvoices.map((inv) => {
                  const invPayments = data.payments.filter((p) => p.invoiceId === inv.invoiceId);
                  return (
                    <tr key={inv.invoiceId} className="hover:bg-slate-50">
                      <td className="py-3.5 px-4 font-mono font-semibold text-slate-900">
                        {inv.invoiceNumber}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-500">{inv.orderNumber}</td>
                      <td className="py-3.5 px-4 text-slate-900">{inv.customerName}</td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                        {formatCurrency(inv.totalAmount)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-emerald-700">
                        {formatCurrency(inv.amountPaid)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-rose-700">
                        {formatCurrency(inv.remainingBalance)}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-800">{inv.paymentStatus}</td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1">
                          {inv.remainingBalance > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setPaymentModalInv(inv);
                                setPaymentForm({
                                  amount: inv.remainingBalance,
                                  method: 'UPI',
                                  reference: '',
                                  paymentDate: todayIso(),
                                  notes: '',
                                });
                              }}
                              title="Record Payment"
                              className="p-1.5 rounded-md text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                            >
                              <CreditCard className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setViewInvoice(inv)}
                            className="p-1.5 rounded-md text-slate-600 hover:bg-slate-100 cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => downloadInvoicePdf(inv, invPayments)}
                            className="p-1.5 rounded-md text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(inv)}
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
      )}

      {/* Payment Receipts Table */}
      {viewTab === 'payments' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden no-print">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <th className="py-3 px-4 font-semibold">Date</th>
                  <th className="py-3 px-4 font-semibold">Invoice #</th>
                  <th className="py-3 px-4 font-semibold">Client</th>
                  <th className="py-3 px-4 font-semibold">Method</th>
                  <th className="py-3 px-4 font-semibold">Reference</th>
                  <th className="py-3 px-4 font-semibold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.payments.map((p) => (
                  <tr key={p.paymentId} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-slate-500">{p.paymentDate}</td>
                    <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                      {p.invoiceNumber}
                    </td>
                    <td className="py-3 px-4 text-slate-900">{p.customerName}</td>
                    <td className="py-3 px-4 text-slate-700">{p.method}</td>
                    <td className="py-3 px-4 text-slate-500">{p.reference || '—'}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700">
                      {formatCurrency(p.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Generate Invoice Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4 no-print">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">Generate Invoice</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleGenerateInvoice} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Order *</label>
                <select
                  required
                  value={selectedOrderId}
                  onChange={(e) => setSelectedOrderId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                >
                  {data.orders.map((o) => (
                    <option key={o.orderId} value={o.orderId}>
                      {o.orderNumber} — {o.customerName} ({formatCurrency(o.totalAmount)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Due Date</label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={invoiceNotes}
                  onChange={(e) => setInvoiceNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 text-xs font-medium bg-slate-100 text-slate-700 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-lg cursor-pointer"
                >
                  Create Invoice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {paymentModalInv && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4 no-print">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Record Payment</h2>
                <p className="text-xs text-slate-500">
                  {paymentModalInv.invoiceNumber} · Due:{' '}
                  {formatCurrency(paymentModalInv.remainingBalance)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPaymentModalInv(null)}
                className="p-1.5 rounded-lg text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleRecordPayment} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Amount (₹) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={paymentModalInv.remainingBalance}
                    step="0.01"
                    required
                    value={paymentForm.amount}
                    onChange={(e) =>
                      setPaymentForm((f) => ({ ...f, amount: Number(e.target.value) }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Method *</label>
                  <select
                    value={paymentForm.method}
                    onChange={(e) =>
                      setPaymentForm((f) => ({ ...f, method: e.target.value as PaymentMethod }))
                    }
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={paymentForm.paymentDate}
                    onChange={(e) =>
                      setPaymentForm((f) => ({ ...f, paymentDate: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    UTR / Reference
                  </label>
                  <input
                    type="text"
                    value={paymentForm.reference}
                    onChange={(e) =>
                      setPaymentForm((f) => ({ ...f, reference: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setPaymentModalInv(null)}
                  className="px-4 py-2 text-xs font-medium bg-slate-100 text-slate-700 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-lg cursor-pointer"
                >
                  Save Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Invoice Modal */}
      {viewInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl p-8 space-y-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">{data.settings.boutiqueName}</h2>
                <p className="text-xs text-slate-500">Tax Invoice · {data.settings.gstin}</p>
              </div>
              <div className="text-right">
                <div className="font-mono text-sm font-bold text-slate-900">
                  {viewInvoice.invoiceNumber}
                </div>
                <div className="text-xs text-slate-500">{viewInvoice.paymentStatus}</div>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-500 block">Billed To</span>
                <span className="font-semibold text-sm text-slate-900">
                  {viewInvoice.customerName}
                </span>
                <span className="block text-slate-500">{viewInvoice.customerContact}</span>
              </div>
              <div className="sm:text-right">
                <span className="text-slate-500 block">Order Reference</span>
                <span className="font-mono font-semibold text-slate-900">
                  {viewInvoice.orderNumber}
                </span>
                <span className="block text-slate-500">Due: {viewInvoice.dueDate}</span>
              </div>
            </div>
            <div className="border-t border-b border-slate-200 py-4 space-y-2 text-xs">
              <div className="flex justify-between font-medium text-slate-900">
                <span>{viewInvoice.garmentCategory}</span>
                <span className="font-mono tabular-nums">{formatCurrency(viewInvoice.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Amount Paid</span>
                <span className="font-mono tabular-nums">{formatCurrency(viewInvoice.amountPaid)}</span>
              </div>
              <div className="flex justify-between font-bold text-sm text-slate-900 pt-2 border-t border-slate-100">
                <span>Remaining Balance</span>
                <span className="font-mono tabular-nums">
                  {formatCurrency(viewInvoice.remainingBalance)}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2.5 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-slate-100 text-slate-800 rounded-lg cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadInvoicePdf(
                    viewInvoice,
                    data.payments.filter((p) => p.invoiceId === viewInvoice.invoiceId)
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-orange-600 text-white rounded-lg cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setViewInvoice(null)}
                className="px-4 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Invoice"
        message={`Delete invoice ${deleteTarget?.invoiceNumber || ''}?`}
        loading={saving}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setSaving(true);
          try {
            await deleteInvoice(deleteTarget.invoiceId);
            setDeleteTarget(null);
            notify('success', 'Invoice deleted.');
          } finally {
            setSaving(false);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
