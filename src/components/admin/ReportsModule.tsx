import React, { useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import { formatCurrency } from '../../lib/pdfInvoice';
import type { Fabric, Invoice, Order } from '../../types/boutique';
import { CategoryDistributionChart, MonthlySalesChart, type MonthlyPoint } from '../Charts';

interface ReportsModuleProps {
  orders: Order[];
  invoices: Invoice[];
  fabrics: Fabric[];
}

export const ReportsModule: React.FC<ReportsModuleProps> = ({ orders, invoices, fabrics }) => {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (startDate && o.orderDate < startDate) return false;
      if (endDate && o.orderDate > endDate) return false;
      return true;
    });
  }, [orders, startDate, endDate]);

  const metrics = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const monthPrefix = today.slice(0, 7);
    const yearPrefix = today.slice(0, 4);

    const dailySales = orders
      .filter((o) => o.orderDate === today)
      .reduce((s, o) => s + o.totalAmount, 0);
    const monthlySales = orders
      .filter((o) => (o.orderDate || '').startsWith(monthPrefix))
      .reduce((s, o) => s + o.totalAmount, 0);
    const yearlySales = orders
      .filter((o) => (o.orderDate || '').startsWith(yearPrefix))
      .reduce((s, o) => s + o.totalAmount, 0);

    const totalOrders = filteredOrders.length;
    const completedOrders = filteredOrders.filter((o) => o.status === 'Delivered').length;
    const pendingOrders = totalOrders - completedOrders;
    const outstandingPayments = invoices.reduce((s, i) => s + i.remainingBalance, 0);
    const totalFabricUnits = fabrics.reduce((s, f) => s + f.availableQuantity, 0);
    const totalInventoryValuation = fabrics.reduce(
      (s, f) => s + f.availableQuantity * f.purchasePrice,
      0
    );

    return {
      dailySales,
      monthlySales,
      yearlySales,
      totalOrders,
      completedOrders,
      pendingOrders,
      outstandingPayments,
      totalFabricUnits,
      totalInventoryValuation,
    };
  }, [orders, filteredOrders, invoices, fabrics]);

  const monthlySeries: MonthlyPoint[] = useMemo(() => {
    const now = new Date();
    const list: MonthlyPoint[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
      const matching = filteredOrders.filter((o) => (o.orderDate || '').startsWith(key));
      list.push({
        label,
        revenue: matching.reduce((s, o) => s + o.totalAmount, 0),
        orders: matching.length,
      });
    }
    return list;
  }, [filteredOrders]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, { count: number; revenue: number }>();
    filteredOrders.forEach((o) => {
      const cur = map.get(o.garmentCategory) || { count: 0, revenue: 0 };
      cur.count += 1;
      cur.revenue += o.totalAmount;
      map.set(o.garmentCategory, cur);
    });
    return Array.from(map.entries())
      .map(([category, data]) => ({ category, ...data }))
      .sort((a, b) => b.count - a.count);
  }, [filteredOrders]);

  const outstandingInvoices = useMemo(
    () => invoices.filter((i) => i.remainingBalance > 0),
    [invoices]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-3xl font-display font-semibold text-[#232023]">
            Reports &amp; Analytics
          </h1>
          <p className="text-sm text-[#6E6566]">
            Financial and operational summaries computed live from Firestore records.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#232023] text-[#FAF7F2] rounded-lg hover:bg-[#3A353A] cursor-pointer shrink-0"
        >
          <Printer className="w-4 h-4" />
          <span>Print Report</span>
        </button>
      </div>

      {/* Date Filters */}
      <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-4 flex flex-wrap items-end gap-4 no-print">
        <div>
          <label className="block text-xs font-medium text-[#6E6566] mb-1">From Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-2 text-xs font-mono bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#6E6566] mb-1">To Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-2 text-xs font-mono bg-[#FAF7F2] border border-[#E5D9C8] rounded-lg"
          />
        </div>
        {(startDate || endDate) && (
          <button
            type="button"
            onClick={() => {
              setStartDate('');
              setEndDate('');
            }}
            className="px-3 py-2 text-xs font-medium bg-[#EFE7DC] text-[#232023] rounded-lg cursor-pointer"
          >
            Reset Dates
          </button>
        )}
      </div>

      {/* Sales & Order Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-5">
          <span className="text-xs text-[#6E6566]">Daily Sales (Today)</span>
          <p className="text-2xl font-display font-semibold tabular-nums mt-1 text-[#232023]">
            {formatCurrency(metrics.dailySales)}
          </p>
        </div>
        <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-5">
          <span className="text-xs text-[#6E6566]">Monthly Sales</span>
          <p className="text-2xl font-display font-semibold tabular-nums mt-1 text-[#232023]">
            {formatCurrency(metrics.monthlySales)}
          </p>
        </div>
        <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-5">
          <span className="text-xs text-[#6E6566]">Yearly Sales</span>
          <p className="text-2xl font-display font-semibold tabular-nums mt-1 text-[#232023]">
            {formatCurrency(metrics.yearlySales)}
          </p>
        </div>
        <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-5">
          <span className="text-xs text-[#6E6566]">Outstanding Payments</span>
          <p className="text-2xl font-display font-semibold tabular-nums mt-1 text-[#9E3B42]">
            {formatCurrency(metrics.outstandingPayments)}
          </p>
        </div>
      </div>

      <div className="grid sm:grid-cols-4 gap-4">
        <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-5">
          <span className="text-xs text-[#6E6566]">Filtered Orders</span>
          <p className="text-2xl font-display font-semibold tabular-nums mt-1 text-[#232023]">
            {metrics.totalOrders}
          </p>
        </div>
        <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-5">
          <span className="text-xs text-[#6E6566]">Completed Orders</span>
          <p className="text-2xl font-display font-semibold tabular-nums mt-1 text-[#2F6B48]">
            {metrics.completedOrders}
          </p>
        </div>
        <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-5">
          <span className="text-xs text-[#6E6566]">Pending Orders</span>
          <p className="text-2xl font-display font-semibold tabular-nums mt-1 text-[#9E6367]">
            {metrics.pendingOrders}
          </p>
        </div>
        <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-5">
          <span className="text-xs text-[#6E6566]">Inventory Valuation</span>
          <p className="text-2xl font-display font-semibold tabular-nums mt-1 text-[#232023]">
            {formatCurrency(metrics.totalInventoryValuation)}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-6 space-y-4">
          <h2 className="text-xl font-display font-semibold text-[#232023]">Revenue Trend</h2>
          <MonthlySalesChart data={monthlySeries} />
        </div>
        <div className="lg:col-span-5 bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-6 space-y-4">
          <h2 className="text-xl font-display font-semibold text-[#232023]">
            Popular Garment Categories
          </h2>
          <CategoryDistributionChart items={categoryBreakdown} />
        </div>
      </div>

      {/* Tables: Outstanding Payments + Inventory Summary */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-6 space-y-3">
          <h2 className="text-xl font-display font-semibold text-[#232023]">
            Outstanding Payment Balances
          </h2>
          {outstandingInvoices.length === 0 ? (
            <p className="text-xs text-[#6E6566]">No outstanding balances across invoices.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5D9C8] text-[#6E6566]">
                    <th className="py-2 pr-3 font-medium">Invoice</th>
                    <th className="py-2 px-3 font-medium">Client</th>
                    <th className="py-2 pl-3 font-medium text-right">Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE7DC]">
                  {outstandingInvoices.map((inv) => (
                    <tr key={inv.invoiceId}>
                      <td className="py-2.5 pr-3 font-mono text-[#232023]">{inv.invoiceNumber}</td>
                      <td className="py-2.5 px-3 text-[#232023]">{inv.customerName}</td>
                      <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-[#9E3B42]">
                        {formatCurrency(inv.remainingBalance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-6 space-y-3">
          <h2 className="text-xl font-display font-semibold text-[#232023]">Inventory Summary</h2>
          {fabrics.length === 0 ? (
            <p className="text-xs text-[#6E6566]">No fabrics stored in inventory yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5D9C8] text-[#6E6566]">
                    <th className="py-2 pr-3 font-medium">Fabric</th>
                    <th className="py-2 px-3 font-medium">Category</th>
                    <th className="py-2 pl-3 font-medium text-right">Available</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE7DC]">
                  {fabrics.map((f) => (
                    <tr key={f.fabricId}>
                      <td className="py-2.5 pr-3 font-medium text-[#232023]">{f.name}</td>
                      <td className="py-2.5 px-3 text-[#6E6566]">{f.category}</td>
                      <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-[#232023]">
                        {f.availableQuantity} {f.unit}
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
