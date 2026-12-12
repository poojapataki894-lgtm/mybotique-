import React, { useMemo, useState } from 'react';
import {
  CreditCard,
  Download,
  Eye,
  FileText,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { deleteInvoice, recordManualPayment, saveInvoice } from '../../lib/firestoreService';
import { downloadInvoicePdf, formatCurrency } from '../../lib/pdfInvoice';
import {
  PAYMENT_METHODS,
  type Invoice,
  type Order,
  type Payment,
  type PaymentMethod,
} from '../../types/boutique';
import { ConfirmDialog } from '../ConfirmDialog';

interface BillingModuleProps {
  invoices: Invoice[];
  payments: Payment[];
  orders: Order[];
  adminEmail: string;
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

const todayIso = () => new Date().toISOString().slice(0, 10);

export const BillingModule: React.FC<BillingModuleProps> = ({
  invoices,
  payments,
  orders,
  adminEmail,
  onRefresh,
  onNotify,
}) => {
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
    const totalBilled = invoices.reduce((s, i) => s + i.totalAmount, 0);
    const totalCollected = invoices.reduce((s, i) => s + i.amountPaid, 0);
    const outstanding = invoices.reduce((s, i) => s + i.remainingBalance, 0);
    return { totalBilled, totalCollected, outstanding };
  }, [invoices]);

  const filteredInvoices = useMemo(() => {
    const term = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (statusFilter !== 'all' && inv.paymentStatus !== statusFilter) return false;
      if (!term) return true;
      return (
        inv.invoiceNumber.toLowerCase().includes(term) ||
        inv.orderNumber.toLowerCase().includes(term) ||
        inv.customerName.toLowerCase().includes(term)
      );
    });
  }, [invoices, search, statusFilter]);

  const handleGenerateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    const order = orders.find((o) => o.orderId === selectedOrderId);
    if (!order) {
      onNotify('error', 'Select an order to generate an invoice.');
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
      await onRefresh();
      setCreateOpen(false);
      onNotify('success', 'Invoice generated and saved to Firestore.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to generate invoice.');
    } finally {
      setSaving(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalInv) return;
    if (paymentForm.amount <= 0) {
      onNotify('error', 'Payment amount must be greater than zero.');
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
        recordedBy: adminEmail,
      });
      await onRefresh();
      setPaymentModalInv(null);
      onNotify('success', 'Manual payment recorded and invoice balance updated.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to record payment.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteInvoice(deleteTarget.invoiceId);
      await onRefresh();
      setDeleteTarget(null);
      onNotify('success', 'Invoice deleted.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete invoice.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-3xl font-display font-semibold text-[#232023]">
            Billing &amp; Payment Management
          </h1>
          <p className="text-sm text-[#6E6566]">
            Generate invoices, record Cash/UPI/Bank Transfer installments, print, or export PDF receipts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setSelectedOrderId(orders[0]?.orderId || '');
            setDueDate(orders[0]?.deliveryDate || todayIso());
            setInvoiceNotes('');
            setCreateOpen(true);
          }}
          disabled={orders.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#232023] text-[#FAF7F2] rounded-lg hover:bg-[#3A353A] disabled:opacity-40 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Generate Invoice</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid sm:grid-cols-3 gap-4 no-print">
        <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-5">
          <span className="text-xs text-[#6E6566]">Total Invoiced</span>
          <p className="text-2xl font-display font-semibold tabular-nums mt-1 text-[#232023]">
            {formatCurrency(summary.totalBilled)}
          </p>
        </div>
        <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-5">
          <span className="text-xs text-[#6E6566]">Collected Payments</span>
          <p className="text-2xl font-display font-semibold tabular-nums mt-1 text-[#2F6B48]">
            {formatCurrency(summary.totalCollected)}
          </p>
        </div>
        <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-5">
          <span className="text-xs text-[#6E6566]">Outstanding Balances</span>
          <p className="text-2xl font-display font-semibold tabular-nums mt-1 text-[#9E3B42]">
            {formatCurrency(summary.outstanding)}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 no-print">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#6E6566] absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice #, order #, or client..."
            className="w-full pl-10 pr-3 py-2 text-xs bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#EFE7DC] rounded-lg text-xs font-medium self-start">
          {(['all', 'Paid', 'Partially Paid', 'Unpaid'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-md cursor-pointer whitespace-nowrap ${
                statusFilter === st ? 'bg-[#FFFDFB] text-[#232023] shadow-sm' : 'text-[#6E6566]'
              }`}
            >
              {st === 'all' ? 'All Invoices' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Invoices Table */}
      <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl overflow-hidden no-print">
        {filteredInvoices.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <FileText className="w-8 h-8 text-[#9E6367] mx-auto" />
            <p className="text-base font-medium text-[#232023]">No invoices found</p>
            <p className="text-xs text-[#6E6566]">Generate an invoice from any active order.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[#FAF7F2] border-b border-[#E5D9C8] text-[#6E6566]">
                  <th className="py-3 px-4 font-medium">Invoice #</th>
                  <th className="py-3 px-4 font-medium">Order</th>
                  <th className="py-3 px-4 font-medium">Customer</th>
                  <th className="py-3 px-4 font-medium text-right">Total</th>
                  <th className="py-3 px-4 font-medium text-right">Paid</th>
                  <th className="py-3 px-4 font-medium text-right">Remaining</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE7DC]">
                {filteredInvoices.map((inv) => {
                  const invPayments = payments.filter((p) => p.invoiceId === inv.invoiceId);
                  return (
                    <tr key={inv.invoiceId} className="hover:bg-[#FAF7F2]">
                      <td className="py-3.5 px-4 font-mono font-medium text-[#232023] whitespace-nowrap">
                        {inv.invoiceNumber}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[#6E6566] whitespace-nowrap">
                        {inv.orderNumber}
                      </td>
                      <td className="py-3.5 px-4 text-[#232023]">{inv.customerName}</td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#232023]">
                        {formatCurrency(inv.totalAmount)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#2F6B48]">
                        {formatCurrency(inv.amountPaid)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#9E3B42]">
                        {formatCurrency(inv.remainingBalance)}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[#232023] whitespace-nowrap">
                        {inv.paymentStatus}
                      </td>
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
                              title="Record payment"
                              className="p-1.5 rounded-md text-[#2F6B48] hover:bg-[#F4FAF6] cursor-pointer"
                            >
                              <CreditCard className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setViewInvoice(inv)}
                            title="View / Print invoice"
                            className="p-1.5 rounded-md text-[#6E6566] hover:bg-[#EFE7DC] cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => downloadInvoicePdf(inv, invPayments)}
                            title="Download PDF"
                            className="p-1.5 rounded-md text-[#9E6367] hover:bg-[#F7E6E8] cursor-pointer"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(inv)}
                            title="Delete invoice"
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

      {/* Payment History Table */}
      <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-6 space-y-3 no-print">
        <h2 className="text-xl font-display font-semibold text-[#232023]">Payment Ledger</h2>
        {payments.length === 0 ? (
          <p className="text-xs text-[#6E6566]">No manual payments recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5D9C8] text-[#6E6566]">
                  <th className="py-2 pr-3 font-medium">Date</th>
                  <th className="py-2 px-3 font-medium">Invoice #</th>
                  <th className="py-2 px-3 font-medium">Client</th>
                  <th className="py-2 px-3 font-medium">Method</th>
                  <th className="py-2 px-3 font-medium">Reference</th>
                  <th className="py-2 pl-3 font-medium text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE7DC]">
                {payments.map((p) => (
                  <tr key={p.paymentId}>
                    <td className="py-2.5 pr-3 font-mono text-[#6E6566]">{p.paymentDate}</td>
                    <td className="py-2.5 px-3 font-mono text-[#232023]">{p.invoiceNumber}</td>
                    <td className="py-2.5 px-3 text-[#232023]">{p.customerName}</td>
                    <td className="py-2.5 px-3 text-[#232023]">{p.method}</td>
                    <td className="py-2.5 px-3 text-[#6E6566]">{p.reference || '—'}</td>
                    <td className="py-2.5 pl-3 text-right font-mono tabular-nums font-medium text-[#2F6B48]">
                      {formatCurrency(p.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Generate Invoice Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-[#232023]/40 flex items-center justify-center p-4 no-print">
          <div className="w-full max-w-md bg-[#FFFDFB] border border-[#E5D9C8] rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E5D9C8] pb-3">
              <h2 className="text-2xl font-display font-semibold text-[#232023]">Generate Invoice</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1.5 rounded-lg text-[#6E6566] hover:bg-[#EFE7DC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleGenerateInvoice} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#232023] mb-1">Select Order *</label>
                <select
                  required
                  value={selectedOrderId}
                  onChange={(e) => setSelectedOrderId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                >
                  {orders.map((o) => (
                    <option key={o.orderId} value={o.orderId}>
                      {o.orderNumber} — {o.customerName} ({formatCurrency(o.totalAmount)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#232023] mb-1">Due Date</label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#232023] mb-1">Invoice Notes</label>
                <textarea
                  rows={2}
                  value={invoiceNotes}
                  onChange={(e) => setInvoiceNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 text-sm font-medium bg-[#EFE7DC] text-[#232023] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-medium bg-[#232023] text-[#FAF7F2] rounded-lg disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Generating...' : 'Create Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Manual Payment Modal */}
      {paymentModalInv && (
        <div className="fixed inset-0 z-50 bg-[#232023]/40 flex items-center justify-center p-4 no-print">
          <div className="w-full max-w-md bg-[#FFFDFB] border border-[#E5D9C8] rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E5D9C8] pb-3">
              <div>
                <h2 className="text-2xl font-display font-semibold text-[#232023]">Record Payment</h2>
                <p className="text-xs text-[#6E6566]">
                  {paymentModalInv.invoiceNumber} · Balance Due:{' '}
                  {formatCurrency(paymentModalInv.remainingBalance)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPaymentModalInv(null)}
                className="p-1.5 rounded-lg text-[#6E6566] hover:bg-[#EFE7DC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleRecordPayment} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">Amount (INR) *</label>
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
                    className="w-full px-3 py-2 text-sm font-mono bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">Method *</label>
                  <select
                    value={paymentForm.method}
                    onChange={(e) =>
                      setPaymentForm((f) => ({ ...f, method: e.target.value as PaymentMethod }))
                    }
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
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
                  <label className="block text-xs font-medium text-[#232023] mb-1">Payment Date *</label>
                  <input
                    type="date"
                    required
                    value={paymentForm.paymentDate}
                    onChange={(e) =>
                      setPaymentForm((f) => ({ ...f, paymentDate: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">
                    Reference / UPI ID
                  </label>
                  <input
                    type="text"
                    value={paymentForm.reference}
                    onChange={(e) =>
                      setPaymentForm((f) => ({ ...f, reference: e.target.value }))
                    }
                    placeholder="UTR / Receipt #"
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#232023] mb-1">Notes</label>
                <input
                  type="text"
                  value={paymentForm.notes}
                  onChange={(e) => setPaymentForm((f) => ({ ...f, notes: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setPaymentModalInv(null)}
                  className="px-4 py-2 text-sm font-medium bg-[#EFE7DC] text-[#232023] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-medium bg-[#232023] text-[#FAF7F2] rounded-lg disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Recording...' : 'Save Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable / Preview Invoice Modal */}
      {viewInvoice && (
        <div className="fixed inset-0 z-50 bg-[#232023]/40 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white border border-[#E5D9C8] rounded-2xl p-8 space-y-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-[#E5D9C8] pb-4">
              <div>
                <h2 className="text-3xl font-display font-semibold text-[#232023]">BoutiqueEase</h2>
                <p className="text-xs text-[#6E6566]">Bespoke Atelier &amp; Tailoring Invoice</p>
              </div>
              <div className="text-right">
                <div className="font-mono text-sm font-semibold text-[#232023]">
                  {viewInvoice.invoiceNumber}
                </div>
                <div className="text-xs text-[#6E6566]">Status: {viewInvoice.paymentStatus}</div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-[#6E6566] block">Billed To</span>
                <span className="font-semibold text-sm text-[#232023]">{viewInvoice.customerName}</span>
                <span className="block text-[#6E6566] mt-0.5">{viewInvoice.customerContact}</span>
              </div>
              <div className="sm:text-right">
                <span className="text-[#6E6566] block">Order Reference</span>
                <span className="font-mono font-medium text-[#232023]">{viewInvoice.orderNumber}</span>
                <span className="block text-[#6E6566] mt-0.5">
                  Due: {viewInvoice.dueDate || 'On delivery'}
                </span>
              </div>
            </div>

            <div className="border-t border-b border-[#E5D9C8] py-4 space-y-2 text-xs">
              <div className="flex justify-between font-medium text-[#232023]">
                <span>{viewInvoice.garmentCategory || 'Bespoke Garment'} Tailoring</span>
                <span className="font-mono tabular-nums">{formatCurrency(viewInvoice.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-[#6E6566]">
                <span>Amount Paid</span>
                <span className="font-mono tabular-nums">{formatCurrency(viewInvoice.amountPaid)}</span>
              </div>
              <div className="flex justify-between font-semibold text-sm text-[#232023] pt-2 border-t border-[#EFE7DC]">
                <span>Remaining Balance</span>
                <span className="font-mono tabular-nums">
                  {formatCurrency(viewInvoice.remainingBalance)}
                </span>
              </div>
            </div>

            {viewInvoice.notes && (
              <p className="text-xs text-[#6E6566]">Notes: {viewInvoice.notes}</p>
            )}

            <div className="flex flex-wrap justify-end gap-3 pt-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#EFE7DC] text-[#232023] rounded-lg cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadInvoicePdf(
                    viewInvoice,
                    payments.filter((p) => p.invoiceId === viewInvoice.invoiceId)
                  )
                }
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#B67B7E] text-white rounded-lg cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setViewInvoice(null)}
                className="px-4 py-2 text-xs font-medium bg-[#232023] text-white rounded-lg cursor-pointer"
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
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
