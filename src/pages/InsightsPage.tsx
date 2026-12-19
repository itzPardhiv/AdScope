import { useEffect, useState } from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import type { DateRangePreset, InsightItem } from '../types';
import { api } from '../lib/api';
import { formatRelativeTime } from '../lib/format';
import {
  Button,
  EmptyState,
  ErrorState,
  PageHeader,
  Panel,
  SegmentedControl,
  SeverityBadge,
} from '../components/ui';

export function InsightsPage({
  workspaceId,
  dateRange,
  onSelectCampaign,
  onOpenCountChange,
}: {
  workspaceId: string;
  dateRange: DateRangePreset;
  onSelectCampaign: (id: string) => void;
  onOpenCountChange: (count: number) => void;
}) {
  const [severity, setSeverity] = useState<'all' | 'critical' | 'warning' | 'positive' | 'info'>('all');
  const [items, setItems] = useState<InsightItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    api
      .getInsights(workspaceId, dateRange, severity)
      .then((res) => {
        setItems(res.items);
        if (severity === 'all') {
          onOpenCountChange(res.items.filter((i) => i.status === 'open').length);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load insights'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId, dateRange, severity]);

  async function handleStatus(id: string, status: InsightItem['status']) {
    await api.updateInsightStatus(id, status);
    setItems((prev) => {
      const next = prev.map((i) => (i.id === id ? { ...i, status } : i));
      if (severity === 'all') {
        onOpenCountChange(next.filter((i) => i.status === 'open').length);
      }
      return next;
    });
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Evidence-Backed Signals"
        title="Insights"
        description="Automated observations calculated directly from current-period vs. prior-period campaign metrics."
        actions={
          <SegmentedControl
            ariaLabel="Filter by severity"
            value={severity}
            onChange={setSeverity}
            options={[
              { value: 'all', label: 'All' },
              { value: 'critical', label: 'Critical' },
              { value: 'warning', label: 'Warning' },
              { value: 'positive', label: 'Opportunity' },
              { value: 'info', label: 'Info' },
            ]}
          />
        }
      />

      {error && <ErrorState message={error} onRetry={load} />}

      {loading && items.length === 0 ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton h-32 w-full" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Panel>
          <EmptyState
            title="No observations match this filter"
            description="Switch to All severities or widen your date range to inspect additional signals."
          />
        </Panel>
      ) : (
        <div className="space-y-3">
          {items.map((ins) => (
            <Panel key={ins.id} className="p-4">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <SeverityBadge severity={ins.severity} />
                    <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-[#738093]">
                      {ins.category}
                    </span>
                    <span className="text-[#2B3441]">·</span>
                    <span className="font-num text-[11px] text-[#9AA8B8]">
                      {ins.metricImpact}
                    </span>
                    <span className="text-[#2B3441]">·</span>
                    <span className="font-num text-[11px] text-[#738093]">
                      {formatRelativeTime(ins.detectedAt)}
                    </span>
                  </div>

                  <h2 className="text-[14.5px] font-semibold text-[#E6EDF5] leading-snug">
                    {ins.title}
                  </h2>
                  <p className="text-[12.5px] text-[#9AA8B8] leading-relaxed">
                    {ins.summary}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                    <div className="rounded-[4px] border border-[#2B3441] bg-[#101319] px-3 py-2">
                      <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#738093] mb-1">
                        Supporting evidence
                      </p>
                      <p className="text-[12px] text-[#E6EDF5] leading-relaxed">
                        {ins.evidence}
                      </p>
                    </div>
                    <div className="rounded-[4px] border border-[#2B3441] bg-[#101319] px-3 py-2">
                      <p className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#738093] mb-1">
                        Recommended investigation
                      </p>
                      <p className="text-[12px] text-[#E6EDF5] leading-relaxed">
                        {ins.recommendation}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex lg:flex-col items-center lg:items-end gap-2 shrink-0">
                  {ins.affectedCampaignIds[0] && (
                    <Button
                      size="sm"
                      onClick={() => onSelectCampaign(ins.affectedCampaignIds[0])}
                    >
                      Inspect campaign
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  {ins.status === 'open' ? (
                    <div className="flex lg:flex-col items-center lg:items-end gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleStatus(ins.id, 'acknowledged')}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Acknowledge
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleStatus(ins.id, 'resolved')}
                        className="text-[#46C7A5]"
                      >
                        Resolve
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-medium text-[#46C7A5]">
                        {ins.status === 'acknowledged' ? 'Acknowledged' : 'Resolved'}
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleStatus(ins.id, 'open')}
                      >
                        Reopen
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}
