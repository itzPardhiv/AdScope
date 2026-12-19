import type { DateRangePreset } from '../types';

const V1_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export interface V1MetricBlock {
  impressions: number;
  clicks: number;
  cost: string;
  conversions: string;
  conversion_value: string;
  currency: string;
  ctr: string;
  cpc: string;
  cpm: string;
  conversion_rate: string;
  cpa: string;
  roas: string;
}

export interface V1DashboardSummary {
  start_date: string;
  end_date: string;
  previous_start_date: string;
  previous_end_date: string;
  data_source_label: string;
  campaign_count: number;
  current: V1MetricBlock;
  previous: V1MetricBlock;
  deltas: Record<string, string | null>;
}

export interface V1TrendPoint {
  date: string;
  impressions: number;
  clicks: number;
  cost: string;
  conversions: string;
  conversion_value: string;
  ctr: string;
  cpc: string;
  cpm: string;
  cpa: string;
  roas: string;
}

export interface V1TrendsResponse {
  start_date: string;
  end_date: string;
  currency: string;
  points: V1TrendPoint[];
}

export interface V1CampaignAnalyticsRow {
  campaign_id: string;
  name: string;
  platform: string;
  campaign_type: string;
  status: string;
  objective: string;
  budget: string;
  data_source: string;
  metrics: V1MetricBlock;
}

export interface V1AnalyticsCampaignsResponse {
  start_date: string;
  end_date: string;
  total: number;
  page: number;
  page_size: number;
  items: V1CampaignAnalyticsRow[];
}

export function rangeToDays(preset: DateRangePreset): number {
  if (preset === '7d') return 7;
  if (preset === '14d') return 14;
  if (preset === '90d') return 90;
  return 30;
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    let detail = `API error (${res.status})`;
    try {
      const err = (await res.json()) as { detail?: string };
      if (err.detail) detail = err.detail;
    } catch {
      // ignore
    }
    throw new Error(detail);
  }
  return (await res.json()) as T;
}

export const v1Api = {
  health: () => fetchJson<{ status: string; database: string; version: string }>(`${V1_BASE}/health`),

  getDashboardSummary: (preset: DateRangePreset, platform?: string) => {
    const qs = new URLSearchParams({ days: String(rangeToDays(preset)) });
    if (platform && platform !== 'all') qs.set('platform', platform);
    return fetchJson<V1DashboardSummary>(`${V1_BASE}/dashboard/summary?${qs.toString()}`);
  },

  getDashboardTrends: (preset: DateRangePreset, platform?: string) => {
    const qs = new URLSearchParams({ days: String(rangeToDays(preset)) });
    if (platform && platform !== 'all') qs.set('platform', platform);
    return fetchJson<V1TrendsResponse>(`${V1_BASE}/dashboard/trends?${qs.toString()}`);
  },

  getCampaignAnalytics: (params: {
    preset: DateRangePreset;
    platform?: string;
    status?: string;
    search?: string;
    sortBy?: string;
    sortDir?: 'asc' | 'desc';
    page?: number;
    pageSize?: number;
  }) => {
    const qs = new URLSearchParams({
      days: String(rangeToDays(params.preset)),
      page: String(params.page ?? 1),
      page_size: String(params.pageSize ?? 20),
      sort_by: params.sortBy ?? 'cost',
      sort_dir: params.sortDir ?? 'desc',
    });
    if (params.platform && params.platform !== 'all') qs.set('platform', params.platform);
    if (params.status && params.status !== 'all') qs.set('status', params.status.toLowerCase());
    if (params.search) qs.set('search', params.search);
    return fetchJson<V1AnalyticsCampaignsResponse>(`${V1_BASE}/analytics/campaigns?${qs.toString()}`);
  },
};
