import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Minus,
  Plus,
  Printer,
  Search,
  ShoppingCart,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useErpData } from '../../contexts/ErpDataContext';
import { downloadInvoicePdf, formatCurrency } from '../../lib/pdfInvoice';
import {
  GARMENT_CATEGORIES,
  PAYMENT_METHODS,
  type Invoice,
  type PaymentMethod,
  type ReadyMadeProduct,
} from '../../types/boutique';
import { GarmentCatalogArt } from '../GarmentVisuals';

interface CartLine {
  product: ReadyMadeProduct;
  qty: number;
}

export const PosModule: React.FC<{ selectedLocation: string }> = ({ selectedLocation }) => {
  const { user } = useAuth();
  const { data, completePosSale, notify } = useErpData();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('walk_in');
  const [discountType, setDiscountType] = useState<'flat' | 'percent'>('flat');
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [notes, setNotes] = useState('');
  const [processing, setProcessing] = useState(false);
  const [completedInvoice, setCompletedInvoice] = useState<Invoice | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();
    return data.products.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!term) return true;
      return (
        p.name.toLowerCase().includes(term) ||
        p.sku.toLowerCase().includes(term) ||
        p.color.toLowerCase().includes(term) ||
        p.size.toLowerCase().includes(term)
      );
    });
  }, [data.products, search, categoryFilter]);

  const addToCart = (product: ReadyMadeProduct) => {
    if (product.stock <= 0) {
      notify('error', `${product.name} is currently out of stock.`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((l) => l.product.productId === product.productId);
      if (existing) {
        if (existing.qty >= product.stock) {
          notify('error', `Only ${product.stock} unit(s) available for ${product.name}.`);
          return prev;
        }
        return prev.map((l) =>
          l.product.productId === product.productId ? { ...l, qty: l.qty + 1 } : l
        );
      }
      return [...prev, { product, qty: 1 }];
    });
  };

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((line) => {
          if (line.product.productId !== productId) return line;
          const next = line.qty + delta;
          if (next <= 0) return null;
          if (next > line.product.stock) {
            notify('error', `Max available stock is ${line.product.stock}.`);
            return line;
          }
          return { ...line, qty: next };
        })
        .filter((x): x is CartLine => x !== null)
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((l) => l.product.productId !== productId));
  };

  const totals = useMemo(() => {
    const subtotal = cart.reduce((s, l) => s + l.product.price * l.qty, 0);
    const rawDiscount =
      discountType === 'percent'
        ? (subtotal * Math.min(100, Math.max(0, discountValue))) / 100
        : Math.max(0, discountValue);
    const discount = Math.min(subtotal, Number(rawDiscount.toFixed(2)));
    const grandTotal = Math.max(0, Number((subtotal - discount).toFixed(2)));
    return { subtotal, discount, grandTotal };
  }, [cart, discountType, discountValue]);

  const handleConfirmOrder = async () => {
    if (cart.length === 0) {
      notify('error', 'Add at least one product to confirm order.');
      return;
    }
    setProcessing(true);
    try {
      const customer = data.customers.find((c) => c.customerId === selectedCustomerId);
      const today = new Date().toISOString().slice(0, 10);
      const itemsSummary = cart
        .map((l) => `${l.product.name} (${l.product.size}) ×${l.qty}`)
        .join(', ');
      const activeLoc =
        selectedLocation !== 'all' ? selectedLocation : data.settings.activeLocation;

      const invoice = await completePosSale({
        sale: {
          source: 'POS',
          customerId: customer?.customerId || 'walk_in',
          customerName: customer?.name || 'Walk-in Client',
          itemsSummary,
          subtotal: totals.subtotal,
          discount: totals.discount,
          totalAmount: totals.grandTotal,
          paymentMethod,
          saleDate: today,
          location: activeLoc,
          notes,
        },
        invoice: {
          orderId: 'pos_direct',
          orderNumber: 'POS-RETAIL',
          customerId: customer?.customerId || 'walk_in',
          customerUid: customer?.customerUid || '',
          customerEmail: customer?.email || '',
          customerName: customer?.name || 'Walk-in Client',
          customerContact: customer?.phone || 'Walk-in Counter',
          garmentCategory: itemsSummary,
          totalAmount: totals.grandTotal,
          amountPaid: totals.grandTotal,
          remainingBalance: 0,
          paymentStatus: 'Paid',
          dueDate: today,
          notes: notes || `POS Checkout · ${paymentMethod}`,
        },
        productUpdates: cart.map((l) => ({
          productId: l.product.productId,
          newStock: Math.max(0, l.product.stock - l.qty),
        })),
        recordedBy: user?.email || 'POS Cashier',
      });

      setCart([]);
      setDiscountValue(0);
      setNotes('');
      setCompletedInvoice(invoice);
      notify('success', `Order confirmed (${invoice.invoiceNumber}). Stock updated.`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Unable to confirm POS order.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-4 items-start">
      {/* Center Main Product Catalogue */}
      <div className="flex-1 min-w-0 space-y-3 no-print w-full">
        {/* Search Bar + Category Navigation */}
        <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ready-made garments by name, SKU, colour, or size..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
              />
            </div>
            <div className="text-xs font-mono text-slate-500 shrink-0 px-1">
              {filteredProducts.length} items
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                categoryFilter === 'all'
                  ? 'bg-[#0F172A] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Items
            </button>
            {GARMENT_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  categoryFilter === cat
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
            No ready-made garments match your search or category filter.
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
            {filteredProducts.map((product) => {
              const outOfStock = product.stock <= 0;
              const showImage = Boolean(product.imageUrl) && !failedImages[product.productId];
              const inCartQty =
                cart.find((l) => l.product.productId === product.productId)?.qty || 0;

              return (
                <div
                  key={product.productId}
                  onClick={() => !outOfStock && addToCart(product)}
                  className={`bg-white border rounded-xl overflow-hidden flex flex-col justify-between transition-all ${
                    outOfStock
                      ? 'border-slate-200 opacity-65'
                      : inCartQty > 0
                        ? 'border-orange-500 ring-1 ring-orange-500/30 cursor-pointer'
                        : 'border-slate-200 hover:border-slate-400 cursor-pointer shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
                  }`}
                >
                  <div>
                    <div className="h-28 border-b border-slate-100 relative overflow-hidden">
                      {showImage ? (
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [product.productId]: true }))
                          }
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <GarmentCatalogArt
                          category={product.category}
                          color={product.color}
                          sku={product.sku}
                        />
                      )}
                      {inCartQty > 0 && (
                        <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-orange-600 text-white font-mono text-[10px] font-bold">
                          ×{inCartQty}
                        </span>
                      )}
                    </div>

                    <div className="p-3 space-y-1">
                      <h3 className="text-xs font-semibold text-slate-900 leading-snug line-clamp-2 min-h-[32px]">
                        {product.name}
                      </h3>
                      <p className="text-[11px] text-slate-500 truncate">
                        {product.size} · {product.color}
                      </p>
                      <div className="flex items-center justify-between pt-1">
                        <span className="font-mono text-sm font-bold tabular-nums text-slate-900">
                          {formatCurrency(product.price)}
                        </span>
                        <span
                          className={`font-mono text-[11px] font-medium ${
                            outOfStock
                              ? 'text-rose-600'
                              : product.stock <= 3
                                ? 'text-amber-600'
                                : 'text-emerald-700'
                          }`}
                        >
                          {outOfStock ? 'Out' : `${product.stock} left`}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="px-3 pb-3">
                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={(e) => {
                        e.stopPropagation();
                        addToCart(product);
                      }}
                      className="w-full inline-flex items-center justify-center gap-1 py-1.5 px-2.5 text-xs font-semibold bg-[#0F172A] text-white rounded-md hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Shopping Cart / Order Summary Panel */}
      <div className="w-full lg:w-[350px] xl:w-[380px] shrink-0 bg-white border border-slate-200 rounded-xl p-4 space-y-4 lg:sticky lg:top-16 shadow-xs no-print">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-4 h-4 text-orange-600" />
            <h2 className="text-sm font-bold text-slate-900">Order Summary</h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-slate-500">
              {cart.reduce((s, l) => s + l.qty, 0)} items
            </span>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                className="text-[11px] text-rose-600 hover:underline cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Customer Selector */}
        <div>
          <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 mb-1">
            <User className="w-3.5 h-3.5 text-slate-400" />
            <span>Customer</span>
          </label>
          <select
            value={selectedCustomerId}
            onChange={(e) => setSelectedCustomerId(e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md"
          >
            <option value="walk_in">Walk-in Client</option>
            {data.customers.map((c) => (
              <option key={c.customerId} value={c.customerId}>
                {c.name} ({c.phone})
              </option>
            ))}
          </select>
        </div>

        {/* Cart Items List */}
        <div className="space-y-2 max-h-[260px] overflow-y-auto pr-0.5">
          {cart.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
              Click any garment card to add it to the order.
            </div>
          ) : (
            cart.map((line) => (
              <div
                key={line.product.productId}
                className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 truncate">
                      {line.product.name}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {line.product.size} · {formatCurrency(line.product.price)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(line.product.productId)}
                    className="text-rose-600 hover:text-rose-800 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center border border-slate-200 bg-white rounded">
                    <button
                      type="button"
                      onClick={() => updateQty(line.product.productId, -1)}
                      className="p-1 hover:bg-slate-100 cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="px-2.5 font-mono font-semibold tabular-nums">
                      {line.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(line.product.productId, 1)}
                      className="p-1 hover:bg-slate-100 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <span className="font-mono font-bold tabular-nums text-slate-900">
                    {formatCurrency(line.product.price * line.qty)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Discount + Payment Method */}
        <div className="space-y-3 border-t border-slate-200 pt-3 text-xs">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Discount
            </label>
            <div className="flex">
              <input
                type="number"
                min={0}
                value={discountValue}
                onChange={(e) => setDiscountValue(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-l-md"
              />
              <button
                type="button"
                onClick={() =>
                  setDiscountType((t) => (t === 'flat' ? 'percent' : 'flat'))
                }
                className="px-3 py-1.5 bg-slate-200 text-slate-800 font-semibold rounded-r-md cursor-pointer"
              >
                {discountType === 'flat' ? '₹' : '%'}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1.5">
              Payment Method
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {PAYMENT_METHODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPaymentMethod(m)}
                  className={`py-1.5 px-2 text-xs font-semibold rounded border transition-colors cursor-pointer ${
                    paymentMethod === m
                      ? 'bg-[#0F172A] border-[#0F172A] text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Order note or gift message..."
            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
          />

          <div className="space-y-1 pt-2 border-t border-slate-200">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">{formatCurrency(totals.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Discount</span>
              <span className="font-mono tabular-nums text-emerald-700">
                -{formatCurrency(totals.discount)}
              </span>
            </div>
            <div className="flex justify-between text-sm font-bold text-slate-900 pt-1.5 border-t border-slate-200">
              <span>Total</span>
              <span className="font-mono tabular-nums text-orange-600">
                {formatCurrency(totals.grandTotal)}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={processing || cart.length === 0}
            onClick={() => void handleConfirmOrder()}
            className="w-full py-2.5 px-4 text-xs font-bold bg-orange-600 text-white rounded-lg hover:bg-orange-500 disabled:bg-slate-200 disabled:text-slate-400 transition-colors cursor-pointer whitespace-nowrap"
          >
            {processing
              ? 'Processing...'
              : `Confirm Order · ${formatCurrency(totals.grandTotal)}`}
          </button>
        </div>
      </div>

      {/* Printable Invoice Receipt Modal */}
      {completedInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 no-print" />
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {data.settings.boutiqueName}
                  </h2>
                  <p className="text-xs text-slate-500">POS Tax Invoice &amp; Payment Receipt</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCompletedInvoice(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 no-print cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-500 block">Billed To</span>
                <span className="font-semibold text-sm text-slate-900">
                  {completedInvoice.customerName}
                </span>
                <span className="block text-slate-500">{completedInvoice.customerContact}</span>
              </div>
              <div className="sm:text-right">
                <span className="text-slate-500 block">Invoice Reference</span>
                <span className="font-mono font-bold text-slate-900">
                  {completedInvoice.invoiceNumber}
                </span>
                <span className="block text-emerald-700 font-medium">
                  Paid via {paymentMethod}
                </span>
              </div>
            </div>

            <div className="border-t border-b border-slate-200 py-4 space-y-2 text-xs">
              <div className="font-medium text-slate-900">{completedInvoice.garmentCategory}</div>
              <div className="flex justify-between text-base font-bold text-slate-900 pt-2">
                <span>Total Paid</span>
                <span className="font-mono tabular-nums">
                  {formatCurrency(completedInvoice.totalAmount)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2.5 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-slate-100 text-slate-800 rounded-lg hover:bg-slate-200 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print Receipt</span>
              </button>
              <button
                type="button"
                onClick={() => downloadInvoicePdf(completedInvoice)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setCompletedInvoice(null)}
                className="px-4 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-lg cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
