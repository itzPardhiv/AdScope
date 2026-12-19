import { useEffect, useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Campaign, CompareResponse, DateRangePreset } from '../types';
import { api } from '../lib/api';
import {
  formatCurrency,
  formatDelta,
  formatMetricValue,
  formatRatio,
  formatShortDate,
} from '../lib/format';
import {
  ErrorState,
  PageHeader,
  Panel,
  SegmentedControl,
  Select,
  StatusText,
} from '../components/ui';

const SERIES_COLORS = ['#7EA9E8', '#46C7A5', '#E6A85C'];

export function ComparePage({
  workspaceId,
  dateRange,
  currency,
  initialCampaignId,
}: {
  workspaceId: string;
  dateRange: DateRangePreset;
  currency: string;
  initialCampaignId?: string | null;
}) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>(
    initialCampaignId ? [initialCampaignId] : [],
  );
  const [metric, setMetric] = useState<'spend' | 'revenue' | 'roas' | 'conversions'>('roas');
  const [data, setData] = useState<CompareResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getCampaigns({ workspaceId, dateRange, pageSize: 50, sortBy: 'spend', sortDir: 'desc' })
      .then((res) => {
        setCampaigns(res.items);
        setSelectedIds((prev) => {
          const valid = prev.filter((id) => res.items.some((c) => c.id === id));
          if (valid.length >= 2) return valid;
          if (valid.length === 1) {
            const other = res.items.find((c) => c.id !== valid[0]);
            return other ? [valid[0], other.id] : valid;
          }
          return res.items.slice(0, 2).map((c) => c.id);
        });
      })
      .catch(() => {});
  }, [workspaceId, dateRange]);

  useEffect(() => {
    if (selectedIds.length === 0) return;
    setError(null);
    api
      .getCompare(workspaceId, dateRange, selectedIds)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load comparison'));
  }, [workspaceId, dateRange, selectedIds]);

  const mergedSeries = useMemo(() => {
    if (!data || data.entities.length === 0) return [];
    const dates = data.entities[0].timeSeries.map((p) => p.date);
    return dates.map((date, idx) => {
      const row: Record<string, string | number> = { date };
      data.entities.forEach((ent, eIdx) => {
        row[`s${eIdx}`] = ent.timeSeries[idx]?.[metric] ?? 0;
      });
      return row;
    });
  }, [data, metric]);

  function updateSlot(index: number, newId: string) {
    setSelectedIds((prev) => {
      const next = [...prev];
      next[index] = newId;
      return next;
    });
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Side-by-Side Benchmarking"
        title="Compare"
        description="Evaluate campaigns on identical scales with direct absolute and percentage deltas."
      />

      {error && <ErrorState message={error} />}

      {/* Selector Bar */}
      <Panel className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[0, 1].map((slot) => (
            <div key={slot} className="space-y-1.5">
              <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.05em] text-[#738093]">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: SERIES_COLORS[slot] }}
                />
                Campaign {slot === 0 ? 'A (Baseline)' : 'B (Comparison)'}
              </div>
              <Select
                aria-label={`Select campaign ${slot === 0 ? 'A' : 'B'}`}
                value={selectedIds[slot] ?? ''}
                onChange={(e) => updateSlot(slot, e.target.value)}
                className="w-full"
              >
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.platform})
                  </option>
                ))}
              </Select>
            </div>
          ))}
        </div>
      </Panel>

      {/* Overlaid Time-Series */}
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#2B3441]">
          <div className="flex flex-wrap items-center gap-4">
            <h2 className="text-[13.5px] font-semibold text-[#E6EDF5]">Trend overlay</h2>
            <div className="hidden sm:flex items-center gap-3 text-[11.5px] text-[#9AA8B8]">
              {data?.entities.map((ent, idx) => (
                <span key={ent.id} className="inline-flex items-center gap-1.5">
                  <span
                    className="h-0.5 w-3 rounded-full"
                    style={{ backgroundColor: SERIES_COLORS[idx] }}
                  />
                  <span className="max-w-[180px] truncate">{ent.name}</span>
                </span>
              ))}
            </div>
          </div>
          <SegmentedControl
            ariaLabel="Comparison chart metric"
            value={metric}
            onChange={setMetric}
            options={[
              { value: 'roas', label: 'ROAS' },
              { value: 'spend', label: 'Spend' },
              { value: 'revenue', label: 'Revenue' },
              { value: 'conversions', label: 'Conv.' },
            ]}
          />
        </div>
        <div className="px-3 py-4 h-[290px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={mergedSeries} margin={{ top: 10, right: 16, left: 0, bottom: 4 }}>
              <CartesianGrid stroke="#2B3441" strokeOpacity={0.6} vertical={false} strokeDasharray="2 3" />
              <XAxis
                dataKey="date"
                tickFormatter={formatShortDate}
                tick={{ fill: '#738093', fontSize: 11, fontFamily: 'Geist Mono, monospace' }}
                axisLine={{ stroke: '#2B3441' }}
                tickLine={false}
                minTickGap={34}
              />
              <YAxis
                tickFormatter={(v) =>
                  metric === 'roas'
                    ? `${Number(v).toFixed(1)}x`
                    : metric === 'conversions'
                      ? String(v)
                      : formatCurrency(Number(v), currency, true)
                }
                tick={{ fill: '#738093', fontSize: 11, fontFamily: 'Geist Mono, monospace' }}
                axisLine={false}
                tickLine={false}
                width={62}
              />
              <Tooltip
                cursor={{ stroke: '#394455', strokeWidth: 1 }}
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length || !data) return null;
                  return (
                    <div className="rounded-[5px] border border-[#394455] bg-[#202733] px-3 py-2 text-[12px] min-w-[220px]">
                      <p className="font-num text-[11px] text-[#9AA8B8] border-b border-[#2B3441] pb-1 mb-1.5">
                        {formatShortDate(String(label))}
                      </p>
                      {data.entities.map((ent, idx) => {
                        const val = Number(payload[idx]?.value ?? 0);
                        return (
                          <div key={ent.id} className="flex items-center justify-between gap-4 py-0.5">
                            <span className="flex items-center gap-1.5 text-[#9AA8B8] truncate max-w-[140px]">
                              <span
                                className="h-1.5 w-1.5 rounded-full shrink-0"
                                style={{ backgroundColor: SERIES_COLORS[idx] }}
                              />
                              <span className="truncate">{ent.name}</span>
                            </span>
                            <span className="font-num font-medium text-[#E6EDF5]">
                              {metric === 'roas'
                                ? formatRatio(val)
                                : metric === 'conversions'
                                  ? val.toLocaleString()
                                  : formatCurrency(val, currency)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  );
                }}
              />
              {data?.entities.map((ent, idx) => (
                <Line
                  key={ent.id}
                  type="monotone"
                  dataKey={`s${idx}`}
                  stroke={SERIES_COLORS[idx]}
                  strokeWidth={1.75}
                  dot={false}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      {/* Delta Matrix */}
      <Panel className="overflow-hidden">
        <div className="px-4 py-3 border-b border-[#2B3441]">
          <h2 className="text-[13.5px] font-semibold text-[#E6EDF5]">Metric delta matrix</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#2B3441] bg-[#161B23]">
                <th className="h-10 px-4 text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">
                  Metric
                </th>
                {data?.entities.map((ent, idx) => (
                  <th key={ent.id} className="h-10 px-4 text-right text-[11px] font-medium text-[#E6EDF5]">
                    <div className="inline-flex items-center gap-1.5 justify-end">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: SERIES_COLORS[idx] }}
                      />
                      <span className="max-w-[180px] truncate">{ent.name}</span>
                    </div>
                    <div className="mt-0.5 flex justify-end">
                      <StatusText status={ent.status} />
                    </div>
                  </th>
                ))}
                <th className="h-10 px-4 text-right text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">
                  A vs B Delta
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2B3441]/70">
              {data?.deltas.map((row) => {
                const diffPct = row.diffPct;
                const isFavorable =
                  diffPct !== null &&
                  diffPct !== 0 &&
                  (row.higherIsBetter ? diffPct > 0 : diffPct < 0);
                const diffColor =
                  diffPct === null || Math.abs(diffPct) < 0.05
                    ? 'text-[#738093]'
                    : isFavorable
                      ? 'text-[#46C7A5]'
                      : 'text-[#E16F78]';

                return (
                  <tr key={row.key} className="h-10 hover:bg-[#202733]/50">
                    <td className="px-4 text-[12.5px] font-medium text-[#E6EDF5]">
                      {row.metric}
                    </td>
                    {row.values.map((v, i) => (
                      <td
                        key={i}
                        className="px-4 text-right font-num text-[12.5px] text-[#E6EDF5]"
                      >
                        {formatMetricValue(v, row.format, currency)}
                      </td>
                    ))}
                    <td className={`px-4 text-right font-num text-[12.5px] font-medium ${diffColor}`}>
                      {diffPct !== null ? formatDelta(diffPct) : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
