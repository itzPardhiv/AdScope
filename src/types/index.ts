export type NavRoute =
  | 'overview'
  | 'campaigns'
  | 'campaign-detail'
  | 'analytics'
  | 'compare'
  | 'imports'
  | 'insights'
  | 'reports'
  | 'integrations'
  | 'settings';

export type Platform = 'Google Ads' | 'Meta Ads' | 'LinkedIn Ads' | 'TikTok Ads' | 'Microsoft Ads';
export type CampaignStatus = 'Active' | 'Paused' | 'Learning' | 'Ended';
export type DateRangePreset = '7d' | '14d' | '30d' | '90d';
export type Channel = 'Search' | 'Paid Social' | 'Display' | 'Video' | 'Retargeting';

export interface Workspace {
  id: string;
  name: string;
  currency: string;
  timezone: string;
  region: string;
  isDemo: boolean;
}

export interface MetricSummary {
  key: 'spend' | 'impressions' | 'clicks' | 'ctr' | 'conversions' | 'cpa' | 'roas';
  label: string;
  value: number;
  previousValue: number | null;
  deltaPct: number | null;
  format: 'currency' | 'number' | 'percent' | 'ratio';
  higherIsBetter: boolean;
  tooltip: string;
}

export interface TimeSeriesPoint {
  date: string;
  spend: number;
  revenue: number;
  impressions: number;
  clicks: number;
  conversions: number;
  ctr: number;
  cpc: number;
  cpa: number;
  roas: number;
  previousSpend?: number;
  previousRevenue?: number;
  previousConversions?: number;
  previousRoas?: number;
}

export interface CampaignMetrics {
  spend: number;
  impressions: number;
  clicks: number;
  ctr: number;
  cpc: number;
  conversions: number;
  revenue: number;
  cpa: number;
  roas: number;
}

export interface Campaign {
  id: string;
  workspaceId: string;
  name: string;
  platform: Platform;
  channel: Channel;
  status: CampaignStatus;
  objective: string;
  dailyBudget: number;
  owner: string;
  startDate: string;
  metrics: CampaignMetrics;
  previousMetrics: CampaignMetrics;
  deltaPct: {
    spend: number;
    roas: number;
    cpa: number;
    ctr: number;
  };
}

export interface InsightItem {
  id: string;
  workspaceId: string;
  severity: 'critical' | 'warning' | 'positive' | 'info';
  category: 'Efficiency' | 'Pacing' | 'Creative' | 'Attribution' | 'Opportunity';
  title: string;
  summary: string;
  evidence: string;
  recommendation: string;
  affectedCampaignIds: string[];
  affectedCampaignNames: string[];
  detectedAt: string;
  metricImpact: string;
  status: 'open' | 'acknowledged' | 'resolved';
}

export interface OverviewResponse {
  workspace: Workspace;
  dateRange: DateRangePreset;
  compareEnabled: boolean;
  periodLabel: string;
  previousPeriodLabel: string;
  isSyntheticDemo: boolean;
  kpis: MetricSummary[];
  timeSeries: TimeSeriesPoint[];
  campaigns: Campaign[];
  insights: InsightItem[];
  totalCampaigns: number;
}

export interface CampaignListResponse {
  items: Campaign[];
  total: number;
  page: number;
  pageSize: number;
  facets: {
    platforms: Platform[];
    statuses: CampaignStatus[];
    channels: Channel[];
  };
}

export interface CampaignDetailResponse {
  campaign: Campaign;
  timeSeries: TimeSeriesPoint[];
  adSets: {
    id: string;
    name: string;
    status: CampaignStatus;
    spend: number;
    impressions: number;
    clicks: number;
    ctr: number;
    conversions: number;
    cpa: number;
    roas: number;
  }[];
  insights: InsightItem[];
  changeLog: {
    id: string;
    date: string;
    actor: string;
    action: string;
    detail: string;
  }[];
}

export interface AnalyticsResponse {
  dateRange: DateRangePreset;
  groupBy: 'platform' | 'channel' | 'status';
  breakdown: {
    key: string;
    spend: number;
    revenue: number;
    impressions: number;
    clicks: number;
    conversions: number;
    ctr: number;
    cpc: number;
    cpa: number;
    roas: number;
    spendShare: number;
  }[];
  timeSeries: TimeSeriesPoint[];
  funnel: {
    stage: string;
    value: number;
    rateFromPrevious: number | null;
  }[];
}

export interface CompareResponse {
  dateRange: DateRangePreset;
  entities: {
    id: string;
    name: string;
    platform: Platform;
    status: CampaignStatus;
    channel: Channel;
    metrics: CampaignMetrics;
    timeSeries: TimeSeriesPoint[];
  }[];
  deltas: {
    metric: string;
    key: keyof CampaignMetrics;
    format: 'currency' | 'number' | 'percent' | 'ratio';
    higherIsBetter: boolean;
    values: number[];
    diffAbsolute: number | null;
    diffPct: number | null;
  }[];
}

export interface ReportItem {
  id: string;
  workspaceId: string;
  title: string;
  type: 'Executive Summary' | 'Channel Attribution' | 'Pacing & Budget' | 'Campaign Audit';
  schedule: 'One-time' | 'Weekly (Mon 08:00)' | 'Monthly (1st)';
  dateRange: DateRangePreset;
  format: 'CSV' | 'PDF' | 'JSON';
  createdAt: string;
  createdBy: string;
  rowCount: number;
  status: 'Ready' | 'Scheduled';
}

export interface IntegrationItem {
  id: string;
  name: string;
  platform: string;
  category: 'Ad Network' | 'Analytics' | 'Warehouse';
  status: 'Connected' | 'Needs Attention' | 'Disconnected';
  accountLabel: string;
  lastSyncAt: string | null;
  nextSyncAt: string | null;
  recordsSynced: number;
  syncFrequency: string;
  errorMessage?: string;
}

export interface SyncHistoryItem {
  id: string;
  integrationId: string;
  integrationName: string;
  startedAt: string;
  durationSec: number;
  recordsProcessed: number;
  status: 'Succeeded' | 'Partial' | 'Failed';
  message: string;
}

export interface ImportJob {
  id: string;
  filename: string;
  uploadedAt: string;
  rowsTotal: number;
  rowsValid: number;
  rowsError: number;
  status: 'Completed' | 'Completed with warnings' | 'Failed';
  mapping: Record<string, string>;
}

export interface WorkspaceSettings {
  workspace: Workspace;
  attributionModel: 'Last Click' | 'Data-Driven' | 'Linear' | 'Time Decay';
  attributionWindowDays: 7 | 14 | 28 | 30;
  targetRoas: number;
  targetCpa: number;
  monthlyBudgetCap: number;
  alertsEnabled: boolean;
  spendSpikeThresholdPct: number;
  cpaDegradationThresholdPct: number;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  severity: 'warning' | 'critical' | 'info' | 'positive';
  timestamp: string;
  read: boolean;
  route: NavRoute;
}

export interface SearchResult {
  campaigns: { id: string; name: string; platform: Platform; status: CampaignStatus }[];
  insights: { id: string; title: string; severity: InsightItem['severity'] }[];
  reports: { id: string; title: string; type: ReportItem['type'] }[];
}
