import React, { useMemo, useState } from 'react';
import { Check, Edit3, Plus, Scissors, Search, Trash2, X } from 'lucide-react';
import { deleteProductionUpdate, saveProductionUpdate } from '../../lib/firestoreService';
import {
  PRODUCTION_STAGES,
  type Order,
  type ProductionStage,
  type ProductionUpdate,
} from '../../types/boutique';
import { ConfirmDialog } from '../ConfirmDialog';

interface ProductionModuleProps {
  productionUpdates: ProductionUpdate[];
  orders: Order[];
  adminEmail: string;
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

const todayIso = () => new Date().toISOString().slice(0, 10);

export const ProductionModule: React.FC<ProductionModuleProps> = ({
  productionUpdates,
  orders,
  adminEmail,
  onRefresh,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ProductionUpdate | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    productionId: '',
    orderId: '',
    stage: 'Design confirmation' as ProductionStage,
    assignedTailor: '',
    startDate: todayIso(),
    expectedCompletionDate: todayIso(),
    notes: '',
  });

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return productionUpdates.filter((p) => {
      if (stageFilter !== 'all' && p.stage !== stageFilter) return false;
      if (!term) return true;
      return (
        p.orderNumber.toLowerCase().includes(term) ||
        p.customerName.toLowerCase().includes(term) ||
        p.assignedTailor.toLowerCase().includes(term)
      );
    });
  }, [productionUpdates, search, stageFilter]);

  const openCreate = () => {
    const firstOrder = orders[0];
    setForm({
      productionId: '',
      orderId: firstOrder?.orderId || '',
      stage: 'Design confirmation',
      assignedTailor: firstOrder?.assignedTailor || '',
      startDate: firstOrder?.orderDate || todayIso(),
      expectedCompletionDate: firstOrder?.deliveryDate || todayIso(),
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (p: ProductionUpdate) => {
    setForm({
      productionId: p.productionId,
      orderId: p.orderId,
      stage: p.stage,
      assignedTailor: p.assignedTailor,
      startDate: p.startDate || todayIso(),
      expectedCompletionDate: p.expectedCompletionDate || todayIso(),
      notes: p.notes || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const order = orders.find((o) => o.orderId === form.orderId);
    if (!order) {
      onNotify('error', 'Select an order for this production tracker.');
      return;
    }
    setSaving(true);
    try {
      await saveProductionUpdate({
        productionId: form.productionId || undefined,
        orderId: order.orderId,
        orderNumber: order.orderNumber,
        customerId: order.customerId,
        customerUid: order.customerUid || '',
        customerEmail: order.customerEmail || '',
        customerName: order.customerName,
        stage: form.stage,
        assignedTailor: form.assignedTailor || 'Unassigned',
        startDate: form.startDate,
        expectedCompletionDate: form.expectedCompletionDate,
        notes: form.notes,
        updatedBy: adminEmail,
      });
      await onRefresh();
      setModalOpen(false);
      onNotify('success', 'Production schedule saved to Firestore.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save production update.');
    } finally {
      setSaving(false);
    }
  };

  const handleStageQuickClick = async (p: ProductionUpdate, stage: ProductionStage) => {
    try {
      await saveProductionUpdate({
        productionId: p.productionId,
        orderId: p.orderId,
        orderNumber: p.orderNumber,
        customerId: p.customerId,
        customerUid: p.customerUid,
        customerEmail: p.customerEmail,
        customerName: p.customerName,
        stage,
        assignedTailor: p.assignedTailor,
        startDate: p.startDate,
        expectedCompletionDate: p.expectedCompletionDate,
        notes: p.notes,
        updatedBy: adminEmail,
      });
      await onRefresh();
      onNotify('success', `${p.orderNumber} moved to ${stage}.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to update stage.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteProductionUpdate(deleteTarget.productionId);
      await onRefresh();
      setDeleteTarget(null);
      onNotify('success', 'Production record removed.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete production record.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-semibold text-[#232023]">
            Stitching &amp; Production Tracker
          </h1>
          <p className="text-sm text-[#6E6566]">
            Assign tailors, schedule completion dates, and advance garments across 9 workshop stages.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          disabled={orders.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#232023] text-[#FAF7F2] rounded-lg hover:bg-[#3A353A] disabled:opacity-40 transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Schedule Order</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6E6566] absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by order number, customer, or tailor..."
            className="w-full pl-10 pr-3 py-2 text-xs bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
          />
        </div>
        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          className="sm:w-64 px-3 py-2 text-xs bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
        >
          <option value="all">All 9 Production Stages</option>
          {PRODUCTION_STAGES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {/* Timeline Cards */}
      {filtered.length === 0 ? (
        <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-12 text-center space-y-2">
          <Scissors className="w-8 h-8 text-[#9E6367] mx-auto" />
          <p className="text-base font-medium text-[#232023]">No active production schedules</p>
          <p className="text-xs text-[#6E6566]">
            Schedule an existing order to assign a tailor and track workshop stages.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const currentIdx = PRODUCTION_STAGES.indexOf(item.stage);
            return (
              <div
                key={item.productionId}
                className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E6566]">
                      <span className="font-mono font-semibold text-[#232023]">{item.orderNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#232023]">{item.customerName}</span>
                      <span aria-hidden="true">·</span>
                      <span>Tailor: {item.assignedTailor || 'Unassigned'}</span>
                    </div>
                    <p className="text-xs text-[#6E6566] font-mono">
                      Start: {item.startDate || '—'} · Target Completion: {item.expectedCompletionDate || '—'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-[#9E6367]">{item.stage}</span>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="p-1.5 rounded-md text-[#6E6566] hover:bg-[#EFE7DC] cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="p-1.5 rounded-md text-[#9E3B42] hover:bg-[#FDF6F7] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* 9-stage interactive timeline */}
                <div className="grid grid-cols-3 sm:grid-cols-9 gap-2">
                  {PRODUCTION_STAGES.map((stage, idx) => {
                    const done = idx <= currentIdx;
                    const isCurrent = idx === currentIdx;
                    return (
                      <button
                        key={stage}
                        type="button"
                        onClick={() => void handleStageQuickClick(item, stage)}
                        className={`text-left p-2 rounded-lg border text-[11px] transition-colors cursor-pointer ${
                          isCurrent
                            ? 'bg-[#F7E6E8] border-[#B67B7E] text-[#232023] font-semibold'
                            : done
                              ? 'bg-[#FAF7F2] border-[#E5D9C8] text-[#232023]'
                              : 'bg-white border-[#EFE7DC] text-[#6E6566] hover:border-[#E5D9C8]'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-mono text-[10px]">0{idx + 1}</span>
                          {done && <Check className="w-3 h-3 text-[#9E6367]" />}
                        </div>
                        <div className="leading-tight">{stage}</div>
                      </button>
                    );
                  })}
                </div>

                {item.notes && (
                  <p className="text-xs text-[#6E6566] border-t border-[#EFE7DC] pt-3">
                    Workshop Notes: {item.notes}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#232023]/40 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#FFFDFB] border border-[#E5D9C8] rounded-2xl p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E5D9C8] pb-3">
              <h2 className="text-2xl font-display font-semibold text-[#232023]">
                {form.productionId ? 'Update Production Stage' : 'Assign Production Schedule'}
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
                <label className="block text-xs font-medium text-[#232023] mb-1">Order *</label>
                <select
                  required
                  disabled={Boolean(form.productionId)}
                  value={form.orderId}
                  onChange={(e) => setForm((f) => ({ ...f, orderId: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg disabled:opacity-60"
                >
                  {orders.map((o) => (
                    <option key={o.orderId} value={o.orderId}>
                      {o.orderNumber} — {o.customerName} ({o.garmentCategory})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">Current Stage</label>
                  <select
                    value={form.stage}
                    onChange={(e) => setForm((f) => ({ ...f, stage: e.target.value as ProductionStage }))}
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  >
                    {PRODUCTION_STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">Assigned Tailor</label>
                  <input
                    type="text"
                    value={form.assignedTailor}
                    onChange={(e) => setForm((f) => ({ ...f, assignedTailor: e.target.value }))}
                    placeholder="Imran Shaikh"
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">Start Date</label>
                  <input
                    type="date"
                    value={form.startDate}
                    onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                    className="w-full px-3 py-2 text-sm font-mono bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">
                    Expected Completion
                  </label>
                  <input
                    type="date"
                    value={form.expectedCompletionDate}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, expectedCompletionDate: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#232023] mb-1">Production Notes</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium bg-[#EFE7DC] text-[#232023] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-medium bg-[#232023] text-[#FAF7F2] rounded-lg disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Schedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Production Schedule"
        message={`Remove production tracking entry for ${deleteTarget?.orderNumber || ''}?`}
        loading={saving}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
