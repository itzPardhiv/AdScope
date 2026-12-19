import { useEffect, useState } from 'react';
import type { AnalyticsResponse, DateRangePreset } from '../types';
import { api } from '../lib/api';
import {
  formatCurrency,
  formatNumber,
  formatPercent,
  formatRatio,
} from '../lib/format';
import {
  ErrorState,
  PageHeader,
  Panel,
  SegmentedControl,
} from '../components/ui';
import { BreakdownChart } from '../components/charts/BreakdownChart';
import {
  PerformanceChart,
  type ChartMetricKey,
} from '../components/charts/PerformanceChart';

export function AnalyticsPage({
  workspaceId,
  dateRange,
  currency,
}: {
  workspaceId: string;
  dateRange: DateRangePreset;
  currency: string;
}) {
  const [groupBy, setGroupBy] = useState<'platform' | 'channel' | 'status'>('platform');
  const [barMetric, setBarMetric] = useState<'spend' | 'revenue' | 'roas'>('spend');
  const [lineMetric, setLineMetric] = useState<ChartMetricKey>('roas');
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    api
      .getAnalytics(workspaceId, dateRange, groupBy)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load analytics'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId, dateRange, groupBy]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Exploratory Analysis"
        title="Analytics"
        description="Segment spend, return on ad spend, and conversion efficiency across dimensions."
        actions={
          <SegmentedControl
            ariaLabel="Group breakdown by"
            value={groupBy}
            onChange={setGroupBy}
            options={[
              { value: 'platform', label: 'Platform' },
              { value: 'channel', label: 'Channel' },
              { value: 'status', label: 'Status' },
            ]}
          />
        }
      />

      {error && <ErrorState message={error} onRetry={load} />}

      {/* Top Row: Breakdown Bar + Funnel Summary */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <Panel className="xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#2B3441]">
            <div>
              <h2 className="text-[13.5px] font-semibold text-[#E6EDF5]">
                Breakdown by {groupBy}
              </h2>
              <p className="text-[11.5px] text-[#738093]">
                Consistent scale across active segments
              </p>
            </div>
            <SegmentedControl
              ariaLabel="Breakdown metric"
              value={barMetric}
              onChange={setBarMetric}
              options={[
                { value: 'spend', label: 'Spend' },
                { value: 'revenue', label: 'Revenue' },
                { value: 'roas', label: 'ROAS' },
              ]}
            />
          </div>
          <div className="p-4">
            {loading && !data ? (
              <div className="skeleton h-[240px] w-full" />
            ) : (
              <BreakdownChart
                data={data?.breakdown ?? []}
                metric={barMetric}
                currency={currency}
                height={240}
              />
            )}
          </div>
        </Panel>

        <Panel className="xl:col-span-4 flex flex-col">
          <div className="px-4 py-3 border-b border-[#2B3441]">
            <h2 className="text-[13.5px] font-semibold text-[#E6EDF5]">
              Conversion funnel
            </h2>
            <p className="text-[11.5px] text-[#738093]">
              Aggregated step-through conversion rates
            </p>
          </div>
          <div className="p-4 flex-1 flex flex-col justify-center space-y-4">
            {data?.funnel.map((step, i) => {
              const maxVal = data.funnel[0]?.value || 1;
              const widthPct =
                i === 0 ? 100 : i === 1 ? Math.max(18, (step.value / maxVal) * 100 * 14) : 14;
              return (
                <div key={step.stage}>
                  <div className="flex items-baseline justify-between mb-1.5">
                    <span className="text-[12.5px] font-medium text-[#E6EDF5]">
                      {step.stage}
                    </span>
                    <div className="flex items-baseline gap-2">
                      <span className="font-num text-[14px] font-semibold text-[#E6EDF5]">
                        {formatNumber(step.value)}
                      </span>
                      {step.rateFromPrevious !== null && (
                        <span className="font-num text-[11px] text-[#46C7A5]">
                          {formatPercent(step.rateFromPrevious)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-[2px] bg-[#101319] overflow-hidden border border-[#2B3441]">
                    <div
                      className="h-full bg-[#7EA9E8]"
                      style={{
                        width: `${Math.min(100, widthPct)}%`,
                        opacity: 1 - i * 0.2,
                      }}
                    />
                  </div>
                  {i < data.funnel.length - 1 && (
                    <p className="text-[10.5px] text-[#738093] mt-1">
                      {i === 0 ? 'Click-through conversion rate' : 'Click-to-conversion rate'}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </Panel>
      </div>

      {/* Breakdown Data Table */}
      <Panel className="overflow-hidden">
        <div className="px-4 py-3 border-b border-[#2B3441]">
          <h2 className="text-[13.5px] font-semibold text-[#E6EDF5]">
            Segment performance matrix
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#2B3441] bg-[#161B23]">
                <th className="h-9 px-3.5 text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093] capitalize">
                  {groupBy}
                </th>
                <th className="h-9 px-3.5 text-right text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">Spend</th>
                <th className="h-9 px-3.5 text-right text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">Share</th>
                <th className="h-9 px-3.5 text-right text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">Impr.</th>
                <th className="h-9 px-3.5 text-right text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">Clicks</th>
                <th className="h-9 px-3.5 text-right text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">CTR</th>
                <th className="h-9 px-3.5 text-right text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">CPC</th>
                <th className="h-9 px-3.5 text-right text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">Conv.</th>
                <th className="h-9 px-3.5 text-right text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">CPA</th>
                <th className="h-9 px-3.5 text-right text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">ROAS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2B3441]/70">
              {data?.breakdown.map((row) => (
                <tr key={row.key} className="h-10 hover:bg-[#202733]/60 transition-colors">
                  <td className="px-3.5 text-[12.5px] font-medium text-[#E6EDF5]">{row.key}</td>
                  <td className="px-3.5 text-right font-num text-[12.5px] text-[#E6EDF5]">{formatCurrency(row.spend, currency)}</td>
                  <td className="px-3.5 text-right font-num text-[12px] text-[#9AA8B8]">{formatPercent(row.spendShare, 1)}</td>
                  <td className="px-3.5 text-right font-num text-[12.5px] text-[#9AA8B8]">{formatNumber(row.impressions, true)}</td>
                  <td className="px-3.5 text-right font-num text-[12.5px] text-[#9AA8B8]">{formatNumber(row.clicks)}</td>
                  <td className="px-3.5 text-right font-num text-[12.5px] text-[#9AA8B8]">{formatPercent(row.ctr)}</td>
                  <td className="px-3.5 text-right font-num text-[12.5px] text-[#9AA8B8]">{formatCurrency(row.cpc, currency)}</td>
                  <td className="px-3.5 text-right font-num text-[12.5px] text-[#E6EDF5]">{formatNumber(row.conversions)}</td>
                  <td className="px-3.5 text-right font-num text-[12.5px] text-[#9AA8B8]">{formatCurrency(row.cpa, currency)}</td>
                  <td className="px-3.5 text-right font-num text-[12.5px] font-medium text-[#46C7A5]">{formatRatio(row.roas)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {/* Secondary Trend */}
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#2B3441]">
          <h2 className="text-[13.5px] font-semibold text-[#E6EDF5]">
            Daily efficiency trend
          </h2>
          <SegmentedControl<ChartMetricKey>
            ariaLabel="Trend metric"
            value={lineMetric}
            onChange={setLineMetric}
            options={[
              { value: 'roas', label: 'ROAS' },
              { value: 'revenue', label: 'Revenue' },
              { value: 'conversions', label: 'Conv.' },
              { value: 'spend', label: 'Spend' },
            ]}
          />
        </div>
        <div className="px-3 py-4">
          <PerformanceChart
            data={data?.timeSeries ?? []}
            metric={lineMetric}
            compareEnabled={false}
            currency={currency}
            height={230}
          />
        </div>
      </Panel>
    </div>
  );
}
