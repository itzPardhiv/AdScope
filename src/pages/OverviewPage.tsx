import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Minus } from 'lucide-react';
import type { Campaign, CampaignStatus, Channel, DateRangePreset, NavRoute, Platform, TimeSeriesPoint } from '../types';
import { v1Api } from '../lib/v1Client';
import { cx, formatDelta, formatMetricValue } from '../lib/format';
import {
  Button,
  ErrorState,
  InfoTooltip,
  PageHeader,
  Panel,
  SegmentedControl,
} from '../components/ui';
import {
  PerformanceChart,
  type ChartMetricKey,
} from '../components/charts/PerformanceChart';
import { CampaignTable, type SortColumn } from '../components/tables/CampaignTable';

function titleStatus(raw: string): CampaignStatus {
  const s = raw.toLowerCase();
  if (s === 'active') return 'Active';
  if (s === 'paused') return 'Paused';
  if (s === 'learning') return 'Learning';
  return 'Ended';
}

export function OverviewPage({
  workspaceId,
  dateRange,
  onSelectCampaign,
  onNavigate,
  onInsightsLoaded,
}: {
  workspaceId: string;
  dateRange: DateRangePreset;
  onSelectCampaign: (id: string) => void;
  onNavigate: (route: NavRoute) => void;
  onInsightsLoaded: (openCount: number) => void;
}) {
  const [compareEnabled, setCompareEnabled] = useState(true);
  const [chartMetric, setChartMetric] = useState<ChartMetricKey>('spend');
  const [sortBy, setSortBy] = useState<SortColumn>('spend');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [platformFilter, setPlatformFilter] = useState('all');

  const summaryQuery = useQuery({
    queryKey: ['v1-dashboard-summary', dateRange, platformFilter],
    queryFn: () => v1Api.getDashboardSummary(dateRange, platformFilter),
  });

  const trendsQuery = useQuery({
    queryKey: ['v1-dashboard-trends', dateRange, platformFilter],
    queryFn: () => v1Api.getDashboardTrends(dateRange, platformFilter),
  });

  const campaignsQuery = useQuery({
    queryKey: ['v1-analytics-campaigns', dateRange, platformFilter, sortBy, sortDir],
    queryFn: () =>
      v1Api.getCampaignAnalytics({
        preset: dateRange,
        platform: platformFilter,
        sortBy: sortBy === 'spend' ? 'cost' : sortBy,
        sortDir,
        page: 1,
        pageSize: 12,
      }),
  });

  const summary = summaryQuery.data;
  const currency = summary?.current.currency ?? 'USD';
  const loading = summaryQuery.isLoading || trendsQuery.isLoading;
  const error =
    (summaryQuery.error instanceof Error && summaryQuery.error.message) ||
    (trendsQuery.error instanceof Error && trendsQuery.error.message) ||
    (campaignsQuery.error instanceof Error && campaignsQuery.error.message) ||
    null;

  const kpis = useMemo(() => {
    if (!summary) return [];
    const c = summary.current;
    const p = summary.previous;
    const d = summary.deltas;
    const num = (v: string | null | undefined) => (v == null ? null : Number(v));

    return [
      {
        key: 'spend',
        label: 'Advertising Spend',
        value: Number(c.cost),
        previousValue: compareEnabled ? Number(p.cost) : null,
        deltaPct: compareEnabled ? num(d.cost) : null,
        format: 'currency' as const,
        higherIsBetter: false,
        tooltip: 'Total media spend billed across tracked campaigns in the selected window.',
      },
      {
        key: 'impressions',
        label: 'Impressions',
        value: c.impressions,
        previousValue: compareEnabled ? p.impressions : null,
        deltaPct: compareEnabled ? num(d.impressions) : null,
        format: 'number' as const,
        higherIsBetter: true,
        tooltip: 'Total ad impressions served across active campaigns.',
      },
      {
        key: 'clicks',
        label: 'Clicks',
        value: c.clicks,
        previousValue: compareEnabled ? p.clicks : null,
        deltaPct: compareEnabled ? num(d.clicks) : null,
        format: 'number' as const,
        higherIsBetter: true,
        tooltip: 'Total clicks recorded directly in daily_campaign_metrics.',
      },
      {
        key: 'ctr',
        label: 'CTR',
        value: Number(c.ctr),
        previousValue: compareEnabled ? Number(p.ctr) : null,
        deltaPct: compareEnabled ? num(d.ctr) : null,
        format: 'percent' as const,
        higherIsBetter: true,
        tooltip: 'Click-through rate: Clicks ÷ Impressions × 100.',
      },
      {
        key: 'conversions',
        label: 'Conversions',
        value: Number(c.conversions),
        previousValue: compareEnabled ? Number(p.conversions) : null,
        deltaPct: compareEnabled ? num(d.conversions) : null,
        format: 'number' as const,
        higherIsBetter: true,
        tooltip: 'Attributed conversion count summed from atomic daily records.',
      },
      {
        key: 'cpa',
        label: 'CPA',
        value: Number(c.cpa),
        previousValue: compareEnabled ? Number(p.cpa) : null,
        deltaPct: compareEnabled ? num(d.cpa) : null,
        format: 'currency' as const,
        higherIsBetter: false,
        tooltip: 'Cost per acquisition: Total Cost ÷ Conversions.',
      },
      {
        key: 'roas',
        label: 'ROAS',
        value: Number(c.roas),
        previousValue: compareEnabled ? Number(p.roas) : null,
        deltaPct: compareEnabled ? num(d.roas) : null,
        format: 'ratio' as const,
        higherIsBetter: true,
        tooltip: 'Return on ad spend: Conversion Value ÷ Cost.',
      },
    ];
  }, [summary, compareEnabled]);

  const timeSeries: TimeSeriesPoint[] = useMemo(() => {
    if (!trendsQuery.data) return [];
    return trendsQuery.data.points.map((pt) => ({
      date: pt.date,
      spend: Number(pt.cost),
      revenue: Number(pt.conversion_value),
      impressions: pt.impressions,
      clicks: pt.clicks,
      conversions: Number(pt.conversions),
      ctr: Number(pt.ctr),
      cpc: Number(pt.cpc),
      cpa: Number(pt.cpa),
      roas: Number(pt.roas),
    }));
  }, [trendsQuery.data]);

  const campaigns: Campaign[] = useMemo(() => {
    if (!campaignsQuery.data) return [];
    return campaignsQuery.data.items.map((row) => ({
      id: row.campaign_id,
      workspaceId,
      name: row.name,
      platform: row.platform as Platform,
      channel: row.campaign_type as Channel,
      status: titleStatus(row.status),
      objective: row.objective,
      dailyBudget: Number(row.budget),
      owner: row.data_source,
      startDate: campaignsQuery.data.start_date,
      metrics: {
        spend: Number(row.metrics.cost),
        impressions: row.metrics.impressions,
        clicks: row.metrics.clicks,
        ctr: Number(row.metrics.ctr),
        cpc: Number(row.metrics.cpc),
        conversions: Number(row.metrics.conversions),
        revenue: Number(row.metrics.conversion_value),
        cpa: Number(row.metrics.cpa),
        roas: Number(row.metrics.roas),
      },
      previousMetrics: {
        spend: 0,
        impressions: 0,
        clicks: 0,
        ctr: 0,
        cpc: 0,
        conversions: 0,
        revenue: 0,
        cpa: 0,
        roas: 0,
      },
      deltaPct: { spend: 0, roas: 0, cpa: 0, ctr: 0 },
    }));
  }, [campaignsQuery.data, workspaceId]);

  const platforms = ['Google Ads', 'Meta Ads', 'LinkedIn Ads', 'TikTok Ads', 'Microsoft Ads'];

  function handleSort(col: SortColumn) {
    if (sortBy === col) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      setSortDir(col === 'name' || col === 'platform' || col === 'status' ? 'asc' : 'desc');
    }
  }

  function retryAll() {
    summaryQuery.refetch();
    trendsQuery.refetch();
    campaignsQuery.refetch();
  }

  void onInsightsLoaded;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={
          summary
            ? `${summary.data_source_label} · ${summary.start_date} – ${summary.end_date}`
            : 'Performance Summary'
        }
        title="Overview"
        description={
          compareEnabled && summary
            ? `Cross-channel metrics calculated live by FastAPI (/api/v1) vs. ${summary.previous_start_date} – ${summary.previous_end_date}.`
            : 'Consolidated cross-channel spend, conversion efficiency, and campaign pacing.'
        }
        actions={
          <>
            <button
              type="button"
              onClick={() => setCompareEnabled((v) => !v)}
              aria-pressed={compareEnabled}
              className={cx(
                'inline-flex h-8 items-center gap-2 rounded-[4px] border px-3 text-[12px] font-medium transition-colors cursor-pointer',
                compareEnabled
                  ? 'border-[#7EA9E8]/45 bg-[#7EA9E8]/10 text-[#E6EDF5]'
                  : 'border-[#2B3441] bg-[#191F28] text-[#9AA8B8] hover:text-[#E6EDF5]',
              )}
            >
              <span
                className={cx(
                  'h-1.5 w-1.5 rounded-full',
                  compareEnabled ? 'bg-[#7EA9E8]' : 'bg-[#738093]',
                )}
              />
              Compare prior period
            </button>
            <Button size="md" onClick={() => onNavigate('reports')}>
              Export summary
            </Button>
          </>
        }
      />

      {error && <ErrorState message={error} onRetry={retryAll} />}

      {/* KPI Strip — single disciplined surface divided by hairlines */}
      <Panel className="overflow-hidden">
        {loading && !summary ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 divide-y sm:divide-y-0 sm:divide-x divide-[#2B3441]">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="p-3.5 space-y-2.5">
                <div className="skeleton h-3 w-20" />
                <div className="skeleton h-6 w-24" />
                <div className="skeleton h-3 w-16" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7">
            {kpis.map((kpi, idx) => {
              const delta = kpi.deltaPct;
              const isPositiveMove =
                delta !== null &&
                delta !== 0 &&
                (kpi.higherIsBetter ? delta > 0 : delta < 0);
              const isNeutral = delta === null || Math.abs(delta) < 0.05;
              const deltaColor = isNeutral
                ? 'text-[#738093]'
                : isPositiveMove
                  ? 'text-[#46C7A5]'
                  : 'text-[#E16F78]';

              return (
                <div
                  key={kpi.key}
                  className={cx(
                    'flex flex-col justify-between p-3.5 border-[#2B3441]',
                    idx > 0 && 'xl:border-l',
                    idx % 2 === 1 && 'border-l sm:border-l-0',
                    idx % 4 !== 0 && 'sm:border-l xl:border-l',
                    idx >= 2 && 'border-t sm:border-t-0',
                    idx >= 4 && 'sm:border-t xl:border-t-0',
                  )}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[11px] font-medium text-[#9AA8B8] truncate">
                      {kpi.label}
                    </span>
                    <InfoTooltip text={kpi.tooltip} />
                  </div>
                  <div className="mt-2 font-num text-[20px] font-semibold tracking-[-0.025em] text-[#E6EDF5] leading-none">
                    {formatMetricValue(
                      kpi.value,
                      kpi.format,
                      currency,
                      kpi.key === 'impressions' || kpi.key === 'clicks',
                    )}
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                    {compareEnabled && delta !== null ? (
                      <>
                        <span className={cx('inline-flex items-center gap-0.5 font-num font-medium', deltaColor)}>
                          {isNeutral ? (
                            <Minus className="h-3 w-3" />
                          ) : delta > 0 ? (
                            <ArrowUpRight className="h-3 w-3" />
                          ) : (
                            <ArrowDownRight className="h-3 w-3" />
                          )}
                          {formatDelta(delta)}
                        </span>
                        {kpi.previousValue !== null && (
                          <span className="font-num text-[#738093] truncate">
                            vs {formatMetricValue(kpi.previousValue, kpi.format, currency, true)}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-[#738093]">Current window</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Panel>

      {/* Main Analytical Row: Time-Series + Data Source / API Status Rail */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <Panel className="xl:col-span-8 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#2B3441]">
            <div>
              <h2 className="text-[13.5px] font-semibold text-[#E6EDF5]">
                Performance trend
              </h2>
              <p className="text-[11.5px] text-[#738093]">
                Daily trajectory from /api/v1/dashboard/trends
              </p>
            </div>
            <SegmentedControl<ChartMetricKey>
              ariaLabel="Chart metric"
              value={chartMetric}
              onChange={setChartMetric}
              options={[
                { value: 'spend', label: 'Spend' },
                { value: 'revenue', label: 'Revenue' },
                { value: 'conversions', label: 'Conv.' },
                { value: 'roas', label: 'ROAS' },
              ]}
            />
          </div>
          <div className="px-3 pt-4 pb-3 flex-1">
            {loading && timeSeries.length === 0 ? (
              <div className="skeleton h-[290px] w-full" />
            ) : (
              <PerformanceChart
                data={timeSeries}
                metric={chartMetric}
                compareEnabled={false}
                currency={currency}
                height={290}
              />
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#2B3441] px-4 py-2 text-[11px] text-[#738093]">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-0.5 w-3.5 rounded-full"
                style={{
                  backgroundColor:
                    chartMetric === 'revenue' || chartMetric === 'roas'
                      ? '#46C7A5'
                      : '#7EA9E8',
                }}
              />
              {summary?.data_source_label ?? 'DEMO'} data series
            </span>
            <span className="font-num">{timeSeries.length} daily points</span>
          </div>
        </Panel>

        <Panel className="xl:col-span-4 flex flex-col">
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[#2B3441]">
            <div>
              <h2 className="text-[13.5px] font-semibold text-[#E6EDF5]">
                Backend data status
              </h2>
              <p className="text-[11.5px] text-[#738093]">
                Stage 3 API & anomaly readiness
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('insights')}
              className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#7EA9E8] hover:underline cursor-pointer"
            >
              Insights
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
          <div className="flex-1 divide-y divide-[#2B3441] text-[12px]">
            <div className="p-3.5 space-y-1">
              <p className="font-medium text-[#E6EDF5]">Source tag: {summary?.data_source_label ?? '—'}</p>
              <p className="text-[#738093] leading-relaxed">
                All seeded campaigns and daily metrics are stored with explicit <code className="text-[#9AA8B8]">data_source=&quot;DEMO&quot;</code> attribution.
              </p>
            </div>
            <div className="p-3.5 space-y-1">
              <p className="font-medium text-[#E6EDF5]">Derived KPIs computed on read</p>
              <p className="text-[#738093] leading-relaxed">
                CTR, CPC, CPM, CVR, CPA, and ROAS are calculated in Decimal precision by <code className="text-[#9AA8B8]">app/analytics/metrics.py</code>.
              </p>
            </div>
            <div className="p-3.5 space-y-1">
              <p className="font-medium text-[#E6EDF5]">Anomaly scenarios seeded</p>
              <p className="text-[#738093] leading-relaxed">
                Includes intentional CPA spike, spend burst, and conversion drop windows ready for Stage 4 anomaly detection.
              </p>
            </div>
            <div className="p-3.5 flex items-center justify-between text-[#9AA8B8]">
              <span>Active campaigns tracked</span>
              <span className="font-num font-semibold text-[#E6EDF5]">
                {summary?.campaign_count ?? '—'}
              </span>
            </div>
          </div>
        </Panel>
      </div>

      {/* Campaign Performance Table */}
      <Panel className="overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#2B3441]">
          <div>
            <h2 className="text-[13.5px] font-semibold text-[#E6EDF5]">
              Campaign performance
            </h2>
            <p className="text-[11.5px] text-[#738093]">
              Live aggregated results from /api/v1/analytics/campaigns
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('campaigns')}
            className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#7EA9E8] hover:underline cursor-pointer"
          >
            All campaigns
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
        <CampaignTable
          campaigns={campaigns.slice(0, 8)}
          currency={currency}
          onSelectCampaign={onSelectCampaign}
          sortBy={sortBy}
          sortDir={sortDir}
          onSortChange={handleSort}
          platformFilter={platformFilter}
          onPlatformFilterChange={setPlatformFilter}
          platforms={platforms}
          compact
        />
      </Panel>
    </div>
  );
}
