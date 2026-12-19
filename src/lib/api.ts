import type {
  AnalyticsResponse,
  CampaignDetailResponse,
  CampaignListResponse,
  CompareResponse,
  DateRangePreset,
  ImportJob,
  InsightItem,
  IntegrationItem,
  NotificationItem,
  OverviewResponse,
  ReportItem,
  SearchResult,
  SyncHistoryItem,
  Workspace,
  WorkspaceSettings,
} from '../types';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers ?? {}) },
    ...options,
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = (await res.json()) as { error?: string };
      if (err.error) message = err.error;
    } catch {
      // ignore parse failure
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export const api = {
  getWorkspaces: () => request<{ workspaces: Workspace[] }>('/api/workspaces'),

  getOverview: (workspaceId: string, dateRange: DateRangePreset, compare: boolean) =>
    request<OverviewResponse>(
      `/api/overview?workspaceId=${encodeURIComponent(workspaceId)}&dateRange=${dateRange}&compare=${compare}`,
    ),

  getCampaigns: (params: {
    workspaceId: string;
    dateRange: DateRangePreset;
    search?: string;
    platform?: string;
    status?: string;
    channel?: string;
    sortBy?: string;
    sortDir?: 'asc' | 'desc';
    page?: number;
    pageSize?: number;
  }) => {
    const qs = new URLSearchParams({
      workspaceId: params.workspaceId,
      dateRange: params.dateRange,
      search: params.search ?? '',
      platform: params.platform ?? 'all',
      status: params.status ?? 'all',
      channel: params.channel ?? 'all',
      sortBy: params.sortBy ?? 'spend',
      sortDir: params.sortDir ?? 'desc',
      page: String(params.page ?? 1),
      pageSize: String(params.pageSize ?? 12),
    });
    return request<CampaignListResponse>(`/api/campaigns?${qs.toString()}`);
  },

  getCampaignDetail: (workspaceId: string, campaignId: string, dateRange: DateRangePreset) =>
    request<CampaignDetailResponse>(
      `/api/campaigns/${encodeURIComponent(campaignId)}?workspaceId=${encodeURIComponent(workspaceId)}&dateRange=${dateRange}`,
    ),

  getAnalytics: (
    workspaceId: string,
    dateRange: DateRangePreset,
    groupBy: 'platform' | 'channel' | 'status',
  ) =>
    request<AnalyticsResponse>(
      `/api/analytics?workspaceId=${encodeURIComponent(workspaceId)}&dateRange=${dateRange}&groupBy=${groupBy}`,
    ),

  getCompare: (workspaceId: string, dateRange: DateRangePreset, ids: string[]) =>
    request<CompareResponse>(
      `/api/compare?workspaceId=${encodeURIComponent(workspaceId)}&dateRange=${dateRange}&ids=${encodeURIComponent(ids.join(','))}`,
    ),

  getInsights: (workspaceId: string, dateRange: DateRangePreset, severity = 'all') =>
    request<{ items: InsightItem[]; total: number }>(
      `/api/insights?workspaceId=${encodeURIComponent(workspaceId)}&dateRange=${dateRange}&severity=${severity}`,
    ),

  updateInsightStatus: (id: string, status: InsightItem['status']) =>
    request<{ id: string; status: InsightItem['status'] }>(`/api/insights/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  getReports: (workspaceId: string) =>
    request<{ items: ReportItem[] }>(`/api/reports?workspaceId=${encodeURIComponent(workspaceId)}`),

  createReport: (payload: {
    workspaceId: string;
    title: string;
    type: ReportItem['type'];
    schedule: ReportItem['schedule'];
    dateRange: DateRangePreset;
    format: ReportItem['format'];
  }) =>
    request<ReportItem>('/api/reports', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteReport: (id: string) =>
    request<{ deleted: string }>(`/api/reports/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  resetDemoState: () =>
    request<{ ok: boolean }>('/api/reset-demo', { method: 'POST' }),

  getIntegrations: () =>
    request<{ integrations: IntegrationItem[]; history: SyncHistoryItem[] }>('/api/integrations'),

  syncIntegration: (id: string) =>
    request<{ integration: IntegrationItem; syncEntry: SyncHistoryItem }>(
      `/api/integrations/${encodeURIComponent(id)}/sync`,
      { method: 'POST' },
    ),

  getImports: () => request<{ jobs: ImportJob[] }>('/api/imports'),

  createImport: (payload: {
    filename: string;
    rowsTotal: number;
    rowsValid: number;
    rowsError: number;
    mapping: Record<string, string>;
  }) =>
    request<ImportJob>('/api/imports', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getSettings: (workspaceId: string) =>
    request<WorkspaceSettings>(`/api/settings?workspaceId=${encodeURIComponent(workspaceId)}`),

  updateSettings: (payload: Partial<WorkspaceSettings> & { workspaceId: string }) =>
    request<WorkspaceSettings>('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  getNotifications: () => request<{ items: NotificationItem[] }>('/api/notifications'),

  markAllNotificationsRead: () =>
    request<{ items: NotificationItem[] }>('/api/notifications/read-all', { method: 'POST' }),

  search: (workspaceId: string, q: string) =>
    request<SearchResult>(
      `/api/search?workspaceId=${encodeURIComponent(workspaceId)}&q=${encodeURIComponent(q)}`,
    ),
};
