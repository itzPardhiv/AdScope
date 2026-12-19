import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { TimeSeriesPoint } from '../../types';
import { formatCurrency, formatNumber, formatRatio, formatShortDate } from '../../lib/format';
import { EmptyState } from '../ui';
import { BarChart3 } from 'lucide-react';

export type ChartMetricKey = 'spend' | 'revenue' | 'conversions' | 'roas';

const METRIC_META: Record<
  ChartMetricKey,
  { label: string; color: string; format: 'currency' | 'number' | 'ratio' }
> = {
  spend: { label: 'Spend', color: '#7EA9E8', format: 'currency' },
  revenue: { label: 'Revenue', color: '#46C7A5', format: 'currency' },
  conversions: { label: 'Conversions', color: '#7EA9E8', format: 'number' },
  roas: { label: 'ROAS', color: '#46C7A5', format: 'ratio' },
};

function formatAxisVal(
  v: number,
  format: 'currency' | 'number' | 'ratio',
  currency: string,
): string {
  if (format === 'currency') return formatCurrency(v, currency, true);
  if (format === 'ratio') return `${v.toFixed(1)}x`;
  return formatNumber(v, true);
}

function formatTooltipVal(
  v: number,
  format: 'currency' | 'number' | 'ratio',
  currency: string,
): string {
  if (format === 'currency') return formatCurrency(v, currency, false);
  if (format === 'ratio') return formatRatio(v);
  return formatNumber(v, false);
}

export function PerformanceChart({
  data,
  metric,
  compareEnabled,
  currency = 'USD',
  height = 290,
}: {
  data: TimeSeriesPoint[];
  metric: ChartMetricKey;
  compareEnabled: boolean;
  currency?: string;
  height?: number;
}) {
  if (!data || data.length === 0) {
    return (
      <EmptyState
        icon={BarChart3}
        title="No performance data in range"
        description="Adjust the selected date window or connect an ad platform to populate time-series metrics."
      />
    );
  }

  const meta = METRIC_META[metric];
  const prevKey =
    metric === 'spend'
      ? 'previousSpend'
      : metric === 'revenue'
        ? 'previousRevenue'
        : metric === 'conversions'
          ? 'previousConversions'
          : 'previousRoas';

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 2 }}>
          <defs>
            <linearGradient id={`adscope-grad-${metric}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={meta.color} stopOpacity={0.14} />
              <stop offset="100%" stopColor={meta.color} stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid
            stroke="#2B3441"
            strokeOpacity={0.6}
            vertical={false}
            strokeDasharray="2 3"
          />
          <XAxis
            dataKey="date"
            tickFormatter={formatShortDate}
            tick={{ fill: '#738093', fontSize: 11, fontFamily: 'Geist Mono, monospace' }}
            axisLine={{ stroke: '#2B3441' }}
            tickLine={false}
            minTickGap={34}
            dy={6}
          />
          <YAxis
            tickFormatter={(v) => formatAxisVal(Number(v), meta.format, currency)}
            tick={{ fill: '#738093', fontSize: 11, fontFamily: 'Geist Mono, monospace' }}
            axisLine={false}
            tickLine={false}
            width={62}
          />
          <Tooltip
            cursor={{ stroke: '#394455', strokeWidth: 1 }}
            content={({ active, payload, label }) => {
              if (!active || !payload || payload.length === 0) return null;
              const currPoint = payload.find((p) => p.dataKey === metric);
              const prevPoint = payload.find((p) => p.dataKey === prevKey);
              const currVal = Number(currPoint?.value ?? 0);
              const prevVal = prevPoint ? Number(prevPoint.value) : null;
              const delta =
                prevVal !== null && prevVal > 0 ? ((currVal - prevVal) / prevVal) * 100 : null;
              return (
                <div className="rounded-[5px] border border-[#394455] bg-[#202733] px-3 py-2 text-[12px] shadow-md min-w-[180px]">
                  <p className="text-[11px] font-medium text-[#9AA8B8] pb-1.5 mb-1.5 border-b border-[#2B3441] font-num">
                    {formatShortDate(String(label))}
                  </p>
                  <div className="flex items-center justify-between gap-4">
                    <span className="flex items-center gap-1.5 text-[#9AA8B8]">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: meta.color }}
                      />
                      {meta.label}
                    </span>
                    <span className="font-num font-medium text-[#E6EDF5]">
                      {formatTooltipVal(currVal, meta.format, currency)}
                    </span>
                  </div>
                  {compareEnabled && prevVal !== null && (
                    <>
                      <div className="flex items-center justify-between gap-4 mt-1">
                        <span className="flex items-center gap-1.5 text-[#738093]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#738093]" />
                          Prior period
                        </span>
                        <span className="font-num text-[#9AA8B8]">
                          {formatTooltipVal(prevVal, meta.format, currency)}
                        </span>
                      </div>
                      {delta !== null && (
                        <div className="flex items-center justify-between gap-4 mt-1.5 pt-1.5 border-t border-[#2B3441] text-[11px]">
                          <span className="text-[#738093]">Change</span>
                          <span
                            className="font-num font-medium"
                            style={{
                              color:
                                delta === 0
                                  ? '#9AA8B8'
                                  : (metric === 'spend' ? delta < 0 : delta > 0)
                                    ? '#46C7A5'
                                    : '#E16F78',
                            }}
                          >
                            {delta > 0 ? '+' : ''}
                            {delta.toFixed(1)}%
                          </span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            }}
          />
          {compareEnabled && (
            <Line
              type="monotone"
              dataKey={prevKey}
              stroke="#738093"
              strokeWidth={1.35}
              strokeDasharray="4 4"
              dot={false}
              activeDot={{ r: 3, fill: '#738093', stroke: '#101319', strokeWidth: 1.5 }}
              isAnimationActive={false}
            />
          )}
          <Area
            type="monotone"
            dataKey={metric}
            stroke={meta.color}
            strokeWidth={1.75}
            fill={`url(#adscope-grad-${metric})`}
            dot={false}
            activeDot={{ r: 3.5, fill: meta.color, stroke: '#101319', strokeWidth: 1.5 }}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
