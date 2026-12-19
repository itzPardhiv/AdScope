import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import type { Campaign } from '../../types';
import {
  cx,
  formatCurrency,
  formatNumber,
  formatPercent,
  formatRatio,
} from '../../lib/format';
import { EmptyState, Input, Select, StatusText } from '../ui';

export type SortColumn =
  | 'name'
  | 'platform'
  | 'status'
  | 'spend'
  | 'impressions'
  | 'clicks'
  | 'ctr'
  | 'cpc'
  | 'conversions'
  | 'roas';

export function CampaignTable({
  campaigns,
  currency = 'USD',
  onSelectCampaign,
  sortBy,
  sortDir,
  onSortChange,
  search,
  onSearchChange,
  platformFilter,
  onPlatformFilterChange,
  statusFilter,
  onStatusFilterChange,
  platforms,
  statuses,
  compact = false,
  pagination,
}: {
  campaigns: Campaign[];
  currency?: string;
  onSelectCampaign: (id: string) => void;
  sortBy: SortColumn;
  sortDir: 'asc' | 'desc';
  onSortChange: (col: SortColumn) => void;
  search?: string;
  onSearchChange?: (v: string) => void;
  platformFilter?: string;
  onPlatformFilterChange?: (v: string) => void;
  statusFilter?: string;
  onStatusFilterChange?: (v: string) => void;
  platforms?: string[];
  statuses?: string[];
  compact?: boolean;
  pagination?: {
    page: number;
    pageSize: number;
    total: number;
    onPageChange: (page: number) => void;
  };
}) {
  const columns: {
    key: SortColumn;
    label: string;
    align: 'left' | 'right';
    hideBelow?: string;
  }[] = [
    { key: 'name', label: 'Campaign', align: 'left' },
    { key: 'platform', label: 'Platform', align: 'left', hideBelow: 'md:table-cell' },
    { key: 'status', label: 'Status', align: 'left' },
    { key: 'spend', label: 'Spend', align: 'right' },
    { key: 'impressions', label: 'Impr.', align: 'right', hideBelow: 'lg:table-cell' },
    { key: 'clicks', label: 'Clicks', align: 'right', hideBelow: 'lg:table-cell' },
    { key: 'ctr', label: 'CTR', align: 'right', hideBelow: 'md:table-cell' },
    { key: 'cpc', label: 'CPC', align: 'right', hideBelow: 'xl:table-cell' },
    { key: 'conversions', label: 'Conv.', align: 'right', hideBelow: 'sm:table-cell' },
    { key: 'roas', label: 'ROAS', align: 'right' },
  ];

  const showToolbar =
    onSearchChange || onPlatformFilterChange || onStatusFilterChange;

  return (
    <div className="flex flex-col">
      {showToolbar && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#2B3441]">
          <div className="flex flex-wrap items-center gap-2">
            {onSearchChange && (
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#738093]" />
                <Input
                  value={search ?? ''}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Filter campaigns…"
                  aria-label="Filter campaigns"
                  className="pl-8 w-[200px] sm:w-[230px]"
                />
              </div>
            )}
            {onPlatformFilterChange && platforms && (
              <Select
                aria-label="Filter by platform"
                value={platformFilter ?? 'all'}
                onChange={(e) => onPlatformFilterChange(e.target.value)}
                className="text-[12px]"
              >
                <option value="all">All platforms</option>
                {platforms.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </Select>
            )}
            {onStatusFilterChange && statuses && (
              <Select
                aria-label="Filter by status"
                value={statusFilter ?? 'all'}
                onChange={(e) => onStatusFilterChange(e.target.value)}
                className="text-[12px]"
              >
                <option value="all">All statuses</option>
                {statuses.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            )}
          </div>
          <span className="text-[11.5px] text-[#738093] font-num">
            {pagination ? pagination.total : campaigns.length}{' '}
            {(pagination ? pagination.total : campaigns.length) === 1 ? 'campaign' : 'campaigns'}
          </span>
        </div>
      )}

      {campaigns.length === 0 ? (
        <EmptyState
          title="No matching campaigns"
          description="Try broadening your search query or resetting the platform and status filters."
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#2B3441] bg-[#161B23]">
                {columns.map((col) => {
                  const isSorted = sortBy === col.key;
                  return (
                    <th
                      key={col.key}
                      scope="col"
                      className={cx(
                        'h-9 px-3.5 text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093] whitespace-nowrap select-none',
                        col.align === 'right' && 'text-right',
                        col.hideBelow && cx('hidden', col.hideBelow),
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => onSortChange(col.key)}
                        className={cx(
                          'inline-flex items-center gap-1 hover:text-[#E6EDF5] transition-colors cursor-pointer',
                          col.align === 'right' && 'flex-row-reverse',
                          isSorted && 'text-[#E6EDF5]',
                        )}
                      >
                        <span>{col.label}</span>
                        {isSorted ? (
                          sortDir === 'asc' ? (
                            <ArrowUp className="h-3 w-3 text-[#7EA9E8]" />
                          ) : (
                            <ArrowDown className="h-3 w-3 text-[#7EA9E8]" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-35" />
                        )}
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2B3441]/70">
              {campaigns.map((c) => {
                const roasTone =
                  c.metrics.roas >= 3.2
                    ? 'text-[#46C7A5]'
                    : c.metrics.roas < 2.0
                      ? 'text-[#E16F78]'
                      : 'text-[#E6EDF5]';

                return (
                  <tr
                    key={c.id}
                    onClick={() => onSelectCampaign(c.id)}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectCampaign(c.id);
                      }
                    }}
                    className={cx(
                      'group hover:bg-[#202733]/75 transition-colors cursor-pointer focus-visible:bg-[#202733]',
                      compact ? 'h-10' : 'h-11',
                    )}
                  >
                    <td className="px-3.5 max-w-[260px]">
                      <div className="truncate text-[12.5px] font-medium text-[#E6EDF5] group-hover:text-[#7EA9E8] transition-colors">
                        {c.name}
                      </div>
                      {!compact && (
                        <div className="text-[11px] text-[#738093] truncate">
                          {c.channel} · {c.owner}
                        </div>
                      )}
                    </td>
                    <td className="hidden md:table-cell px-3.5 text-[12px] text-[#9AA8B8] whitespace-nowrap">
                      {c.platform}
                    </td>
                    <td className="px-3.5 whitespace-nowrap">
                      <StatusText status={c.status} />
                    </td>
                    <td className="px-3.5 text-right font-num text-[12.5px] text-[#E6EDF5] whitespace-nowrap">
                      {formatCurrency(c.metrics.spend, currency)}
                    </td>
                    <td className="hidden lg:table-cell px-3.5 text-right font-num text-[12.5px] text-[#9AA8B8] whitespace-nowrap">
                      {formatNumber(c.metrics.impressions, true)}
                    </td>
                    <td className="hidden lg:table-cell px-3.5 text-right font-num text-[12.5px] text-[#9AA8B8] whitespace-nowrap">
                      {formatNumber(c.metrics.clicks)}
                    </td>
                    <td className="hidden md:table-cell px-3.5 text-right font-num text-[12.5px] text-[#9AA8B8] whitespace-nowrap">
                      {formatPercent(c.metrics.ctr)}
                    </td>
                    <td className="hidden xl:table-cell px-3.5 text-right font-num text-[12.5px] text-[#9AA8B8] whitespace-nowrap">
                      {formatCurrency(c.metrics.cpc, currency)}
                    </td>
                    <td className="hidden sm:table-cell px-3.5 text-right font-num text-[12.5px] text-[#E6EDF5] whitespace-nowrap">
                      {formatNumber(c.metrics.conversions)}
                    </td>
                    <td
                      className={cx(
                        'px-3.5 text-right font-num text-[12.5px] font-medium whitespace-nowrap',
                        roasTone,
                      )}
                    >
                      {formatRatio(c.metrics.roas)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {pagination && pagination.total > pagination.pageSize && (
        <div className="flex items-center justify-between border-t border-[#2B3441] px-4 py-2.5 text-[12px] text-[#9AA8B8]">
          <span className="font-num">
            {(pagination.page - 1) * pagination.pageSize + 1}–
            {Math.min(pagination.page * pagination.pageSize, pagination.total)} of{' '}
            {pagination.total}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => pagination.onPageChange(pagination.page - 1)}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[4px] border border-[#2B3441] bg-[#202733] text-[#E6EDF5] disabled:opacity-40 cursor-pointer hover:border-[#394455]"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={pagination.page * pagination.pageSize >= pagination.total}
              onClick={() => pagination.onPageChange(pagination.page + 1)}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[4px] border border-[#2B3441] bg-[#202733] text-[#E6EDF5] disabled:opacity-40 cursor-pointer hover:border-[#394455]"
              aria-label="Next page"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
