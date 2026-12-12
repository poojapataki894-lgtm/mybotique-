import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  Database,
  IndianRupee,
  Package,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { formatCurrency } from '../../lib/pdfInvoice';
import type { Customer, Fabric, Invoice, Order } from '../../types/boutique';
import { MonthlySalesChart, OrderStatusChart, type MonthlyPoint } from '../Charts';

export type AdminTab =
  | 'overview'
  | 'customers'
  | 'orders'
  | 'measurements'
  | 'inventory'
  | 'production'
  | 'billing'
  | 'reports';

interface AdminOverviewProps {
  customers: Customer[];
  orders: Order[];
  fabrics: Fabric[];
  invoices: Invoice[];
  onNavigateTab: (tab: AdminTab) => void;
  onSeedDemo: () => Promise<void>;
  seeding: boolean;
}

const STATUS_COLORS: Record<string, string> = {
  'Order Received': '#D9C2B0',
  'Fabric Selected': '#C9A89A',
  Cutting: '#C48B8E',
  Stitching: '#B67B7E',
  Trial: '#9E6367',
  Alteration: '#7F5961',
  'Ready for Delivery': '#5C6F62',
  Delivered: '#232023',
};

export const AdminOverview: React.FC<AdminOverviewProps> = ({
  customers,
  orders,
  fabrics,
  invoices,
  onNavigateTab,
  onSeedDemo,
  seeding,
}) => {
  const stats = useMemo(() => {
    const totalCustomers = customers.length;
    const totalOrders = orders.length;
    const completedOrders = orders.filter((o) => o.status === 'Delivered').length;
    const pendingOrders = totalOrders - completedOrders;
    const totalSales = orders.reduce((acc, o) => acc + (Number(o.totalAmount) || 0), 0);
    const pendingPayments =
      invoices.length > 0
        ? invoices.reduce((acc, inv) => acc + (Number(inv.remainingBalance) || 0), 0)
        : orders.reduce((acc, o) => acc + (Number(o.remainingBalance) || 0), 0);
    const lowStockItems = fabrics.filter((f) => f.availableQuantity <= f.minStockLevel);
    return {
      totalCustomers,
      totalOrders,
      pendingOrders,
      completedOrders,
      totalSales,
      pendingPayments,
      lowStockItems,
    };
  }, [customers, orders, fabrics, invoices]);

  const monthlyData: MonthlyPoint[] = useMemo(() => {
    const now = new Date();
    const months: MonthlyPoint[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short' });
      const matching = orders.filter((o) => (o.orderDate || '').startsWith(key));
      months.push({
        label,
        revenue: matching.reduce((s, o) => s + (Number(o.totalAmount) || 0), 0),
        orders: matching.length,
      });
    }
    return months;
  }, [orders]);

  const statusSegments = useMemo(() => {
    const counts = new Map<string, number>();
    orders.forEach((o) => {
      counts.set(o.status, (counts.get(o.status) || 0) + 1);
    });
    return Array.from(counts.entries()).map(([label, count]) => ({
      label,
      count,
      color: STATUS_COLORS[label] || '#B67B7E',
    }));
  }, [orders]);

  const upcomingDeliveries = useMemo(() => {
    const todayIso = new Date().toISOString().slice(0, 10);
    return [...orders]
      .filter((o) => o.status !== 'Delivered' && o.deliveryDate >= todayIso)
      .sort((a, b) => a.deliveryDate.localeCompare(b.deliveryDate))
      .slice(0, 5);
  }, [orders]);

  const recentOrders = useMemo(() => orders.slice(0, 5), [orders]);
  const recentCustomers = useMemo(() => customers.slice(0, 5), [customers]);

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-semibold text-[#232023]">Boutique Overview</h1>
          <p className="text-sm text-[#6E6566]">
            Live metrics synchronized with Cloud Firestore across orders, studio clients, and inventory.
          </p>
        </div>
        {orders.length === 0 && customers.length === 0 && (
          <button
            type="button"
            disabled={seeding}
            onClick={() => void onSeedDemo()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#F7E6E8] text-[#232023] border border-[#E4B8BD] rounded-lg hover:bg-[#F2D5D9] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
          >
            <Database className="w-4 h-4 text-[#9E6367]" />
            <span>{seeding ? 'Saving Demo Records...' : 'Load Demo Boutique Data'}</span>
          </button>
        )}
      </div>

      {/* 7 KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#6E6566]">
            <span>Total Customers</span>
            <Users className="w-4 h-4 text-[#9E6367]" />
          </div>
          <p className="text-2xl font-display font-semibold tabular-nums text-[#232023]">
            {stats.totalCustomers}
          </p>
        </div>

        <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#6E6566]">
            <span>Total Orders</span>
            <ShoppingBag className="w-4 h-4 text-[#9E6367]" />
          </div>
          <p className="text-2xl font-display font-semibold tabular-nums text-[#232023]">
            {stats.totalOrders}
          </p>
        </div>

        <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#6E6566]">
            <span>Pending Orders</span>
            <Clock className="w-4 h-4 text-[#9E6367]" />
          </div>
          <p className="text-2xl font-display font-semibold tabular-nums text-[#232023]">
            {stats.pendingOrders}
          </p>
        </div>

        <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#6E6566]">
            <span>Completed Orders</span>
            <CheckCircle2 className="w-4 h-4 text-[#2F6B48]" />
          </div>
          <p className="text-2xl font-display font-semibold tabular-nums text-[#232023]">
            {stats.completedOrders}
          </p>
        </div>

        <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#6E6566]">
            <span>Total Sales</span>
            <IndianRupee className="w-4 h-4 text-[#9E6367]" />
          </div>
          <p className="text-2xl font-display font-semibold tabular-nums text-[#232023]">
            {formatCurrency(stats.totalSales)}
          </p>
        </div>

        <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#6E6566]">
            <span>Pending Payments</span>
            <IndianRupee className="w-4 h-4 text-[#9E3B42]" />
          </div>
          <p className="text-2xl font-display font-semibold tabular-nums text-[#9E3B42]">
            {formatCurrency(stats.pendingPayments)}
          </p>
        </div>

        <div className="sm:col-span-2 bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-5 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#6E6566]">
              <Package className="w-4 h-4 text-[#9E6367]" />
              <span>Low Stock Fabric Items</span>
            </div>
            <p className="text-2xl font-display font-semibold tabular-nums text-[#232023]">
              {stats.lowStockItems.length}
            </p>
            <p className="text-xs text-[#6E6566]">
              {stats.lowStockItems.length > 0
                ? `${stats.lowStockItems.map((i) => i.name).slice(0, 2).join(', ')} at or below minimum threshold`
                : 'All fabrics are stocked above minimum levels'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('inventory')}
            className="px-3.5 py-2 text-xs font-medium bg-[#EFE7DC] text-[#232023] rounded-lg hover:bg-[#E5D9C8] transition-colors shrink-0 cursor-pointer"
          >
            Inspect Stock
          </button>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-display font-semibold text-[#232023]">Monthly Sales</h2>
              <p className="text-xs text-[#6E6566]">Booked garment revenue over the last 6 months</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('reports')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#9E6367] hover:underline cursor-pointer"
            >
              <span>Full Reports</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <MonthlySalesChart data={monthlyData} />
        </div>

        <div className="lg:col-span-5 bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-6 space-y-4">
          <div>
            <h2 className="text-xl font-display font-semibold text-[#232023]">Order Status Breakdown</h2>
            <p className="text-xs text-[#6E6566]">Live distribution across tailoring stages</p>
          </div>
          <OrderStatusChart segments={statusSegments} total={orders.length} />
        </div>
      </div>

      {/* Recent Orders + Side Panels */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-display font-semibold text-[#232023]">Recent Orders</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="text-xs font-medium text-[#9E6367] hover:underline cursor-pointer"
            >
              View All Orders
            </button>
          </div>
          {recentOrders.length === 0 ? (
            <p className="text-sm text-[#6E6566] py-6">
              No orders recorded yet. Create an order or load demo records above.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5D9C8] text-[#6E6566]">
                    <th className="py-2.5 pr-3 font-medium">Order</th>
                    <th className="py-2.5 px-3 font-medium">Client</th>
                    <th className="py-2.5 px-3 font-medium">Category</th>
                    <th className="py-2.5 px-3 font-medium">Stage</th>
                    <th className="py-2.5 pl-3 font-medium text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE7DC]">
                  {recentOrders.map((order) => (
                    <tr key={order.orderId} className="hover:bg-[#FAF7F2]">
                      <td className="py-3 pr-3 font-mono font-medium text-[#232023]">
                        {order.orderNumber}
                      </td>
                      <td className="py-3 px-3 text-[#232023]">{order.customerName}</td>
                      <td className="py-3 px-3 text-[#6E6566]">{order.garmentCategory}</td>
                      <td className="py-3 px-3 text-[#232023]">{order.status}</td>
                      <td className="py-3 pl-3 text-right font-mono tabular-nums text-[#232023]">
                        {formatCurrency(order.totalAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Upcoming Deliveries */}
          <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-display font-semibold text-[#232023]">Upcoming Deliveries</h2>
              <Calendar className="w-4 h-4 text-[#9E6367]" />
            </div>
            {upcomingDeliveries.length === 0 ? (
              <p className="text-xs text-[#6E6566] py-2">No upcoming active deliveries scheduled.</p>
            ) : (
              <div className="divide-y divide-[#EFE7DC]">
                {upcomingDeliveries.map((o) => (
                  <div key={o.orderId} className="py-2.5 flex items-center justify-between text-xs gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-[#232023] truncate">
                        {o.customerName} · {o.garmentCategory}
                      </p>
                      <p className="text-[#6E6566] font-mono">{o.orderNumber} · {o.status}</p>
                    </div>
                    <span className="font-mono tabular-nums text-[#9E6367] shrink-0">
                      {o.deliveryDate}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Low-Stock Alerts & Recent Registrations */}
          <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-display font-semibold text-[#232023]">Low-Stock Alerts</h2>
              <AlertTriangle className="w-4 h-4 text-[#9E3B42]" />
            </div>
            {stats.lowStockItems.length === 0 ? (
              <p className="text-xs text-[#6E6566]">All fabric stock quantities are healthy.</p>
            ) : (
              <div className="space-y-2">
                {stats.lowStockItems.slice(0, 4).map((f) => (
                  <div
                    key={f.fabricId}
                    className="flex items-center justify-between text-xs p-2.5 rounded-lg bg-[#FDF6F7] border border-[#E4B8BD]"
                  >
                    <span className="font-medium text-[#232023]">{f.name}</span>
                    <span className="font-mono tabular-nums text-[#7D2830]">
                      {f.availableQuantity} {f.unit} left (min {f.minStockLevel})
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-3 border-t border-[#E5D9C8] space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#232023]">Recent Customers</h3>
                <button
                  type="button"
                  onClick={() => onNavigateTab('customers')}
                  className="text-xs text-[#9E6367] hover:underline cursor-pointer"
                >
                  Manage
                </button>
              </div>
              {recentCustomers.length === 0 ? (
                <p className="text-xs text-[#6E6566]">No registered customers yet.</p>
              ) : (
                <div className="space-y-1.5">
                  {recentCustomers.map((c) => (
                    <div key={c.customerId} className="flex items-center justify-between text-xs">
                      <span className="text-[#232023] truncate">{c.name}</span>
                      <span className="font-mono text-[#6E6566] shrink-0">{c.phone}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
