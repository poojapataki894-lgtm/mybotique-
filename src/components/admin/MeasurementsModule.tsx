import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Ruler, Search, Trash2, X } from 'lucide-react';
import { deleteMeasurement, saveMeasurement } from '../../lib/firestoreService';
import type { Customer, Measurement } from '../../types/boutique';
import { ConfirmDialog } from '../ConfirmDialog';

interface MeasurementsModuleProps {
  measurements: Measurement[];
  customers: Customer[];
  adminEmail: string;
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

const MEASUREMENT_FIELDS: { key: keyof Measurement; label: string }[] = [
  { key: 'shoulder', label: 'Shoulder' },
  { key: 'bust', label: 'Bust' },
  { key: 'waist', label: 'Waist' },
  { key: 'hip', label: 'Hip' },
  { key: 'sleeveLength', label: 'Sleeve Length' },
  { key: 'armhole', label: 'Armhole' },
  { key: 'neck', label: 'Neck' },
  { key: 'shirtLength', label: 'Shirt Length' },
  { key: 'trouserLength', label: 'Trouser Length' },
  { key: 'inseam', label: 'Inseam' },
  { key: 'thigh', label: 'Thigh' },
  { key: 'knee', label: 'Knee' },
  { key: 'ankle', label: 'Ankle' },
];

export const MeasurementsModule: React.FC<MeasurementsModuleProps> = ({
  measurements,
  customers,
  adminEmail,
  onRefresh,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Measurement | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    measurementId: '',
    customerId: '',
    label: 'Standard Boutique Fit',
    shoulder: 0,
    bust: 0,
    waist: 0,
    hip: 0,
    sleeveLength: 0,
    armhole: 0,
    neck: 0,
    shirtLength: 0,
    trouserLength: 0,
    inseam: 0,
    thigh: 0,
    knee: 0,
    ankle: 0,
    notes: '',
  });

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return measurements.filter((m) => {
      if (selectedCustomerId !== 'all' && m.customerId !== selectedCustomerId) return false;
      if (!term) return true;
      return (
        m.customerName.toLowerCase().includes(term) || m.label.toLowerCase().includes(term)
      );
    });
  }, [measurements, search, selectedCustomerId]);

  const openCreate = () => {
    setForm({
      measurementId: '',
      customerId: customers[0]?.customerId || '',
      label: 'Standard Boutique Fit',
      shoulder: 0,
      bust: 0,
      waist: 0,
      hip: 0,
      sleeveLength: 0,
      armhole: 0,
      neck: 0,
      shirtLength: 0,
      trouserLength: 0,
      inseam: 0,
      thigh: 0,
      knee: 0,
      ankle: 0,
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (m: Measurement) => {
    setForm({
      measurementId: m.measurementId,
      customerId: m.customerId,
      label: m.label,
      shoulder: m.shoulder || 0,
      bust: m.bust || 0,
      waist: m.waist || 0,
      hip: m.hip || 0,
      sleeveLength: m.sleeveLength || 0,
      armhole: m.armhole || 0,
      neck: m.neck || 0,
      shirtLength: m.shirtLength || 0,
      trouserLength: m.trouserLength || 0,
      inseam: m.inseam || 0,
      thigh: m.thigh || 0,
      knee: m.knee || 0,
      ankle: m.ankle || 0,
      notes: m.notes || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const customer = customers.find((c) => c.customerId === form.customerId);
    if (!customer) {
      onNotify('error', 'Select a customer to associate this measurement record.');
      return;
    }
    setSaving(true);
    try {
      await saveMeasurement({
        measurementId: form.measurementId || undefined,
        customerId: customer.customerId,
        customerUid: customer.customerUid || '',
        customerEmail: customer.email || '',
        customerName: customer.name,
        label: form.label || 'Standard Fit',
        shoulder: Number(form.shoulder) || 0,
        bust: Number(form.bust) || 0,
        waist: Number(form.waist) || 0,
        hip: Number(form.hip) || 0,
        sleeveLength: Number(form.sleeveLength) || 0,
        armhole: Number(form.armhole) || 0,
        neck: Number(form.neck) || 0,
        shirtLength: Number(form.shirtLength) || 0,
        trouserLength: Number(form.trouserLength) || 0,
        inseam: Number(form.inseam) || 0,
        thigh: Number(form.thigh) || 0,
        knee: Number(form.knee) || 0,
        ankle: Number(form.ankle) || 0,
        notes: form.notes,
        recordedBy: adminEmail,
      });
      await onRefresh();
      setModalOpen(false);
      onNotify('success', 'Measurement record saved in centimetres.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save measurements.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteMeasurement(deleteTarget.measurementId);
      await onRefresh();
      setDeleteTarget(null);
      onNotify('success', 'Measurement record removed.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete measurement.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-semibold text-[#232023]">
            Customer Measurements (cm)
          </h1>
          <p className="text-sm text-[#6E6566]">
            Store multiple verified garment measurement profiles per customer in centimetres.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          disabled={customers.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#232023] text-[#FAF7F2] rounded-lg hover:bg-[#3A353A] disabled:opacity-40 transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Measurement</span>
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
            placeholder="Search by customer or garment profile label..."
            className="w-full pl-10 pr-3 py-2 text-xs bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
          />
        </div>
        <select
          value={selectedCustomerId}
          onChange={(e) => setSelectedCustomerId(e.target.value)}
          className="sm:w-64 px-3 py-2 text-xs bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
        >
          <option value="all">All Customers</option>
          {customers.map((c) => (
            <option key={c.customerId} value={c.customerId}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Cards Grid */}
      {filtered.length === 0 ? (
        <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-12 text-center space-y-2">
          <Ruler className="w-8 h-8 text-[#9E6367] mx-auto" />
          <p className="text-base font-medium text-[#232023]">No measurement sheets recorded</p>
          <p className="text-xs text-[#6E6566]">
            Add a centimetre measurement profile for any customer to view history here.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {filtered.map((m) => (
            <div
              key={m.measurementId}
              className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[#EFE7DC] pb-3">
                <div>
                  <h2 className="text-xl font-display font-semibold text-[#232023]">{m.customerName}</h2>
                  <p className="text-xs text-[#6E6566]">
                    {m.label} · Unit: cm
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(m)}
                    className="p-1.5 rounded-md text-[#6E6566] hover:bg-[#EFE7DC] cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(m)}
                    className="p-1.5 rounded-md text-[#9E3B42] hover:bg-[#FDF6F7] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 text-xs">
                {MEASUREMENT_FIELDS.map(({ key, label }) => {
                  const val = Number(m[key] ?? 0);
                  return (
                    <div key={String(key)} className="bg-[#FAF7F2] rounded-lg p-2.5">
                      <span className="text-[11px] text-[#6E6566] block truncate">{label}</span>
                      <span className="font-mono tabular-nums font-medium text-[#232023]">
                        {val > 0 ? `${val} cm` : '—'}
                      </span>
                    </div>
                  );
                })}
              </div>

              {m.notes && (
                <p className="text-xs text-[#6E6566] border-t border-[#EFE7DC] pt-3">
                  Notes: {m.notes}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#232023]/40 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#FFFDFB] border border-[#E5D9C8] rounded-2xl p-6 sm:p-7 space-y-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E5D9C8] pb-3">
              <h2 className="text-2xl font-display font-semibold text-[#232023]">
                {form.measurementId ? 'Edit Measurement Sheet' : 'Record Measurements (cm)'}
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
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1">Profile Label *</label>
                  <input
                    type="text"
                    required
                    value={form.label}
                    onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
                    placeholder="e.g. Bridal Blouse Fit"
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {MEASUREMENT_FIELDS.map(({ key, label }) => (
                  <div key={String(key)}>
                    <label className="block text-xs font-medium text-[#232023] mb-1">
                      {label} (cm)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={300}
                      step="0.5"
                      value={form[key as keyof typeof form]}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, [key]: Number(e.target.value) }))
                      }
                      className="w-full px-3 py-2 text-sm font-mono bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#232023] mb-1">
                  Tailor Fitting Notes
                </label>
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
                  className="px-4 py-2 text-sm font-medium bg-[#EFE7DC] text-[#232023] rounded-lg hover:bg-[#E5D9C8] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-medium bg-[#232023] text-[#FAF7F2] rounded-lg hover:bg-[#3A353A] disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Measurements'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Measurement Sheet"
        message={`Delete "${deleteTarget?.label || ''}" for ${deleteTarget?.customerName || ''}?`}
        loading={saving}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
