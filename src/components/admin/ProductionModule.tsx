import React, { useMemo, useState } from 'react';
import { Check, Edit3, Plus, Scissors, Search, Trash2, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useErpData } from '../../contexts/ErpDataContext';
import {
  PRODUCTION_STAGES,
  type ProductionStage,
  type ProductionUpdate,
} from '../../types/boutique';
import { ConfirmDialog } from '../ConfirmDialog';

const todayIso = () => new Date().toISOString().slice(0, 10);

export const ProductionModule: React.FC = () => {
  const { user } = useAuth();
  const { data, saveProductionUpdate, deleteProductionUpdate, notify } = useErpData();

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
    return data.productionUpdates.filter((p) => {
      if (stageFilter !== 'all' && p.stage !== stageFilter) return false;
      if (!term) return true;
      return (
        p.orderNumber.toLowerCase().includes(term) ||
        p.customerName.toLowerCase().includes(term) ||
        p.assignedTailor.toLowerCase().includes(term)
      );
    });
  }, [data.productionUpdates, search, stageFilter]);

  const openCreate = () => {
    const firstOrder = data.orders[0];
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
    const order = data.orders.find((o) => o.orderId === form.orderId);
    if (!order) {
      notify('error', 'Select an order for this production tracker.');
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
        updatedBy: user?.email || 'Admin',
      });
      setModalOpen(false);
      notify('success', 'Production schedule saved.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save production update.');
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
        updatedBy: user?.email || 'Admin',
      });
      notify('success', `${p.orderNumber} moved to ${stage}.`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to update stage.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteProductionUpdate(deleteTarget.productionId);
      setDeleteTarget(null);
      notify('success', 'Production schedule removed.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to delete schedule.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order #, client, or tailor..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
            />
          </div>
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="sm:w-56 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
          >
            <option value="all">All 9 Workshop Stages</option>
            {PRODUCTION_STAGES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={openCreate}
          disabled={data.orders.length === 0}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-lg hover:bg-slate-800 disabled:opacity-40 cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Schedule Order</span>
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-2">
          <Scissors className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-900">No active production schedules</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => {
            const currentIdx = PRODUCTION_STAGES.indexOf(item.stage);
            return (
              <div
                key={item.productionId}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                      <span className="font-mono font-bold text-slate-900">{item.orderNumber}</span>
                      <span>·</span>
                      <span className="font-semibold text-slate-900">{item.customerName}</span>
                      <span>·</span>
                      <span>Tailor: {item.assignedTailor || 'Unassigned'}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 font-mono">
                      Start: {item.startDate || '—'} · Target: {item.expectedCompletionDate || '—'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-orange-600">{item.stage}</span>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="p-1.5 rounded-md text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-9 gap-1.5">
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
                            ? 'bg-orange-50 border-orange-500 text-slate-900 font-semibold'
                            : done
                              ? 'bg-slate-50 border-slate-300 text-slate-800'
                              : 'bg-white border-slate-200 text-slate-400 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-mono text-[10px]">0{idx + 1}</span>
                          {done && <Check className="w-3 h-3 text-orange-600" />}
                        </div>
                        <div className="leading-tight">{stage}</div>
                      </button>
                    );
                  })}
                </div>

                {item.notes && (
                  <p className="text-xs text-slate-500 border-t border-slate-100 pt-2.5">
                    Workshop Notes: {item.notes}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                {form.productionId ? 'Update Production Stage' : 'Schedule Workshop Order'}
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
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Order *</label>
                <select
                  required
                  disabled={Boolean(form.productionId)}
                  value={form.orderId}
                  onChange={(e) => setForm((f) => ({ ...f, orderId: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                >
                  {data.orders.map((o) => (
                    <option key={o.orderId} value={o.orderId}>
                      {o.orderNumber} — {o.customerName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Stage</label>
                  <select
                    value={form.stage}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, stage: e.target.value as ProductionStage }))
                    }
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    {PRODUCTION_STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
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
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={form.startDate}
                    onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Target Completion
                  </label>
                  <input
                    type="date"
                    value={form.expectedCompletionDate}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, expectedCompletionDate: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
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
                  className="px-5 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-lg cursor-pointer"
                >
                  Save Schedule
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
