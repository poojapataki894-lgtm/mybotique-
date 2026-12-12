import React, { useMemo, useState } from 'react';
import { BarChart3, Printer, RotateCcw } from 'lucide-react';
import { useErpData } from '../../contexts/ErpDataContext';
import { formatCurrency } from '../../lib/pdfInvoice';
import { CategoryDistributionChart, MonthlySalesChart, type MonthlyPoint } from '../Charts';

interface ReportsModuleProps {
  selectedLocation?: string;
}

export const ReportsModule: React.FC<ReportsModuleProps> = ({ selectedLocation = 'all' }) => {
  const { data } = useErpData();
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const scopedOrders = useMemo(() => {
    return data.orders.filter((o) => {
      if (selectedLocation !== 'all' && o.location && o.location !== selectedLocation) return false;
      if (startDate && o.orderDate < startDate) return false;
      if (endDate && o.orderDate > endDate) return false;
      return true;
    });
  }, [data.orders, selectedLocation, startDate, endDate]);

  const scopedSales = useMemo(() => {
    return data.sales.filter((s) => {
      if (selectedLocation !== 'all' && s.location && s.location !== selectedLocation) return false;
      if (startDate && s.saleDate < startDate) return false;
      if (endDate && s.saleDate > endDate) return false;
      return true;
    });
  }, [data.sales, selectedLocation, startDate, endDate]);

  const scopedExpenses = useMemo(() => {
    return data.expenses.filter((e) => {
      if (startDate && e.expenseDate < startDate) return false;
      if (endDate && e.expenseDate > endDate) return false;
      return true;
    });
  }, [data.expenses, startDate, endDate]);

  const metrics = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const monthPrefix = today.slice(0, 7);
    const yearPrefix = today.slice(0, 4);

    const dailySales =
      data.orders.filter((o) => o.orderDate === today).reduce((s, o) => s + o.totalAmount, 0) +
      data.sales.filter((t) => t.saleDate === today).reduce((s, t) => s + t.totalAmount, 0);

    const monthlySales =
      data.orders
        .filter((o) => (o.orderDate || '').startsWith(monthPrefix))
        .reduce((s, o) => s + o.totalAmount, 0) +
      data.sales
        .filter((t) => (t.saleDate || '').startsWith(monthPrefix))
        .reduce((s, t) => s + t.totalAmount, 0);

    const yearlySales =
      data.orders
        .filter((o) => (o.orderDate || '').startsWith(yearPrefix))
        .reduce((s, o) => s + o.totalAmount, 0) +
      data.sales
        .filter((t) => (t.saleDate || '').startsWith(yearPrefix))
        .reduce((s, t) => s + t.totalAmount, 0);

    const posRevenue = scopedSales.reduce((s, t) => s + t.totalAmount, 0);
    const bespokeRevenue = scopedOrders.reduce((s, o) => s + o.totalAmount, 0);
    const totalExpenses = scopedExpenses.reduce((s, e) => s + e.amount, 0);
    const totalPurchases = data.purchases.reduce((s, p) => s + p.totalCost, 0);

    const totalOrders = scopedOrders.length;
    const completedOrders = scopedOrders.filter((o) => o.status === 'Delivered').length;
    const pendingOrders = totalOrders - completedOrders;
    const outstandingPayments = data.invoices.reduce((s, i) => s + i.remainingBalance, 0);

    const fabricValuation = data.fabrics.reduce(
      (s, f) => s + f.availableQuantity * f.purchasePrice,
      0
    );
    const readyMadeValuation = data.products.reduce((s, p) => s + p.stock * p.price, 0);

    return {
      dailySales,
      monthlySales,
      yearlySales,
      posRevenue,
      bespokeRevenue,
      totalExpenses,
      totalPurchases,
      netEstimate: posRevenue + bespokeRevenue - totalExpenses - totalPurchases,
      totalOrders,
      completedOrders,
      pendingOrders,
      outstandingPayments,
      fabricValuation,
      readyMadeValuation,
      totalInventoryValuation: fabricValuation + readyMadeValuation,
    };
  }, [data, scopedOrders, scopedSales, scopedExpenses]);

  const monthlySeries: MonthlyPoint[] = useMemo(() => {
    const now = new Date();
    const list: MonthlyPoint[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
      const matchingOrders = scopedOrders.filter((o) => (o.orderDate || '').startsWith(key));
      const matchingSales = scopedSales.filter((s) => (s.saleDate || '').startsWith(key));
      list.push({
        label,
        revenue:
          matchingOrders.reduce((s, o) => s + o.totalAmount, 0) +
          matchingSales.reduce((s, t) => s + t.totalAmount, 0),
        orders: matchingOrders.length + matchingSales.length,
      });
    }
    return list;
  }, [scopedOrders, scopedSales]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, { count: number; revenue: number }>();
    scopedOrders.forEach((o) => {
      const cur = map.get(o.garmentCategory) || { count: 0, revenue: 0 };
      cur.count += 1;
      cur.revenue += o.totalAmount;
      map.set(o.garmentCategory, cur);
    });
    return Array.from(map.entries())
      .map(([category, vals]) => ({ category, ...vals }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [scopedOrders]);

  const topProducts = useMemo(() => {
    return [...data.products]
      .sort((a, b) => b.price - a.price)
      .slice(0, 6);
  }, [data.products]);

  const outstandingInvoices = useMemo(
    () => data.invoices.filter((i) => i.remainingBalance > 0),
    [data.invoices]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Analytics &amp; Business Reports
          </h1>
          <p className="text-sm text-slate-500">
            Monthly sales trends, garment category demand, POS retail metrics, and outstanding receivables.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#0F172A] text-white rounded-lg hover:bg-slate-800 cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Printer className="w-4 h-4" />
          <span>Print Analytics</span>
        </button>
      </div>

      {/* Date Range Filter */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-end gap-4 no-print">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">From Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">To Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg"
          />
        </div>
        {(startDate || endDate) && (
          <button
            type="button"
            onClick={() => {
              setStartDate('');
              setEndDate('');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Dates</span>
          </button>
        )}
      </div>

      {/* Top Revenue & Performance KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs font-medium text-slate-500">Daily Sales (Today)</span>
          <p className="text-xl font-bold tabular-nums text-slate-900 mt-1">
            {formatCurrency(metrics.dailySales)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs font-medium text-slate-500">Current Month Sales</span>
          <p className="text-xl font-bold tabular-nums text-indigo-700 mt-1">
            {formatCurrency(metrics.monthlySales)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs font-medium text-slate-500">Year-to-Date Revenue</span>
          <p className="text-xl font-bold tabular-nums text-slate-900 mt-1">
            {formatCurrency(metrics.yearlySales)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs font-medium text-slate-500">Outstanding Receivables</span>
          <p className="text-xl font-bold tabular-nums text-rose-700 mt-1">
            {formatCurrency(metrics.outstandingPayments)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs font-medium text-slate-500">Bespoke Orders ({metrics.totalOrders})</span>
          <p className="text-xl font-bold tabular-nums text-slate-900 mt-1">
            {formatCurrency(metrics.bespokeRevenue)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {metrics.completedOrders} delivered · {metrics.pendingOrders} active
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs font-medium text-slate-500">POS Retail ({scopedSales.length} bills)</span>
          <p className="text-xl font-bold tabular-nums text-orange-600 mt-1">
            {formatCurrency(metrics.posRevenue)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs font-medium text-slate-500">Operating Expenses</span>
          <p className="text-xl font-bold tabular-nums text-amber-700 mt-1">
            {formatCurrency(metrics.totalExpenses)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-xs font-medium text-slate-500">Inventory Valuation</span>
          <p className="text-xl font-bold tabular-nums text-emerald-700 mt-1">
            {formatCurrency(metrics.totalInventoryValuation)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Fabrics + Ready-Made SKUs
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">6-Month Revenue Trend</h2>
              <p className="text-xs text-slate-500">Combined bespoke tailoring &amp; POS billing</p>
            </div>
            <BarChart3 className="w-4 h-4 text-indigo-600" />
          </div>
          <MonthlySalesChart data={monthlySeries} />
        </div>
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Popular Garment Categories</h2>
            <p className="text-xs text-slate-500">Ranked by order revenue</p>
          </div>
          <CategoryDistributionChart items={categoryBreakdown} />
        </div>
      </div>

      {/* Bottom Tables */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Top Ready-Made Products */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">Featured Ready-Made Catalogue</h2>
          {topProducts.length === 0 ? (
            <p className="text-xs text-slate-500">No ready-made garments stocked yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-2 font-semibold">SKU / Name</th>
                    <th className="py-2 px-2 font-semibold">Stock</th>
                    <th className="py-2 pl-2 font-semibold text-right">Price</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {topProducts.map((p) => (
                    <tr key={p.productId}>
                      <td className="py-2.5 pr-2">
                        <div className="font-medium text-slate-900 truncate max-w-[160px]">{p.name}</div>
                        <div className="font-mono text-[11px] text-slate-400">{p.sku}</div>
                      </td>
                      <td className="py-2.5 px-2 font-mono text-slate-600">{p.stock}</td>
                      <td className="py-2.5 pl-2 text-right font-mono tabular-nums font-medium text-slate-900">
                        {formatCurrency(p.price)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Outstanding Invoices */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">Pending Payment Balances</h2>
          {outstandingInvoices.length === 0 ? (
            <p className="text-xs text-slate-500">All invoices are settled.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-2 font-semibold">Invoice</th>
                    <th className="py-2 px-2 font-semibold">Client</th>
                    <th className="py-2 pl-2 font-semibold text-right">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {outstandingInvoices.slice(0, 7).map((inv) => (
                    <tr key={inv.invoiceId}>
                      <td className="py-2.5 pr-2 font-mono font-medium text-slate-900">
                        {inv.invoiceNumber}
                      </td>
                      <td className="py-2.5 px-2 text-slate-700 truncate max-w-[130px]">
                        {inv.customerName}
                      </td>
                      <td className="py-2.5 pl-2 text-right font-mono tabular-nums font-semibold text-rose-700">
                        {formatCurrency(inv.remainingBalance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Fabric Stock Summary */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">Fabric Stock Valuation</h2>
          {data.fabrics.length === 0 ? (
            <p className="text-xs text-slate-500">No fabrics recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-2 font-semibold">Fabric</th>
                    <th className="py-2 px-2 font-semibold">Qty</th>
                    <th className="py-2 pl-2 font-semibold text-right">Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.fabrics.slice(0, 7).map((f) => (
                    <tr key={f.fabricId}>
                      <td className="py-2.5 pr-2 font-medium text-slate-900 truncate max-w-[140px]">
                        {f.name}
                      </td>
                      <td className="py-2.5 px-2 font-mono text-slate-600">
                        {f.availableQuantity} {f.unit}
                      </td>
                      <td className="py-2.5 pl-2 text-right font-mono tabular-nums text-slate-900">
                        {formatCurrency(f.availableQuantity * f.purchasePrice)}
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
