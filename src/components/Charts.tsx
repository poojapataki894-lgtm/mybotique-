import React, { useState } from 'react';
import { formatCurrency } from '../lib/pdfInvoice';

export interface MonthlyPoint {
  label: string;
  revenue: number;
  orders: number;
}

export const MonthlySalesChart: React.FC<{ data: MonthlyPoint[] }> = ({ data }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = Math.max(1, ...data.map((d) => d.revenue));

  if (data.length === 0) {
    return (
      <div className="h-60 flex items-center justify-center text-sm text-[#6E6566]">
        No sales data recorded yet.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="relative h-56 flex items-end gap-3 pt-8 pb-2 border-b border-[#E5D9C8]">
        {data.map((point, idx) => {
          const heightPct = Math.max(6, Math.round((point.revenue / maxVal) * 100));
          const isHovered = hoveredIdx === idx;
          return (
            <div
              key={point.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="relative flex-1 h-full flex flex-col items-center justify-end group"
            >
              {isHovered && (
                <div className="absolute -top-2 z-10 px-2.5 py-1.5 rounded-lg bg-[#232023] text-[#FAF7F2] text-xs whitespace-nowrap shadow-sm pointer-events-none">
                  <div className="font-medium">{point.label}</div>
                  <div className="font-mono tabular-nums">
                    {formatCurrency(point.revenue)} · {point.orders} orders
                  </div>
                </div>
              )}
              <div
                style={{ height: `${heightPct}%` }}
                className={`w-full max-w-[44px] rounded-t-md transition-colors duration-150 ${
                  isHovered ? 'bg-[#9E6367]' : 'bg-[#C48B8E]'
                }`}
              />
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-3">
        {data.map((point) => (
          <div key={point.label} className="flex-1 text-center text-xs text-[#6E6566] truncate">
            {point.label}
          </div>
        ))}
      </div>
    </div>
  );
};

export interface StatusSegment {
  label: string;
  count: number;
  color: string;
}

export const OrderStatusChart: React.FC<{ segments: StatusSegment[]; total: number }> = ({
  segments,
  total,
}) => {
  if (total === 0) {
    return (
      <div className="h-56 flex items-center justify-center text-sm text-[#6E6566]">
        No orders available for status distribution.
      </div>
    );
  }

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let accumulated = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 160 160" className="w-full h-full -rotate-90">
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke="#EFE7DC"
            strokeWidth="18"
          />
          {segments
            .filter((s) => s.count > 0)
            .map((seg) => {
              const fraction = seg.count / total;
              const dashLength = fraction * circumference;
              const offset = -accumulated * circumference;
              accumulated += fraction;
              return (
                <circle
                  key={seg.label}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="18"
                  strokeDasharray={`${dashLength} ${circumference}`}
                  strokeDashoffset={offset}
                />
              );
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-display font-semibold tabular-nums text-[#232023]">
            {total}
          </span>
          <span className="text-xs text-[#6E6566]">Orders</span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.count / total) * 100) : 0;
          return (
            <div key={seg.label} className="flex items-center justify-between text-xs gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="text-[#232023] truncate">{seg.label}</span>
              </div>
              <span className="font-mono tabular-nums text-[#6E6566] shrink-0">
                {seg.count} ({pct}%)
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export interface CategoryBarItem {
  category: string;
  count: number;
  revenue: number;
}

export const CategoryDistributionChart: React.FC<{ items: CategoryBarItem[] }> = ({ items }) => {
  const maxCount = Math.max(1, ...items.map((i) => i.count));
  if (items.length === 0) {
    return (
      <div className="py-8 text-center text-sm text-[#6E6566]">
        No garment category data available yet.
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {items.map((item) => {
        const widthPct = Math.max(6, Math.round((item.count / maxCount) * 100));
        return (
          <div key={item.category} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#232023]">{item.category}</span>
              <span className="font-mono tabular-nums text-[#6E6566]">
                {item.count} orders · {formatCurrency(item.revenue)}
              </span>
            </div>
            <div className="h-2 w-full bg-[#EFE7DC] rounded-full overflow-hidden">
              <div
                style={{ width: `${widthPct}%` }}
                className="h-full bg-[#B67B7E] rounded-full transition-all duration-200"
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};
