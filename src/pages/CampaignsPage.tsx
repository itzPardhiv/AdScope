import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import type { CampaignListResponse, DateRangePreset } from '../types';
import { api } from '../lib/api';
import { Button, ErrorState, PageHeader, Panel } from '../components/ui';
import { CampaignTable, type SortColumn } from '../components/tables/CampaignTable';

export function CampaignsPage({
  workspaceId,
  dateRange,
  currency,
  onSelectCampaign,
}: {
  workspaceId: string;
  dateRange: DateRangePreset;
  currency: string;
  onSelectCampaign: (id: string) => void;
}) {
  const [data, setData] = useState<CampaignListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [platform, setPlatform] = useState('all');
  const [status, setStatus] = useState('all');
  const [sortBy, setSortBy] = useState<SortColumn>('spend');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  const load = () => {
    setLoading(true);
    setError(null);
    api
      .getCampaigns({
        workspaceId,
        dateRange,
        search,
        platform,
        status,
        sortBy,
        sortDir,
        page,
        pageSize: 10,
      })
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load campaigns'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const timer = setTimeout(load, search ? 160 : 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId, dateRange, search, platform, status, sortBy, sortDir, page]);

  function handleSort(col: SortColumn) {
    setPage(1);
    if (sortBy === col) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      setSortDir(col === 'name' || col === 'platform' || col === 'status' ? 'asc' : 'desc');
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Campaign Directory"
        title="Campaigns"
        description="Search, filter, and audit cross-platform campaigns with full metric alignment."
        actions={
          <a
            href={`/api/reports/export/export?workspaceId=${encodeURIComponent(workspaceId)}&dateRange=${dateRange}`}
            className="inline-flex"
          >
            <Button size="md">
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
          </a>
        }
      />

      {error && <ErrorState message={error} onRetry={load} />}

      <Panel className="overflow-hidden">
        {loading && !data ? (
          <div className="p-4 space-y-2.5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="skeleton h-9 w-full" />
            ))}
          </div>
        ) : (
          <CampaignTable
            campaigns={data?.items ?? []}
            currency={currency}
            onSelectCampaign={onSelectCampaign}
            sortBy={sortBy}
            sortDir={sortDir}
            onSortChange={handleSort}
            search={search}
            onSearchChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            platformFilter={platform}
            onPlatformFilterChange={(v) => {
              setPlatform(v);
              setPage(1);
            }}
            statusFilter={status}
            onStatusFilterChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
            platforms={data?.facets.platforms}
            statuses={data?.facets.statuses}
            pagination={
              data
                ? {
                    page: data.page,
                    pageSize: data.pageSize,
                    total: data.total,
                    onPageChange: setPage,
                  }
                : undefined
            }
          />
        )}
      </Panel>
    </div>
  );
}
