import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  Check,
  Edit3,
  IndianRupee,
  Layers,
  List,
  Plus,
  Ruler,
  Save,
  Scissors,
  Search,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useErpData } from '../../contexts/ErpDataContext';
import { formatCurrency } from '../../lib/pdfInvoice';
import {
  GARMENT_CATEGORIES,
  ORDER_STATUSES,
  type GarmentCategory,
  type Measurement,
  type OrderStatus,
} from '../../types/boutique';
import { ConfirmDialog } from '../ConfirmDialog';
import { GarmentBlueprintPreview } from '../GarmentVisuals';

type StudioTab =
  | 'camera'
  | 'measurement'
  | 'fabrics'
  | 'front'
  | 'side'
  | 'stitching'
  | 'finishing';

const STUDIO_TABS: { id: StudioTab; label: string }[] = [
  { id: 'camera', label: 'Camera' },
  { id: 'measurement', label: 'Measurement' },
  { id: 'fabrics', label: 'Fabrics' },
  { id: 'front', label: 'Front Style' },
  { id: 'side', label: 'Side Lines' },
  { id: 'stitching', label: 'Stitching' },
  { id: 'finishing', label: 'Finishing' },
];

const NECK_OPTIONS = [
  'Boat Neck',
  'Sweetheart',
  'Mandarin Collar',
  'Deep V-Neck',
  'Round Keyhole',
  'Square Heritage',
];

const FRONT_OPTIONS = [
  'Princess Cut Seam',
  'Box Pleated Placket',
  'Asymmetric Drape',
  'A-Line Flared Panel',
  'Embroidered Yoke',
  'Structured Darted Bodice',
];

const SLEEVE_OPTIONS = [
  'Elbow Length Fitted',
  '3/4 Bell Sleeve',
  'Full Bishop Sleeve',
  'Cap Sleeve',
  'Sleeveless Piping',
  'Puff Sleeve',
];

const SIDE_OPTIONS = [
  'Concealed Side Zip',
  'Side Slits with Contrast Piping',
  'Flared Side Godet',
  'French Dart Shaping',
  'Tie-Up Side Dori',
];

const STITCHING_OPTIONS = [
  'French Seams + Mulmul Cotton Lining',
  'Hand-Rolled Hem + Padded Cups',
  'Overlock Finish + 2.5 cm Allowance',
  'Double-Needle Topstitch + Silk Lining',
];

interface DesignMeasurementStudioProps {
  initialCustomerId?: string;
  initialOrderId?: string;
  onCancel?: () => void;
}

const todayIso = () => new Date().toISOString().slice(0, 10);
const nextWeekIso = () => {
  const d = new Date();
  d.setDate(d.getDate() + 10);
  return d.toISOString().slice(0, 10);
};

export const DesignMeasurementStudio: React.FC<DesignMeasurementStudioProps> = ({
  initialCustomerId,
  initialOrderId,
  onCancel,
}) => {
  const { user } = useAuth();
  const { data, saveMeasurement, deleteMeasurement, saveOrder, notify } = useErpData();

  const [activeTab, setActiveTab] = useState<StudioTab>('measurement');
  const [modelsDrawerOpen, setModelsDrawerOpen] = useState(false);
  const [priceModalOpen, setPriceModalOpen] = useState(false);
  const [modelSearch, setModelSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Measurement | null>(null);
  const [referenceImageUrl, setReferenceImageUrl] = useState('');
  const [referenceImageFailed, setReferenceImageFailed] = useState(false);

  const [customerId, setCustomerId] = useState(
    initialCustomerId || data.customers[0]?.customerId || ''
  );
  const [linkedOrderId, setLinkedOrderId] = useState(initialOrderId || '');
  const [measurementId, setMeasurementId] = useState('');
  const [modelLabel, setModelLabel] = useState('Bespoke Silhouette Fit');

  const [meas, setMeas] = useState({
    chest: 92,
    waist: 74,
    hip: 98,
    shoulder: 39,
    sleeveLength: 56,
    garmentLength: 108,
    neck: 36,
    wrist: 16,
    ankle: 24,
    bust: 92,
    armhole: 42,
    shirtLength: 62,
    trouserLength: 98,
    inseam: 74,
    thigh: 56,
    knee: 38,
    additionalMeasurements: '',
    notes: '',
  });

  const [selectedFabricId, setSelectedFabricId] = useState(data.fabrics[0]?.fabricId || '');
  const [fabricSpec, setFabricSpec] = useState({
    fabricName: data.fabrics[0]?.name || 'Kanjivaram Pure Silk',
    material: data.fabrics[0]?.materialType || 'Pure Mulberry Silk',
    color: data.fabrics[0]?.color || 'Crimson & Gold',
    quantity: 3.5,
    pricePerMetre: data.fabrics[0]?.purchasePrice || 1450,
  });

  const [styleSpec, setStyleSpec] = useState({
    garmentCategory: 'Kurtis' as GarmentCategory,
    neckDesign: 'Boat Neck',
    frontDesign: 'Princess Cut Seam',
    lengthSpec: 'Calf Length (108 cm)',
    sleeveDesign: 'Elbow Length Fitted',
    sideDesign: 'Concealed Side Zip',
    stitchingPreferences: 'French Seams + Mulmul Cotton Lining',
    specialInstructions: '',
    finishingNotes: 'Steam press, thread check, boutique garment bag packing.',
    assignedTailor: 'Imran Shaikh',
  });

  const [orderBilling, setOrderBilling] = useState({
    saveLinkedOrder: true,
    totalAmount: 8500,
    amountPaid: 3000,
    trialDate: nextWeekIso(),
    deliveryDate: nextWeekIso(),
    status: 'Order Received' as OrderStatus,
  });

  useEffect(() => {
    if (initialCustomerId) {
      setCustomerId(initialCustomerId);
    } else if (!customerId && data.customers[0]) {
      setCustomerId(data.customers[0].customerId);
    }
  }, [initialCustomerId, data.customers, customerId]);

  useEffect(() => {
    if (!initialOrderId) return;
    const ord = data.orders.find((o) => o.orderId === initialOrderId);
    if (!ord) return;
    setLinkedOrderId(ord.orderId);
    setCustomerId(ord.customerId);
    setStyleSpec((prev) => ({
      ...prev,
      garmentCategory: ord.garmentCategory,
      neckDesign: ord.designSpecs?.neckDesign || prev.neckDesign,
      sleeveDesign: ord.designSpecs?.sleeveDesign || prev.sleeveDesign,
      frontDesign: ord.designSpecs?.frontDesign || prev.frontDesign,
      sideDesign: ord.designSpecs?.sideDesign || prev.sideDesign,
      lengthSpec: ord.designSpecs?.lengthSpec || prev.lengthSpec,
      stitchingPreferences: ord.designSpecs?.stitchingPreferences || prev.stitchingPreferences,
      finishingNotes: ord.designSpecs?.finishingNotes || prev.finishingNotes,
      specialInstructions: ord.designSpecs?.specialInstructions || ord.notes || '',
      assignedTailor: ord.assignedTailor || prev.assignedTailor,
    }));
    if (ord.fabricId) {
      setSelectedFabricId(ord.fabricId);
    }
    setOrderBilling({
      saveLinkedOrder: true,
      totalAmount: ord.totalAmount,
      amountPaid: ord.amountPaid,
      trialDate: ord.trialDate || nextWeekIso(),
      deliveryDate: ord.deliveryDate || nextWeekIso(),
      status: ord.status,
    });
  }, [initialOrderId, data.orders]);

  const selectedCustomer = useMemo(
    () => data.customers.find((c) => c.customerId === customerId) || null,
    [data.customers, customerId]
  );

  const customerOrders = useMemo(
    () => data.orders.filter((o) => o.customerId === customerId),
    [data.orders, customerId]
  );

  const filteredModels = useMemo(() => {
    const term = modelSearch.trim().toLowerCase();
    return data.measurements.filter((m) => {
      if (!term) return true;
      return (
        m.customerName.toLowerCase().includes(term) ||
        m.label.toLowerCase().includes(term)
      );
    });
  }, [data.measurements, modelSearch]);

  const loadMeasurementModel = (m: Measurement) => {
    setMeasurementId(m.measurementId);
    setCustomerId(m.customerId);
    setModelLabel(m.label);
    setMeas({
      chest: m.chest ?? m.bust ?? 0,
      waist: m.waist || 0,
      hip: m.hip || 0,
      shoulder: m.shoulder || 0,
      sleeveLength: m.sleeveLength || 0,
      garmentLength: m.garmentLength ?? m.shirtLength ?? 0,
      neck: m.neck || 0,
      wrist: m.wrist || 0,
      ankle: m.ankle || 0,
      bust: m.bust || 0,
      armhole: m.armhole || 0,
      shirtLength: m.shirtLength || 0,
      trouserLength: m.trouserLength || 0,
      inseam: m.inseam || 0,
      thigh: m.thigh || 0,
      knee: m.knee || 0,
      additionalMeasurements: m.additionalMeasurements || '',
      notes: m.notes || '',
    });
    setStyleSpec((prev) => ({
      ...prev,
      neckDesign: m.neckDesign || prev.neckDesign,
      sleeveDesign: m.sleeveDesign || prev.sleeveDesign,
      frontDesign: m.frontDesign || prev.frontDesign,
      sideDesign: m.sideDesign || prev.sideDesign,
      stitchingPreferences: m.stitchingPreferences || prev.stitchingPreferences,
      finishingNotes: m.finishingNotes || prev.finishingNotes,
    }));
    setModelsDrawerOpen(false);
    notify('success', `Loaded model "${m.label}" for ${m.customerName}.`);
  };

  const handleFabricSelect = (fabId: string) => {
    setSelectedFabricId(fabId);
    const fab = data.fabrics.find((f) => f.fabricId === fabId);
    if (fab) {
      setFabricSpec((prev) => ({
        ...prev,
        fabricName: fab.name,
        material: fab.materialType || fab.category,
        color: fab.color,
        pricePerMetre: fab.purchasePrice,
      }));
    }
  };

  const handleSaveModel = async () => {
    if (!selectedCustomer) {
      notify('error', 'Please select a customer before saving.');
      setActiveTab('camera');
      return;
    }
    setSaving(true);
    try {
      const savedId = await saveMeasurement({
        measurementId: measurementId || undefined,
        customerId: selectedCustomer.customerId,
        customerUid: selectedCustomer.customerUid || '',
        customerEmail: selectedCustomer.email || '',
        customerName: selectedCustomer.name,
        label: modelLabel.trim() || 'Bespoke Silhouette Fit',
        chest: Number(meas.chest) || 0,
        shoulder: Number(meas.shoulder) || 0,
        bust: Number(meas.bust || meas.chest) || 0,
        waist: Number(meas.waist) || 0,
        hip: Number(meas.hip) || 0,
        sleeveLength: Number(meas.sleeveLength) || 0,
        armhole: Number(meas.armhole) || 0,
        neck: Number(meas.neck) || 0,
        wrist: Number(meas.wrist) || 0,
        shirtLength: Number(meas.shirtLength || meas.garmentLength) || 0,
        garmentLength: Number(meas.garmentLength) || 0,
        trouserLength: Number(meas.trouserLength) || 0,
        inseam: Number(meas.inseam) || 0,
        thigh: Number(meas.thigh) || 0,
        knee: Number(meas.knee) || 0,
        ankle: Number(meas.ankle) || 0,
        additionalMeasurements: meas.additionalMeasurements,
        neckDesign: styleSpec.neckDesign,
        sleeveDesign: styleSpec.sleeveDesign,
        frontDesign: styleSpec.frontDesign,
        sideDesign: styleSpec.sideDesign,
        stitchingPreferences: styleSpec.stitchingPreferences,
        finishingNotes: styleSpec.finishingNotes,
        notes: meas.notes,
        recordedBy: user?.email || 'Admin',
      });
      setMeasurementId(savedId);
      notify('success', `Saved measurement model "${modelLabel}" for ${selectedCustomer.name}.`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save measurement model.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveStudioAndOrder = async () => {
    if (!selectedCustomer) {
      notify('error', 'Select a customer first.');
      setActiveTab('camera');
      return;
    }
    setSaving(true);
    try {
      await handleSaveModel();
      if (orderBilling.saveLinkedOrder) {
        const existingOrder = data.orders.find((o) => o.orderId === linkedOrderId);
        const savedOrderId = await saveOrder(
          {
            orderId: existingOrder?.orderId,
            orderNumber: existingOrder?.orderNumber,
            orderType: 'Custom Stitching',
            customerId: selectedCustomer.customerId,
            customerUid: selectedCustomer.customerUid || '',
            customerEmail: selectedCustomer.email || '',
            customerName: selectedCustomer.name,
            customerContact: selectedCustomer.phone,
            garmentCategory: styleSpec.garmentCategory,
            description: `${modelLabel} · ${styleSpec.neckDesign}, ${styleSpec.frontDesign}, ${styleSpec.sleeveDesign}`,
            fabricId: selectedFabricId || '',
            fabricName: fabricSpec.fabricName,
            quantity: existingOrder?.quantity || 1,
            orderDate: existingOrder?.orderDate || todayIso(),
            trialDate: orderBilling.trialDate,
            deliveryDate: orderBilling.deliveryDate,
            totalAmount: Number(orderBilling.totalAmount) || 0,
            amountPaid: Number(orderBilling.amountPaid) || 0,
            status: orderBilling.status,
            assignedTailor: styleSpec.assignedTailor,
            location: data.settings.activeLocation,
            notes: styleSpec.specialInstructions || meas.notes,
            designSpecs: {
              neckDesign: styleSpec.neckDesign,
              sleeveDesign: styleSpec.sleeveDesign,
              frontDesign: styleSpec.frontDesign,
              sideDesign: styleSpec.sideDesign,
              lengthSpec: styleSpec.lengthSpec,
              stitchingPreferences: styleSpec.stitchingPreferences,
              finishingNotes: styleSpec.finishingNotes,
              specialInstructions: styleSpec.specialInstructions,
              fabricMaterial: fabricSpec.material,
              fabricColor: fabricSpec.color,
              fabricQuantityMeters: Number(fabricSpec.quantity) || 0,
              fabricPricePerMetre: Number(fabricSpec.pricePerMetre) || 0,
            },
          },
          existingOrder
            ? undefined
            : {
                createInitialInvoice: true,
                createInitialProduction: true,
                recordedBy: user?.email || 'Admin',
              }
        );
        setLinkedOrderId(savedOrderId);
        notify('success', `Design & order specs saved for ${selectedCustomer.name}.`);
      }
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save studio order.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteModel = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteMeasurement(deleteTarget.measurementId);
      if (measurementId === deleteTarget.measurementId) {
        setMeasurementId('');
      }
      setDeleteTarget(null);
      notify('success', 'Measurement model deleted.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to delete model.');
    } finally {
      setSaving(false);
    }
  };

  const activeIndex = STUDIO_TABS.findIndex((t) => t.id === activeTab);
  const fabricTotalCost = (Number(fabricSpec.quantity) || 0) * (Number(fabricSpec.pricePerMetre) || 0);

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs flex flex-col">
      {/* Studio Top Bar: Horizontal 7 Tabs + Top Action Buttons */}
      <div className="border-b border-slate-200 px-4 py-2.5 bg-white flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        {/* Horizontal Top Navigation Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 xl:pb-0">
          {STUDIO_TABS.map((tab, idx) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#4C1D95] text-white'
                    : 'text-slate-600 hover:bg-purple-50 hover:text-purple-900'
                }`}
              >
                <span className={`font-mono text-[10px] ${active ? 'text-purple-200' : 'text-slate-400'}`}>
                  {idx + 1}.
                </span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Top Action Buttons: Add Price, List All Models, Save as Model */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setPriceModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-purple-300 text-purple-900 rounded-md hover:bg-purple-50 cursor-pointer whitespace-nowrap"
          >
            <IndianRupee className="w-3.5 h-3.5" />
            <span>Add Price ({formatCurrency(orderBilling.totalAmount)})</span>
          </button>
          <button
            type="button"
            onClick={() => setModelsDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 text-slate-800 rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <List className="w-3.5 h-3.5" />
            <span>List All Models ({data.measurements.length})</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSaveModel()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#4C1D95] text-white rounded-md hover:bg-purple-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{measurementId ? 'Update Model' : 'Save as Model'}</span>
          </button>
        </div>
      </div>

      {/* Main Studio Body: Left Customer Garment Preview + Right Multi-Column Form */}
      <div className="grid lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 bg-[#FAFAFC]">
        {/* Left Column: Customer Garment Preview & Customer Name */}
        <div className="lg:col-span-4 p-4 space-y-4 bg-white">
          <div className="border-b border-slate-200 pb-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-purple-800">
                Customer &amp; Garment Preview
              </span>
              <button
                type="button"
                onClick={() => {
                  setMeasurementId('');
                  setModelLabel('New Tailoring Profile');
                }}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-700 hover:underline cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>New Model</span>
              </button>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Customer Name
              </label>
              <select
                value={customerId}
                onChange={(e) => {
                  setCustomerId(e.target.value);
                  setLinkedOrderId('');
                }}
                className="w-full px-2.5 py-1.5 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded focus:outline-none focus:border-purple-700"
              >
                {data.customers.map((c) => (
                  <option key={c.customerId} value={c.customerId}>
                    {c.name} ({c.phone})
                  </option>
                ))}
              </select>
            </div>
            {selectedCustomer && (
              <div className="text-[11px] text-slate-500 flex items-center justify-between">
                <span>{selectedCustomer.email || 'No email'}</span>
                <span className="font-mono">{customerOrders.length} orders</span>
              </div>
            )}
          </div>

          <GarmentBlueprintPreview
            category={styleSpec.garmentCategory}
            fabricColor={fabricSpec.color}
            neckDesign={styleSpec.neckDesign}
            sleeveDesign={styleSpec.sleeveDesign}
            frontDesign={styleSpec.frontDesign}
            chest={meas.chest}
            waist={meas.waist}
            hip={meas.hip}
            shoulder={meas.shoulder}
            garmentLength={meas.garmentLength}
          />

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Active Model</span>
              <span className="font-semibold text-slate-900 truncate max-w-[170px]">
                {modelLabel}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Fabric</span>
              <span className="text-slate-800 truncate max-w-[170px]">{fabricSpec.fabricName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Style</span>
              <span className="text-slate-800 truncate max-w-[170px]">{styleSpec.neckDesign}</span>
            </div>
            <div className="flex justify-between pt-1.5 border-t border-slate-200">
              <span className="text-slate-600 font-medium">Order Quote</span>
              <span className="font-mono font-bold text-purple-900">
                {formatCurrency(orderBilling.totalAmount)}
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Active Tab Multi-Column Rectangular Form */}
        <div className="lg:col-span-8 p-5 space-y-5 bg-[#FAFAFC]">
          {/* TAB 1: CAMERA */}
          {activeTab === 'camera' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    1. Client Profile &amp; Garment Reference
                  </h2>
                  <p className="text-xs text-slate-500">
                    Confirm customer profile, model label, garment category, and optional reference photo URL.
                  </p>
                </div>
                <Camera className="w-4 h-4 text-purple-700" />
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Measurement Model Name *
                  </label>
                  <input
                    type="text"
                    value={modelLabel}
                    onChange={(e) => setModelLabel(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:outline-none focus:border-purple-700"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Garment Category
                  </label>
                  <select
                    value={styleSpec.garmentCategory}
                    onChange={(e) =>
                      setStyleSpec((s) => ({
                        ...s,
                        garmentCategory: e.target.value as GarmentCategory,
                      }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:outline-none focus:border-purple-700"
                  >
                    {GARMENT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Link to Existing Order
                  </label>
                  <select
                    value={linkedOrderId}
                    onChange={(e) => setLinkedOrderId(e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:outline-none focus:border-purple-700"
                  >
                    <option value="">Create New / Model Only</option>
                    {customerOrders.map((o) => (
                      <option key={o.orderId} value={o.orderId}>
                        {o.orderNumber} — {o.garmentCategory}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                <label className="block text-[11px] font-medium text-slate-600">
                  Reference Design Image URL (Optional External URL)
                </label>
                <input
                  type="url"
                  value={referenceImageUrl}
                  onChange={(e) => {
                    setReferenceImageUrl(e.target.value);
                    setReferenceImageFailed(false);
                  }}
                  placeholder="https://example.com/garment-reference.jpg"
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:outline-none focus:border-purple-700"
                />
                {referenceImageUrl && !referenceImageFailed ? (
                  <div className="h-44 rounded border border-slate-200 overflow-hidden bg-slate-50 flex items-center justify-center">
                    <img
                      src={referenceImageUrl}
                      alt="Garment design reference"
                      referrerPolicy="no-referrer"
                      onError={() => setReferenceImageFailed(true)}
                      className="h-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="h-32 rounded border border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center text-xs text-slate-500">
                    <Camera className="w-5 h-5 text-slate-400 mb-1" />
                    <span>Live SVG tailoring blueprint preview active on left panel</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: MEASUREMENT (Multi-column white rectangular inputs) */}
          {activeTab === 'measurement' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    2. Garment &amp; Body Measurements (cm)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Enter verified tailoring measurements in centimetres across all body points.
                  </p>
                </div>
                <Ruler className="w-4 h-4 text-purple-700" />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {(
                  [
                    ['chest', 'Chest circumference'],
                    ['waist', 'Waist circumference'],
                    ['hip', 'Hip circumference'],
                    ['shoulder', 'Shoulder width'],
                    ['sleeveLength', 'Sleeve length'],
                    ['garmentLength', 'Garment length'],
                    ['neck', 'Neck circumference'],
                    ['wrist', 'Wrist circumference'],
                    ['ankle', 'Ankle circumference'],
                    ['armhole', 'Armhole'],
                    ['trouserLength', 'Trouser length'],
                    ['inseam', 'Inseam'],
                    ['thigh', 'Thigh'],
                    ['knee', 'Knee'],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      {label} (cm)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={300}
                      step="0.5"
                      value={meas[key]}
                      onChange={(e) =>
                        setMeas((m) => ({ ...m, [key]: Number(e.target.value) }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded focus:outline-none focus:border-purple-700"
                    />
                  </div>
                ))}
              </div>

              <div className="grid sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Additional Measurements
                  </label>
                  <input
                    type="text"
                    value={meas.additionalMeasurements}
                    onChange={(e) =>
                      setMeas((m) => ({ ...m, additionalMeasurements: e.target.value }))
                    }
                    placeholder="e.g. Apex 19 cm, front neck drop 18 cm"
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:outline-none focus:border-purple-700"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Measurement Notes
                  </label>
                  <input
                    type="text"
                    value={meas.notes}
                    onChange={(e) => setMeas((m) => ({ ...m, notes: e.target.value }))}
                    placeholder="Ease allowance, posture notes..."
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:outline-none focus:border-purple-700"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: FABRICS */}
          {activeTab === 'fabrics' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    3. Fabric Selection &amp; Yardage
                  </h2>
                  <p className="text-xs text-slate-500">
                    Pick from studio inventory or specify client-supplied fabric metrics.
                  </p>
                </div>
                <Layers className="w-4 h-4 text-purple-700" />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Load from Fabric Inventory
                </label>
                <select
                  value={selectedFabricId}
                  onChange={(e) => handleFabricSelect(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded focus:outline-none focus:border-purple-700"
                >
                  <option value="">Custom / Client Supplied Fabric</option>
                  {data.fabrics.map((f) => (
                    <option key={f.fabricId} value={f.fabricId}>
                      {f.name} · {f.color} ({f.availableQuantity} {f.unit} @{' '}
                      {formatCurrency(f.purchasePrice)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Fabric Name *
                  </label>
                  <input
                    type="text"
                    value={fabricSpec.fabricName}
                    onChange={(e) =>
                      setFabricSpec((f) => ({ ...f, fabricName: e.target.value }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Material
                  </label>
                  <input
                    type="text"
                    value={fabricSpec.material}
                    onChange={(e) =>
                      setFabricSpec((f) => ({ ...f, material: e.target.value }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Colour
                  </label>
                  <input
                    type="text"
                    value={fabricSpec.color}
                    onChange={(e) => setFabricSpec((f) => ({ ...f, color: e.target.value }))}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Quantity (metres)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.25"
                    value={fabricSpec.quantity}
                    onChange={(e) =>
                      setFabricSpec((f) => ({ ...f, quantity: Number(e.target.value) }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Price per Metre (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={fabricSpec.pricePerMetre}
                    onChange={(e) =>
                      setFabricSpec((f) => ({ ...f, pricePerMetre: Number(e.target.value) }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded"
                  />
                </div>
                <div className="bg-white border border-slate-200 rounded px-3 py-1.5 flex flex-col justify-center">
                  <span className="text-[10px] text-slate-500">Estimated Fabric Cost</span>
                  <span className="font-mono text-xs font-bold text-purple-900">
                    {formatCurrency(fabricTotalCost)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: FRONT STYLE */}
          {activeTab === 'front' && (
            <div className="space-y-4">
              <div className="border-b border-slate-200 pb-2.5">
                <h2 className="text-base font-bold text-slate-900">
                  4. Front Style &amp; Neckline Design
                </h2>
                <p className="text-xs text-slate-500">
                  Configure neckline cut, front panel construction, and length specification.
                </p>
              </div>

              <div className="space-y-2">
                <label className="block text-[11px] font-medium text-slate-600">
                  Neck Design
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {NECK_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setStyleSpec((s) => ({ ...s, neckDesign: opt }))}
                      className={`px-3 py-1.5 text-xs font-medium rounded border text-left cursor-pointer ${
                        styleSpec.neckDesign === opt
                          ? 'bg-[#4C1D95] border-[#4C1D95] text-white'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-purple-50'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={styleSpec.neckDesign}
                  onChange={(e) =>
                    setStyleSpec((s) => ({ ...s, neckDesign: e.target.value }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-[11px] font-medium text-slate-600">
                  Front Panel Design
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {FRONT_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setStyleSpec((s) => ({ ...s, frontDesign: opt }))}
                      className={`px-3 py-1.5 text-xs font-medium rounded border text-left cursor-pointer ${
                        styleSpec.frontDesign === opt
                          ? 'bg-[#4C1D95] border-[#4C1D95] text-white'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-purple-50'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={styleSpec.frontDesign}
                  onChange={(e) =>
                    setStyleSpec((s) => ({ ...s, frontDesign: e.target.value }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Garment Length Spec
                </label>
                <input
                  type="text"
                  value={styleSpec.lengthSpec}
                  onChange={(e) =>
                    setStyleSpec((s) => ({ ...s, lengthSpec: e.target.value }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                />
              </div>
            </div>
          )}

          {/* TAB 5: SIDE LINES */}
          {activeTab === 'side' && (
            <div className="space-y-4">
              <div className="border-b border-slate-200 pb-2.5">
                <h2 className="text-base font-bold text-slate-900">
                  5. Side Lines &amp; Sleeve Cut
                </h2>
                <p className="text-xs text-slate-500">
                  Define sleeve silhouette, side closures/slits, and tailor remarks.
                </p>
              </div>

              <div className="space-y-2">
                <label className="block text-[11px] font-medium text-slate-600">
                  Sleeve Design
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {SLEEVE_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setStyleSpec((s) => ({ ...s, sleeveDesign: opt }))}
                      className={`px-3 py-1.5 text-xs font-medium rounded border text-left cursor-pointer ${
                        styleSpec.sleeveDesign === opt
                          ? 'bg-[#4C1D95] border-[#4C1D95] text-white'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-purple-50'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={styleSpec.sleeveDesign}
                  onChange={(e) =>
                    setStyleSpec((s) => ({ ...s, sleeveDesign: e.target.value }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-[11px] font-medium text-slate-600">
                  Side Seam / Side Lines
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {SIDE_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setStyleSpec((s) => ({ ...s, sideDesign: opt }))}
                      className={`px-3 py-1.5 text-xs font-medium rounded border text-left cursor-pointer ${
                        styleSpec.sideDesign === opt
                          ? 'bg-[#4C1D95] border-[#4C1D95] text-white'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-purple-50'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={styleSpec.sideDesign}
                  onChange={(e) =>
                    setStyleSpec((s) => ({ ...s, sideDesign: e.target.value }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Special Side &amp; Fit Instructions
                </label>
                <textarea
                  rows={2}
                  value={styleSpec.specialInstructions}
                  onChange={(e) =>
                    setStyleSpec((s) => ({ ...s, specialInstructions: e.target.value }))
                  }
                  placeholder="Latkans, concealed pocket, seam allowance..."
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                />
              </div>
            </div>
          )}

          {/* TAB 6: STITCHING */}
          {activeTab === 'stitching' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    6. Stitching Preferences &amp; Master Tailor
                  </h2>
                  <p className="text-xs text-slate-500">
                    Assign seam finishing standards, lining, master tailor, and trial date.
                  </p>
                </div>
                <Scissors className="w-4 h-4 text-purple-700" />
              </div>

              <div className="grid sm:grid-cols-2 gap-2">
                {STITCHING_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() =>
                      setStyleSpec((s) => ({ ...s, stitchingPreferences: opt }))
                    }
                    className={`px-3 py-2 text-xs font-medium rounded border text-left cursor-pointer ${
                      styleSpec.stitchingPreferences === opt
                        ? 'bg-[#4C1D95] border-[#4C1D95] text-white'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-purple-50'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div className="sm:col-span-1">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Assigned Master Tailor
                  </label>
                  <input
                    type="text"
                    value={styleSpec.assignedTailor}
                    onChange={(e) =>
                      setStyleSpec((s) => ({ ...s, assignedTailor: e.target.value }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Trial Date
                  </label>
                  <input
                    type="date"
                    value={orderBilling.trialDate}
                    onChange={(e) =>
                      setOrderBilling((b) => ({ ...b, trialDate: e.target.value }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Delivery Date
                  </label>
                  <input
                    type="date"
                    value={orderBilling.deliveryDate}
                    onChange={(e) =>
                      setOrderBilling((b) => ({ ...b, deliveryDate: e.target.value }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Custom Stitching Notes
                </label>
                <textarea
                  rows={2}
                  value={styleSpec.stitchingPreferences}
                  onChange={(e) =>
                    setStyleSpec((s) => ({ ...s, stitchingPreferences: e.target.value }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                />
              </div>
            </div>
          )}

          {/* TAB 7: FINISHING */}
          {activeTab === 'finishing' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    7. Finishing &amp; Order Confirmation
                  </h2>
                  <p className="text-xs text-slate-500">
                    Final quality instructions, pricing, and saving directly to client &amp; order records.
                  </p>
                </div>
                <Sparkles className="w-4 h-4 text-purple-700" />
              </div>

              <div className="grid sm:grid-cols-2 gap-3 bg-white border border-slate-200 rounded-lg p-3.5 text-xs">
                <div>
                  <span className="text-slate-500 block">Client &amp; Model</span>
                  <span className="font-semibold text-slate-900">
                    {selectedCustomer?.name || '—'} · {modelLabel}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Fabric Spec</span>
                  <span className="font-semibold text-slate-900">
                    {fabricSpec.fabricName} ({fabricSpec.quantity}m)
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Key Fit (cm)</span>
                  <span className="font-mono text-slate-800">
                    C:{meas.chest} W:{meas.waist} H:{meas.hip} S:{meas.shoulder}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Style Summary</span>
                  <span className="text-slate-800">
                    {styleSpec.neckDesign} · {styleSpec.sleeveDesign}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Finishing &amp; Packing Notes
                </label>
                <textarea
                  rows={2}
                  value={styleSpec.finishingNotes}
                  onChange={(e) =>
                    setStyleSpec((s) => ({ ...s, finishingNotes: e.target.value }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                />
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-3">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={orderBilling.saveLinkedOrder}
                    onChange={(e) =>
                      setOrderBilling((b) => ({ ...b, saveLinkedOrder: e.target.checked }))
                    }
                  />
                  <span>
                    {linkedOrderId
                      ? 'Update linked order with these garment & measurement specs'
                      : 'Create Custom Stitching Order with linked Invoice & Production'}
                  </span>
                </label>

                {orderBilling.saveLinkedOrder && (
                  <div className="grid sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Total Price (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={orderBilling.totalAmount}
                        onChange={(e) =>
                          setOrderBilling((b) => ({
                            ...b,
                            totalAmount: Number(e.target.value),
                          }))
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Advance Paid (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={orderBilling.amountPaid}
                        onChange={(e) =>
                          setOrderBilling((b) => ({
                            ...b,
                            amountPaid: Number(e.target.value),
                          }))
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Order Status
                      </label>
                      <select
                        value={orderBilling.status}
                        onChange={(e) =>
                          setOrderBilling((b) => ({
                            ...b,
                            status: e.target.value as OrderStatus,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSaveStudioAndOrder()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#4C1D95] text-white rounded-md hover:bg-purple-800 disabled:opacity-50 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{saving ? 'Saving...' : 'Save Studio & Order'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Navigation Footer: Cancel, Previous, Next */}
      <div className="border-t border-slate-200 px-5 py-3 bg-white flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            if (onCancel) {
              onCancel();
            } else {
              setMeasurementId('');
              setActiveTab('camera');
            }
          }}
          className="px-4 py-1.5 text-xs font-semibold bg-white border border-slate-300 text-slate-700 rounded-md hover:bg-slate-50 cursor-pointer"
        >
          Cancel
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={activeIndex <= 0}
            onClick={() => {
              if (activeIndex > 0) setActiveTab(STUDIO_TABS[activeIndex - 1].id);
            }}
            className="px-4 py-1.5 text-xs font-semibold bg-slate-100 text-slate-800 rounded-md hover:bg-slate-200 disabled:opacity-40 cursor-pointer"
          >
            Previous
          </button>
          {activeIndex < STUDIO_TABS.length - 1 ? (
            <button
              type="button"
              onClick={() => setActiveTab(STUDIO_TABS[activeIndex + 1].id)}
              className="px-4 py-1.5 text-xs font-semibold bg-[#4C1D95] text-white rounded-md hover:bg-purple-800 cursor-pointer"
            >
              Next
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveStudioAndOrder()}
              className="px-4 py-1.5 text-xs font-semibold bg-[#4C1D95] text-white rounded-md hover:bg-purple-800 disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Finish & Save'}
            </button>
          )}
        </div>
      </div>

      {/* Add Price Modal */}
      {priceModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <h3 className="text-sm font-bold text-slate-900">Garment Pricing &amp; Schedule</h3>
              <button
                type="button"
                onClick={() => setPriceModalOpen(false)}
                className="p-1 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Order Total (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={orderBilling.totalAmount}
                  onChange={(e) =>
                    setOrderBilling((b) => ({ ...b, totalAmount: Number(e.target.value) }))
                  }
                  className="w-full px-2.5 py-1.5 font-mono bg-white border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Advance Paid (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={orderBilling.amountPaid}
                  onChange={(e) =>
                    setOrderBilling((b) => ({ ...b, amountPaid: Number(e.target.value) }))
                  }
                  className="w-full px-2.5 py-1.5 font-mono bg-white border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Trial Date
                </label>
                <input
                  type="date"
                  value={orderBilling.trialDate}
                  onChange={(e) =>
                    setOrderBilling((b) => ({ ...b, trialDate: e.target.value }))
                  }
                  className="w-full px-2.5 py-1.5 font-mono bg-white border border-slate-300 rounded"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Delivery Date
                </label>
                <input
                  type="date"
                  value={orderBilling.deliveryDate}
                  onChange={(e) =>
                    setOrderBilling((b) => ({ ...b, deliveryDate: e.target.value }))
                  }
                  className="w-full px-2.5 py-1.5 font-mono bg-white border border-slate-300 rounded"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPriceModalOpen(false)}
                className="px-4 py-1.5 text-xs font-semibold bg-[#4C1D95] text-white rounded-md cursor-pointer"
              >
                Apply Price
              </button>
            </div>
          </div>
        </div>
      )}

      {/* List All Models Slide-Over Drawer */}
      {modelsDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setModelsDrawerOpen(false)}
          />
          <div className="relative w-full max-w-md bg-white h-full border-l border-slate-200 p-5 flex flex-col gap-4 z-10 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Saved Measurement Models</h3>
                <p className="text-xs text-slate-500">
                  {data.measurements.length} measurement models stored
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModelsDrawerOpen(false)}
                className="p-1.5 rounded text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={modelSearch}
                onChange={(e) => setModelSearch(e.target.value)}
                placeholder="Search customer or model name..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded"
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {filteredModels.map((m) => (
                <div
                  key={m.measurementId}
                  className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-purple-700 shrink-0" />
                        <span className="truncate">{m.customerName}</span>
                      </div>
                      <div className="text-slate-600 truncate mt-0.5">{m.label}</div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => loadMeasurementModel(m)}
                        className="px-2 py-1 text-[11px] font-semibold bg-[#4C1D95] text-white rounded hover:bg-purple-800 cursor-pointer inline-flex items-center gap-1"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Load</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(m)}
                        className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-1 font-mono text-[11px] text-slate-600 pt-1 border-t border-slate-200">
                    <span>C:{m.chest ?? m.bust}</span>
                    <span>W:{m.waist}</span>
                    <span>H:{m.hip}</span>
                    <span>S:{m.shoulder}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Measurement Model"
        message={`Delete "${deleteTarget?.label || ''}" for ${deleteTarget?.customerName || ''}?`}
        loading={saving}
        onConfirm={() => void handleDeleteModel()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
