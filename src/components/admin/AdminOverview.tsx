import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Banknote,
  Boxes,
  Clock,
  CreditCard,
  IndianRupee,
  PackageCheck,
  Plus,
  Receipt,
  Ruler,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  Truck,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useErpData } from '../../contexts/ErpDataContext';
import { formatCurrency } from '../../lib/pdfInvoice';
import type { AdminTab } from '../../types/boutique';
import { MonthlySalesChart, OrderStatusChart, type MonthlyPoint } from '../Charts';

interface AdminOverviewProps {
  selectedLocation: string;
  onNavigateTab: (tab: AdminTab) => void;
}

const STATUS_COLORS: Record<string, string> = {
  'Order Received': '#94A3B8',
  'Fabric Selected': '#64748B',
  Cutting: '#F59E0B',
  Stitching: '#F97316',
  Trial: '#6366F1',
  Alteration: '#8B5CF6',
  'Ready for Delivery': '#10B981',
  Delivered: '#0F172A',
};

export const AdminOverview: React.FC<AdminOverviewProps> = ({
  selectedLocation,
  onNavigateTab,
}) => {
  const { user, profile } = useAuth();
  const { data } = useErpData();

  const scopedOrders = useMemo(() => {
    if (selectedLocation === 'all') return data.orders;
    return data.orders.filter((o) => !o.location || o.location === selectedLocation);
  }, [data.orders, selectedLocation]);

  const scopedSales = useMemo(() => {
    if (selectedLocation === 'all') return data.sales;
    return data.sales.filter((s) => !s.location || s.location === selectedLocation);
  }, [data.sales, selectedLocation]);

  const stats = useMemo(() => {
    const invoiceSales = data.invoices
      .filter((i) => i.orderId !== 'pos_direct')
      .reduce((s, i) => s + (Number(i.totalAmount) || 0), 0);
    const posSales = scopedSales.reduce((s, t) => s + (Number(t.totalAmount) || 0), 0);
    const totalRevenue = invoiceSales + posSales;

    const totalPurchases = data.purchases.reduce((s, p) => s + (Number(p.totalCost) || 0), 0);
    const pendingPurchases = data.purchases
      .filter((p) => p.paymentStatus === 'Pending')
      .reduce((s, p) => s + (Number(p.totalCost) || 0), 0);

    const totalOrders = scopedOrders.length;
    const totalInventoryItems = data.fabrics.length + data.products.length;

    const collectedAmount =
      data.payments.reduce((s, p) => s + (Number(p.amount) || 0), 0) ||
      data.invoices.reduce((s, i) => s + (Number(i.amountPaid) || 0), 0);
    const pendingAmount = data.invoices.reduce(
      (s, i) => s + (Number(i.remainingBalance) || 0),
      0
    );
    const totalExpenses = data.expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const netProfit = collectedAmount - totalExpenses - totalPurchases;

    const lowStockFabrics = data.fabrics.filter((f) => f.availableQuantity <= f.minStockLevel);
    const lowStockProducts = data.products.filter((p) => p.stock <= 3);
    const inventoryValuation =
      data.fabrics.reduce((s, f) => s + f.availableQuantity * f.purchasePrice, 0) +
      data.products.reduce((s, p) => s + p.stock * p.price, 0);

    const posCount = scopedSales.length;
    const posAvgTicket = posCount > 0 ? posSales / posCount : 0;

    return {
      totalRevenue,
      invoiceSales,
      posSales,
      totalPurchases,
      pendingPurchases,
      totalOrders,
      totalInventoryItems,
      collectedAmount,
      pendingAmount,
      totalExpenses,
      netProfit,
      lowStockFabrics,
      lowStockProducts,
      inventoryValuation,
      posCount,
      posAvgTicket,
    };
  }, [data, scopedOrders, scopedSales]);

  const monthlyData: MonthlyPoint[] = useMemo(() => {
    const now = new Date();
    const months: MonthlyPoint[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short' });
      const matchingOrders = scopedOrders.filter((o) => (o.orderDate || '').startsWith(key));
      const matchingPos = scopedSales.filter((s) => (s.saleDate || '').startsWith(key));
      const rev =
        matchingOrders.reduce((s, o) => s + (Number(o.totalAmount) || 0), 0) +
        matchingPos.reduce((s, t) => s + (Number(t.totalAmount) || 0), 0);
      months.push({
        label,
        revenue: rev,
        orders: matchingOrders.length + matchingPos.length,
      });
    }
    return months;
  }, [scopedOrders, scopedSales]);

  const statusSegments = useMemo(() => {
    const counts = new Map<string, number>();
    scopedOrders.forEach((o) => {
      counts.set(o.status, (counts.get(o.status) || 0) + 1);
    });
    return Array.from(counts.entries()).map(([label, count]) => ({
      label,
      count,
      color: STATUS_COLORS[label] || '#6366F1',
    }));
  }, [scopedOrders]);

  const upcomingDeliveries = useMemo(() => {
    const todayIso = new Date().toISOString().slice(0, 10);
    return [...scopedOrders]
      .filter((o) => o.status !== 'Delivered' && o.deliveryDate >= todayIso)
      .sort((a, b) => a.deliveryDate.localeCompare(b.deliveryDate))
      .slice(0, 5);
  }, [scopedOrders]);

  const recentTransactions = useMemo(() => {
    const combined = [
      ...scopedSales.map((s) => ({
        id: s.saleId,
        ref: s.saleNumber,
        label: s.customerName,
        sub: `POS · ${s.paymentMethod}`,
        date: s.saleDate,
        amount: s.totalAmount,
      })),
      ...data.payments.map((p) => ({
        id: p.paymentId,
        ref: p.invoiceNumber,
        label: p.customerName,
        sub: `Invoice · ${p.method}`,
        date: p.paymentDate,
        amount: p.amount,
      })),
    ];
    return combined.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  }, [scopedSales, data.payments]);

  const adminName = profile?.displayName || user?.displayName || 'Boutique Owner';
  const todayLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className="space-y-4">
      {/* Welcome Banner + Quick Actions */}
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>{todayLabel}</span>
            <span aria-hidden="true">·</span>
            <span>
              {selectedLocation === 'all' ? 'All Boutique Locations' : selectedLocation}
            </span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 mt-0.5">
            Welcome back, {adminName}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigateTab('pos')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>Open POS</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('measurements')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-purple-700 text-white rounded-lg hover:bg-purple-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Ruler className="w-3.5 h-3.5" />
            <span>Measurement Studio</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('orders')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Order</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('expenses')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      {/* 6 Compact Summary Cards in ONE Horizontal Row on Desktop */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>Total Revenue</span>
            <TrendingUp className="w-3.5 h-3.5 text-orange-500" />
          </div>
          <p className="text-lg font-bold tabular-nums text-slate-900 mt-1">
            {formatCurrency(stats.totalRevenue)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Invoices + POS</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>Invoice Sales</span>
            <IndianRupee className="w-3.5 h-3.5 text-indigo-600" />
          </div>
          <p className="text-lg font-bold tabular-nums text-slate-900 mt-1">
            {formatCurrency(stats.invoiceSales)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Bespoke tailoring</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>POS Sales</span>
            <ShoppingCart className="w-3.5 h-3.5 text-orange-500" />
          </div>
          <p className="text-lg font-bold tabular-nums text-slate-900 mt-1">
            {formatCurrency(stats.posSales)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">{stats.posCount} bills</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>Purchases</span>
            <Truck className="w-3.5 h-3.5 text-slate-600" />
          </div>
          <p className="text-lg font-bold tabular-nums text-slate-900 mt-1">
            {formatCurrency(stats.totalPurchases)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">{data.purchases.length} POs</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>Total Orders</span>
            <ShoppingBag className="w-3.5 h-3.5 text-indigo-600" />
          </div>
          <p className="text-lg font-bold tabular-nums text-slate-900 mt-1">{stats.totalOrders}</p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {scopedOrders.filter((o) => o.status !== 'Delivered').length} active
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>Inventory Items</span>
            <Boxes className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <p className="text-lg font-bold tabular-nums text-slate-900 mt-1">
            {stats.totalInventoryItems}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {data.fabrics.length} fabrics · {data.products.length} SKUs
          </p>
        </div>
      </div>

      {/* 4 Financial Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div>
            <span className="text-xs font-medium text-slate-500">Collected Amount</span>
            <p className="text-xl font-bold tabular-nums text-emerald-700 mt-0.5">
              {formatCurrency(stats.collectedAmount)}
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Banknote className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div>
            <span className="text-xs font-medium text-slate-500">Pending Amount</span>
            <p className="text-xl font-bold tabular-nums text-rose-700 mt-0.5">
              {formatCurrency(stats.pendingAmount)}
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div>
            <span className="text-xs font-medium text-slate-500">Expenses</span>
            <p className="text-xl font-bold tabular-nums text-slate-900 mt-0.5">
              {formatCurrency(stats.totalExpenses)}
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <CreditCard className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div>
            <span className="text-xs font-medium text-slate-500">Net Profit</span>
            <p
              className={`text-xl font-bold tabular-nums mt-0.5 ${
                stats.netProfit >= 0 ? 'text-indigo-700' : 'text-rose-700'
              }`}
            >
              {formatCurrency(stats.netProfit)}
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Wallet className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Sales Status & Order Status */}
      <div className="grid lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Sales Status &amp; Revenue Trend</h2>
              <p className="text-xs text-slate-500">Bespoke bookings &amp; POS retail sales (6 months)</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('analytics')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
            >
              <span>Analytics</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <MonthlySalesChart data={monthlyData} />
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Order Status Summary</h2>
              <p className="text-xs text-slate-500">Active workshop &amp; delivery pipeline</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
            >
              All Orders
            </button>
          </div>
          <OrderStatusChart segments={statusSegments} total={scopedOrders.length} />
        </div>
      </div>

      {/* Inventory Health, POS Summary & Purchase Summary */}
      <div className="grid md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Inventory Health</h2>
            <AlertTriangle
              className={`w-4 h-4 ${
                stats.lowStockFabrics.length + stats.lowStockProducts.length > 0
                  ? 'text-rose-600'
                  : 'text-emerald-600'
              }`}
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100">
              <span className="text-slate-500 block">Low Stock</span>
              <span className="text-base font-bold tabular-nums text-rose-700">
                {stats.lowStockFabrics.length + stats.lowStockProducts.length}
              </span>
            </div>
            <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100">
              <span className="text-slate-500 block">Stock Value</span>
              <span className="text-base font-bold tabular-nums text-slate-900">
                {formatCurrency(stats.inventoryValuation)}
              </span>
            </div>
          </div>
          <div className="space-y-1 text-xs">
            {stats.lowStockFabrics.slice(0, 2).map((f) => (
              <div
                key={f.fabricId}
                className="flex items-center justify-between text-rose-700 bg-rose-50 px-2.5 py-1 rounded"
              >
                <span className="truncate font-medium">{f.name}</span>
                <span className="font-mono tabular-nums shrink-0">
                  {f.availableQuantity} {f.unit}
                </span>
              </div>
            ))}
            {stats.lowStockProducts.slice(0, 2).map((p) => (
              <div
                key={p.productId}
                className="flex items-center justify-between text-amber-800 bg-amber-50 px-2.5 py-1 rounded"
              >
                <span className="truncate font-medium">{p.name}</span>
                <span className="font-mono tabular-nums shrink-0">{p.stock} left</span>
              </div>
            ))}
            {stats.lowStockFabrics.length === 0 && stats.lowStockProducts.length === 0 && (
              <p className="text-slate-500">All fabrics &amp; retail SKUs stocked cleanly.</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('fabrics')}
            className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
          >
            Inspect Fabrics &amp; Stock →
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">POS Summary</h2>
            <ShoppingCart className="w-4 h-4 text-orange-500" />
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100">
              <span className="text-slate-500 block">Bills Issued</span>
              <span className="text-base font-bold tabular-nums text-slate-900">{stats.posCount}</span>
            </div>
            <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100">
              <span className="text-slate-500 block">Avg Ticket</span>
              <span className="text-base font-bold tabular-nums text-slate-900">
                {formatCurrency(stats.posAvgTicket)}
              </span>
            </div>
          </div>
          <div className="space-y-1 text-xs">
            {scopedSales.slice(0, 3).map((s) => (
              <div
                key={s.saleId}
                className="flex items-center justify-between py-1 border-b border-slate-100 last:border-0"
              >
                <span className="text-slate-700 truncate">
                  {s.saleNumber} · {s.customerName}
                </span>
                <span className="font-mono tabular-nums font-medium text-slate-900 shrink-0">
                  {formatCurrency(s.totalAmount)}
                </span>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('pos')}
            className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
          >
            Open Retail POS →
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Purchase Summary</h2>
            <PackageCheck className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100">
              <span className="text-slate-500 block">Total Spend</span>
              <span className="text-base font-bold tabular-nums text-slate-900">
                {formatCurrency(stats.totalPurchases)}
              </span>
            </div>
            <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100">
              <span className="text-slate-500 block">Payable</span>
              <span className="text-base font-bold tabular-nums text-amber-700">
                {formatCurrency(stats.pendingPurchases)}
              </span>
            </div>
          </div>
          <div className="space-y-1 text-xs">
            {data.purchases.slice(0, 3).map((p) => (
              <div
                key={p.purchaseId}
                className="flex items-center justify-between py-1 border-b border-slate-100 last:border-0"
              >
                <span className="text-slate-700 truncate">{p.itemName}</span>
                <span className="font-mono tabular-nums text-slate-900 shrink-0">
                  {formatCurrency(p.totalCost)}
                </span>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('purchases')}
            className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
          >
            Manage Purchases →
          </button>
        </div>
      </div>

      {/* Upcoming Deliveries & Recent Transactions */}
      <div className="grid lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Upcoming Deliveries</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
            >
              View Schedule
            </button>
          </div>
          {upcomingDeliveries.length === 0 ? (
            <p className="text-xs text-slate-500 py-3">No upcoming deliveries scheduled.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {upcomingDeliveries.map((o) => (
                <div key={o.orderId} className="py-2 flex items-center justify-between text-xs gap-3">
                  <div className="min-w-0">
                    <div className="font-medium text-slate-900 truncate">
                      {o.customerName} · {o.garmentCategory}
                    </div>
                    <div className="text-slate-500 font-mono text-[11px]">
                      {o.orderNumber} · {o.status}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono tabular-nums font-semibold text-orange-600">
                      {o.deliveryDate}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {o.assignedTailor || 'Unassigned'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Recent Transactions</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('sales')}
              className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
            >
              Sales Ledger
            </button>
          </div>
          {recentTransactions.length === 0 ? (
            <p className="text-xs text-slate-500 py-3">No transactions recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-semibold">Ref</th>
                    <th className="py-2 px-3 font-semibold">Client</th>
                    <th className="py-2 px-3 font-semibold">Date</th>
                    <th className="py-2 pl-3 font-semibold text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50">
                      <td className="py-2 pr-3 font-mono font-medium text-slate-900 whitespace-nowrap">
                        {tx.ref}
                      </td>
                      <td className="py-2 px-3">
                        <div className="font-medium text-slate-900">{tx.label}</div>
                        <div className="text-[11px] text-slate-500">{tx.sub}</div>
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-500 whitespace-nowrap">
                        {tx.date}
                      </td>
                      <td className="py-2 pl-3 text-right font-mono tabular-nums font-semibold text-emerald-700 whitespace-nowrap">
                        {formatCurrency(tx.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
