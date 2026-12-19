import { useEffect, useState } from 'react';
import { ArrowLeft, GitCompare } from 'lucide-react';
import type { CampaignDetailResponse, DateRangePreset } from '../types';
import { api } from '../lib/api';
import {
  formatCurrency,
  formatDelta,
  formatNumber,
  formatPercent,
  formatRatio,
} from '../lib/format';
import {
  Button,
  ErrorState,
  PageHeader,
  Panel,
  SegmentedControl,
  SeverityBadge,
  StatusText,
} from '../components/ui';
import {
  PerformanceChart,
  type ChartMetricKey,
} from '../components/charts/PerformanceChart';

export function CampaignDetailPage({
  workspaceId,
  campaignId,
  dateRange,
  currency,
  onBack,
  onCompareCampaign,
}: {
  workspaceId: string;
  campaignId: string;
  dateRange: DateRangePreset;
  currency: string;
  onBack: () => void;
  onCompareCampaign: (id: string) => void;
}) {
  const [data, setData] = useState<CampaignDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metric, setMetric] = useState<ChartMetricKey>('spend');

  const load = () => {
    setLoading(true);
    setError(null);
    api
      .getCampaignDetail(workspaceId, campaignId, dateRange)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load campaign'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId, campaignId, dateRange]);

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-12 w-72" />
        <div className="skeleton h-24 w-full" />
        <div className="skeleton h-72 w-full" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to campaigns
        </Button>
        <ErrorState message={error ?? 'Campaign not found'} onRetry={load} />
      </div>
    );
  }

  const { campaign, timeSeries, adSets, insights, changeLog } = data;

  const summaryItems = [
    { label: 'Spend', value: formatCurrency(campaign.metrics.spend, currency), delta: campaign.deltaPct.spend, higherIsBetter: false },
    { label: 'Revenue', value: formatCurrency(campaign.metrics.revenue, currency), delta: null, higherIsBetter: true },
    { label: 'ROAS', value: formatRatio(campaign.metrics.roas), delta: campaign.deltaPct.roas, higherIsBetter: true },
    { label: 'Conversions', value: formatNumber(campaign.metrics.conversions), delta: null, higherIsBetter: true },
    { label: 'CPA', value: formatCurrency(campaign.metrics.cpa, currency), delta: campaign.deltaPct.cpa, higherIsBetter: false },
    { label: 'CTR', value: formatPercent(campaign.metrics.ctr), delta: campaign.deltaPct.ctr, higherIsBetter: true },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="h-3.5 w-3.5" />
          Campaigns
        </Button>
      </div>

      <PageHeader
        eyebrow={`${campaign.platform} · ${campaign.channel} · Owner: ${campaign.owner}`}
        title={campaign.name}
        description={`Objective: ${campaign.objective} · Daily budget: ${formatCurrency(campaign.dailyBudget, currency)} · Active since ${campaign.startDate}`}
        actions={
          <>
            <StatusText status={campaign.status} />
            <Button size="md" onClick={() => onCompareCampaign(campaign.id)}>
              <GitCompare className="h-3.5 w-3.5" />
              Compare
            </Button>
          </>
        }
      />

      {/* Metric Strip */}
      <Panel className="overflow-hidden">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-[#2B3441]">
          {summaryItems.map((item) => {
            const deltaColor =
              item.delta === null || item.delta === 0
                ? 'text-[#738093]'
                : (item.higherIsBetter ? item.delta > 0 : item.delta < 0)
                  ? 'text-[#46C7A5]'
                  : 'text-[#E16F78]';
            return (
              <div key={item.label} className="p-3.5">
                <p className="text-[11px] font-medium text-[#9AA8B8]">{item.label}</p>
                <p className="mt-1.5 font-num text-[18px] font-semibold text-[#E6EDF5]">
                  {item.value}
                </p>
                <p className={`mt-1 font-num text-[11px] ${deltaColor}`}>
                  {item.delta !== null ? `${formatDelta(item.delta)} vs prior` : 'Selected window'}
                </p>
              </div>
            );
          })}
        </div>
      </Panel>

      {/* Time Series Chart */}
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#2B3441]">
          <h2 className="text-[13.5px] font-semibold text-[#E6EDF5]">
            Campaign daily trajectory
          </h2>
          <SegmentedControl<ChartMetricKey>
            ariaLabel="Campaign chart metric"
            value={metric}
            onChange={setMetric}
            options={[
              { value: 'spend', label: 'Spend' },
              { value: 'revenue', label: 'Revenue' },
              { value: 'conversions', label: 'Conv.' },
              { value: 'roas', label: 'ROAS' },
            ]}
          />
        </div>
        <div className="px-3 py-4">
          <PerformanceChart
            data={timeSeries}
            metric={metric}
            compareEnabled={true}
            currency={currency}
            height={260}
          />
        </div>
      </Panel>

      {/* Ad Sets Table + Change Log / Insights */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <Panel className="xl:col-span-8 overflow-hidden">
          <div className="px-4 py-3 border-b border-[#2B3441]">
            <h2 className="text-[13.5px] font-semibold text-[#E6EDF5]">Ad sets</h2>
            <p className="text-[11.5px] text-[#738093]">Audience and creative delivery groups</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#2B3441] bg-[#161B23]">
                  <th className="h-9 px-3.5 text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">Ad set</th>
                  <th className="h-9 px-3.5 text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">Status</th>
                  <th className="h-9 px-3.5 text-right text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">Spend</th>
                  <th className="h-9 px-3.5 text-right text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">CTR</th>
                  <th className="h-9 px-3.5 text-right text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">Conv.</th>
                  <th className="h-9 px-3.5 text-right text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">CPA</th>
                  <th className="h-9 px-3.5 text-right text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">ROAS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2B3441]/70">
                {adSets.map((as) => (
                  <tr key={as.id} className="h-10 hover:bg-[#202733]/55">
                    <td className="px-3.5 text-[12.5px] font-medium text-[#E6EDF5]">{as.name}</td>
                    <td className="px-3.5"><StatusText status={as.status} /></td>
                    <td className="px-3.5 text-right font-num text-[12.5px] text-[#E6EDF5]">{formatCurrency(as.spend, currency)}</td>
                    <td className="px-3.5 text-right font-num text-[12.5px] text-[#9AA8B8]">{formatPercent(as.ctr)}</td>
                    <td className="px-3.5 text-right font-num text-[12.5px] text-[#E6EDF5]">{formatNumber(as.conversions)}</td>
                    <td className="px-3.5 text-right font-num text-[12.5px] text-[#9AA8B8]">{formatCurrency(as.cpa, currency)}</td>
                    <td className="px-3.5 text-right font-num text-[12.5px] font-medium text-[#46C7A5]">{formatRatio(as.roas)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <div className="xl:col-span-4 space-y-4">
          {insights.length > 0 && (
            <Panel className="overflow-hidden">
              <div className="px-4 py-3 border-b border-[#2B3441]">
                <h2 className="text-[13.5px] font-semibold text-[#E6EDF5]">Triggered insights</h2>
              </div>
              <div className="divide-y divide-[#2B3441]">
                {insights.map((ins) => (
                  <div key={ins.id} className="p-3.5">
                    <SeverityBadge severity={ins.severity} />
                    <p className="text-[12.5px] font-medium text-[#E6EDF5] mt-1.5">{ins.title}</p>
                    <p className="text-[11.5px] text-[#738093] mt-1">{ins.recommendation}</p>
                  </div>
                ))}
              </div>
            </Panel>
          )}

          <Panel className="overflow-hidden">
            <div className="px-4 py-3 border-b border-[#2B3441]">
              <h2 className="text-[13.5px] font-semibold text-[#E6EDF5]">Change history</h2>
            </div>
            <div className="divide-y divide-[#2B3441]">
              {changeLog.map((entry) => (
                <div key={entry.id} className="p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[12px] font-medium text-[#E6EDF5]">{entry.action}</p>
                    <span className="font-num text-[10.5px] text-[#738093]">{entry.date.slice(0, 10)}</span>
                  </div>
                  <p className="text-[11.5px] text-[#9AA8B8] mt-1">{entry.detail}</p>
                  <p className="text-[11px] text-[#738093] mt-1">{entry.actor}</p>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
