import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCurrency, formatRatio } from '../../lib/format';

export function BreakdownChart({
  data,
  metric = 'spend',
  currency = 'USD',
  height = 240,
}: {
  data: { key: string; spend: number; revenue: number; roas: number }[];
  metric?: 'spend' | 'revenue' | 'roas';
  currency?: string;
  height?: number;
}) {
  const color = metric === 'roas' ? '#46C7A5' : '#7EA9E8';
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 20, left: 4, bottom: 4 }}>
          <CartesianGrid stroke="#2B3441" strokeOpacity={0.5} horizontal={false} strokeDasharray="2 3" />
          <XAxis
            type="number"
            tickFormatter={(v) =>
              metric === 'roas'
                ? `${Number(v).toFixed(1)}x`
                : formatCurrency(Number(v), currency, true)
            }
            tick={{ fill: '#738093', fontSize: 11, fontFamily: 'Geist Mono, monospace' }}
            axisLine={{ stroke: '#2B3441' }}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="key"
            tick={{ fill: '#9AA8B8', fontSize: 11.5 }}
            axisLine={false}
            tickLine={false}
            width={104}
          />
          <Tooltip
            cursor={{ fill: '#202733', fillOpacity: 0.6 }}
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              const val = Number(payload[0].value ?? 0);
              return (
                <div className="rounded-[4px] border border-[#394455] bg-[#202733] px-2.5 py-1.5 text-[12px]">
                  <p className="text-[#9AA8B8] text-[11px]">{label}</p>
                  <p className="font-num font-medium text-[#E6EDF5] mt-0.5">
                    {metric === 'roas'
                      ? formatRatio(val)
                      : formatCurrency(val, currency, false)}
                  </p>
                </div>
              );
            }}
          />
          <Bar
            dataKey={metric}
            fill={color}
            radius={[0, 3, 3, 0]}
            barSize={18}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
