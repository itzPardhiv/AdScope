import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  buildTimeSeries,
  computeMetrics,
  deriveInsights,
  getCampaignDetail,
  getCampaignRecords,
  getCampaigns,
  getPeriodLabels,
  getWorkspace,
  IMPORT_JOBS,
  INTEGRATIONS,
  NOTIFICATIONS,
  pctDelta,
  persistState,
  REPORTS,
  resetDemoState,
  round2,
  setInsightStatus,
  SYNC_HISTORY,
  WORKSPACE_SETTINGS_MAP,
  WORKSPACES,
} from './data.ts';
import type {
  Campaign,
  CampaignMetrics,
  DateRangePreset,
  InsightItem,
  MetricSummary,
  ReportItem,
} from '../src/types/index.ts';

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

function sendCsv(res: ServerResponse, filename: string, csv: string) {
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.end(csv);
}

async function readBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
    req.on('end', () => {
      if (chunks.length === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function parseRange(raw: string | null): DateRangePreset {
  if (raw === '7d' || raw === '14d' || raw === '30d' || raw === '90d') return raw;
  return '30d';
}

function sortCampaigns(items: Campaign[], sortBy: string, sortDir: string): Campaign[] {
  const dir = sortDir === 'asc' ? 1 : -1;
  return [...items].sort((a, b) => {
    if (sortBy === 'name') return a.name.localeCompare(b.name) * dir;
    if (sortBy === 'platform') return a.platform.localeCompare(b.platform) * dir;
    if (sortBy === 'status') return a.status.localeCompare(b.status) * dir;
    const av = a.metrics[sortBy as keyof CampaignMetrics] ?? a.metrics.spend;
    const bv = b.metrics[sortBy as keyof CampaignMetrics] ?? b.metrics.spend;
    return (Number(av) - Number(bv)) * dir;
  });
}

export async function handleApiRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const path = url.pathname;
  const method = (req.method ?? 'GET').toUpperCase();

  // CORS for standalone server mode
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  // Workspaces
  if (path === '/api/workspaces' && method === 'GET') {
    return sendJson(res, 200, { workspaces: WORKSPACES });
  }

  // Overview
  if (path === '/api/overview' && method === 'GET') {
    const workspace = getWorkspace(url.searchParams.get('workspaceId'));
    const dateRange = parseRange(url.searchParams.get('dateRange'));
    const compareEnabled = url.searchParams.get('compare') !== 'false';
    const labels = getPeriodLabels(dateRange);

    const { current, previous } = getCampaignRecords(workspace.id, dateRange);
    const currM = computeMetrics(current);
    const prevM = computeMetrics(previous);
    const timeSeries = buildTimeSeries(current, previous, compareEnabled);

    const kpis: MetricSummary[] = [
      {
        key: 'spend',
        label: 'Advertising Spend',
        value: currM.spend,
        previousValue: compareEnabled ? prevM.spend : null,
        deltaPct: compareEnabled ? pctDelta(currM.spend, prevM.spend) : null,
        format: 'currency',
        higherIsBetter: false,
        tooltip: 'Total media spend billed across all connected ad platforms in the selected window.',
      },
      {
        key: 'impressions',
        label: 'Impressions',
        value: currM.impressions,
        previousValue: compareEnabled ? prevM.impressions : null,
        deltaPct: compareEnabled ? pctDelta(currM.impressions, prevM.impressions) : null,
        format: 'number',
        higherIsBetter: true,
        tooltip: 'Total ad impressions served across active and paused campaigns.',
      },
      {
        key: 'clicks',
        label: 'Clicks',
        value: currM.clicks,
        previousValue: compareEnabled ? prevM.clicks : null,
        deltaPct: compareEnabled ? pctDelta(currM.clicks, prevM.clicks) : null,
        format: 'number',
        higherIsBetter: true,
        tooltip: 'Total link clicks recorded directly by connected ad networks.',
      },
      {
        key: 'ctr',
        label: 'CTR',
        value: currM.ctr,
        previousValue: compareEnabled ? prevM.ctr : null,
        deltaPct: compareEnabled ? pctDelta(currM.ctr, prevM.ctr) : null,
        format: 'percent',
        higherIsBetter: true,
        tooltip: 'Click-through rate: Clicks ÷ Impressions.',
      },
      {
        key: 'conversions',
        label: 'Conversions',
        value: currM.conversions,
        previousValue: compareEnabled ? prevM.conversions : null,
        deltaPct: compareEnabled ? pctDelta(currM.conversions, prevM.conversions) : null,
        format: 'number',
        higherIsBetter: true,
        tooltip: 'Attributed primary conversion events under the active attribution window.',
      },
      {
        key: 'cpa',
        label: 'CPA',
        value: currM.cpa,
        previousValue: compareEnabled ? prevM.cpa : null,
        deltaPct: compareEnabled ? pctDelta(currM.cpa, prevM.cpa) : null,
        format: 'currency',
        higherIsBetter: false,
        tooltip: 'Cost per acquisition: Total Spend ÷ Conversions.',
      },
      {
        key: 'roas',
        label: 'ROAS',
        value: currM.roas,
        previousValue: compareEnabled ? prevM.roas : null,
        deltaPct: compareEnabled ? pctDelta(currM.roas, prevM.roas) : null,
        format: 'ratio',
        higherIsBetter: true,
        tooltip: 'Return on ad spend: Attributed Revenue ÷ Total Spend.',
      },
    ];

    const campaigns = sortCampaigns(getCampaigns(workspace.id, dateRange), 'spend', 'desc');
    const insights = deriveInsights(workspace.id, dateRange);

    return sendJson(res, 200, {
      workspace,
      dateRange,
      compareEnabled,
      periodLabel: labels.current,
      previousPeriodLabel: labels.previous,
      isSyntheticDemo: workspace.isDemo,
      kpis,
      timeSeries,
      campaigns,
      insights,
      totalCampaigns: campaigns.length,
    });
  }

  // Campaigns List
  if (path === '/api/campaigns' && method === 'GET') {
    const workspace = getWorkspace(url.searchParams.get('workspaceId'));
    const dateRange = parseRange(url.searchParams.get('dateRange'));
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    const platform = url.searchParams.get('platform') ?? 'all';
    const status = url.searchParams.get('status') ?? 'all';
    const channel = url.searchParams.get('channel') ?? 'all';
    const sortBy = url.searchParams.get('sortBy') ?? 'spend';
    const sortDir = url.searchParams.get('sortDir') ?? 'desc';
    const page = Math.max(1, Number(url.searchParams.get('page') ?? '1'));
    const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get('pageSize') ?? '12')));

    const all = getCampaigns(workspace.id, dateRange);
    const filtered = all.filter((c) => {
      if (platform !== 'all' && c.platform !== platform) return false;
      if (status !== 'all' && c.status !== status) return false;
      if (channel !== 'all' && c.channel !== channel) return false;
      if (search && !`${c.name} ${c.platform} ${c.owner} ${c.channel}`.toLowerCase().includes(search)) {
        return false;
      }
      return true;
    });

    const sorted = sortCampaigns(filtered, sortBy, sortDir);
    const start = (page - 1) * pageSize;
    const items = sorted.slice(start, start + pageSize);

    return sendJson(res, 200, {
      items,
      total: sorted.length,
      page,
      pageSize,
      facets: {
        platforms: Array.from(new Set(all.map((c) => c.platform))),
        statuses: Array.from(new Set(all.map((c) => c.status))),
        channels: Array.from(new Set(all.map((c) => c.channel))),
      },
    });
  }

  // Campaign Detail
  if (path.startsWith('/api/campaigns/') && method === 'GET') {
    const campaignId = decodeURIComponent(path.replace('/api/campaigns/', ''));
    const workspace = getWorkspace(url.searchParams.get('workspaceId'));
    const dateRange = parseRange(url.searchParams.get('dateRange'));
    const detail = getCampaignDetail(workspace.id, campaignId, dateRange);
    if (!detail) return sendJson(res, 404, { error: 'Campaign not found' });
    return sendJson(res, 200, detail);
  }

  // Analytics
  if (path === '/api/analytics' && method === 'GET') {
    const workspace = getWorkspace(url.searchParams.get('workspaceId'));
    const dateRange = parseRange(url.searchParams.get('dateRange'));
    const groupByRaw = url.searchParams.get('groupBy');
    const groupBy: 'platform' | 'channel' | 'status' =
      groupByRaw === 'channel' || groupByRaw === 'status' ? groupByRaw : 'platform';

    const campaigns = getCampaigns(workspace.id, dateRange);
    const { current, previous } = getCampaignRecords(workspace.id, dateRange);
    const totalSpend = campaigns.reduce((s, c) => s + c.metrics.spend, 0);

    const groups = new Map<
      string,
      { spend: number; revenue: number; impressions: number; clicks: number; conversions: number }
    >();
    for (const c of campaigns) {
      const k = c[groupBy];
      const g = groups.get(k) ?? { spend: 0, revenue: 0, impressions: 0, clicks: 0, conversions: 0 };
      g.spend += c.metrics.spend;
      g.revenue += c.metrics.revenue;
      g.impressions += c.metrics.impressions;
      g.clicks += c.metrics.clicks;
      g.conversions += c.metrics.conversions;
      groups.set(k, g);
    }

    const breakdown = Array.from(groups.entries())
      .map(([key, g]) => ({
        key,
        spend: round2(g.spend),
        revenue: round2(g.revenue),
        impressions: g.impressions,
        clicks: g.clicks,
        conversions: g.conversions,
        ctr: g.impressions > 0 ? round2((g.clicks / g.impressions) * 100) : 0,
        cpc: g.clicks > 0 ? round2(g.spend / g.clicks) : 0,
        cpa: g.conversions > 0 ? round2(g.spend / g.conversions) : 0,
        roas: g.spend > 0 ? round2(g.revenue / g.spend) : 0,
        spendShare: totalSpend > 0 ? round2((g.spend / totalSpend) * 100) : 0,
      }))
      .sort((a, b) => b.spend - a.spend);

    const totals = computeMetrics(current);
    const funnel = [
      { stage: 'Impressions', value: totals.impressions, rateFromPrevious: null },
      {
        stage: 'Clicks',
        value: totals.clicks,
        rateFromPrevious: totals.impressions > 0 ? round2((totals.clicks / totals.impressions) * 100) : 0,
      },
      {
        stage: 'Conversions',
        value: totals.conversions,
        rateFromPrevious: totals.clicks > 0 ? round2((totals.conversions / totals.clicks) * 100) : 0,
      },
    ];

    return sendJson(res, 200, {
      dateRange,
      groupBy,
      breakdown,
      timeSeries: buildTimeSeries(current, previous, false),
      funnel,
    });
  }

  // Compare
  if (path === '/api/compare' && method === 'GET') {
    const workspace = getWorkspace(url.searchParams.get('workspaceId'));
    const dateRange = parseRange(url.searchParams.get('dateRange'));
    const idsParam = url.searchParams.get('ids') ?? '';
    const allCampaigns = sortCampaigns(getCampaigns(workspace.id, dateRange), 'spend', 'desc');
    const requestedIds = idsParam
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 3);

    const selected =
      requestedIds.length > 0
        ? allCampaigns.filter((c) => requestedIds.includes(c.id))
        : allCampaigns.slice(0, 2);

    const entities = selected.map((c) => {
      const { current, previous } = getCampaignRecords(workspace.id, dateRange, c.id);
      return {
        id: c.id,
        name: c.name,
        platform: c.platform,
        status: c.status,
        channel: c.channel,
        metrics: c.metrics,
        timeSeries: buildTimeSeries(current, previous, false),
      };
    });

    const metricDefs: {
      metric: string;
      key: keyof CampaignMetrics;
      format: 'currency' | 'number' | 'percent' | 'ratio';
      higherIsBetter: boolean;
    }[] = [
      { metric: 'Spend', key: 'spend', format: 'currency', higherIsBetter: false },
      { metric: 'Revenue', key: 'revenue', format: 'currency', higherIsBetter: true },
      { metric: 'ROAS', key: 'roas', format: 'ratio', higherIsBetter: true },
      { metric: 'Conversions', key: 'conversions', format: 'number', higherIsBetter: true },
      { metric: 'CPA', key: 'cpa', format: 'currency', higherIsBetter: false },
      { metric: 'Clicks', key: 'clicks', format: 'number', higherIsBetter: true },
      { metric: 'Impressions', key: 'impressions', format: 'number', higherIsBetter: true },
      { metric: 'CTR', key: 'ctr', format: 'percent', higherIsBetter: true },
      { metric: 'CPC', key: 'cpc', format: 'currency', higherIsBetter: false },
    ];

    const deltas = metricDefs.map((def) => {
      const values = entities.map((e) => e.metrics[def.key]);
      const diffAbsolute = values.length >= 2 ? round2(values[0] - values[1]) : null;
      const diffPct = values.length >= 2 ? pctDelta(values[0], values[1]) : null;
      return { ...def, values, diffAbsolute, diffPct };
    });

    return sendJson(res, 200, { dateRange, entities, deltas });
  }

  // Insights
  if (path === '/api/insights' && method === 'GET') {
    const workspace = getWorkspace(url.searchParams.get('workspaceId'));
    const dateRange = parseRange(url.searchParams.get('dateRange'));
    const severity = url.searchParams.get('severity') ?? 'all';
    const all = deriveInsights(workspace.id, dateRange);
    const items = severity === 'all' ? all : all.filter((i) => i.severity === severity);
    return sendJson(res, 200, { items, total: all.length });
  }

  if (path.startsWith('/api/insights/') && method === 'PATCH') {
    const id = decodeURIComponent(path.replace('/api/insights/', ''));
    const body = await readBody(req);
    const status = body.status as InsightItem['status'];
    if (status === 'open' || status === 'acknowledged' || status === 'resolved') {
      setInsightStatus(id, status);
      return sendJson(res, 200, { id, status });
    }
    return sendJson(res, 400, { error: 'Invalid status' });
  }

  // Reports
  if (path === '/api/reports' && method === 'GET') {
    const workspace = getWorkspace(url.searchParams.get('workspaceId'));
    return sendJson(res, 200, { items: REPORTS.filter((r) => r.workspaceId === workspace.id) });
  }

  if (path === '/api/reports' && method === 'POST') {
    const body = await readBody(req);
    const workspace = getWorkspace(String(body.workspaceId ?? ''));
    const newReport: ReportItem = {
      id: `rep-${Date.now()}`,
      workspaceId: workspace.id,
      title: String(body.title ?? 'Custom Performance Report').trim() || 'Custom Performance Report',
      type: (body.type as ReportItem['type']) ?? 'Executive Summary',
      schedule: (body.schedule as ReportItem['schedule']) ?? 'One-time',
      dateRange: parseRange(String(body.dateRange ?? '30d')),
      format: (body.format as ReportItem['format']) ?? 'CSV',
      createdAt: new Date().toISOString(),
      createdBy: 'Current User',
      rowCount: getCampaigns(workspace.id, parseRange(String(body.dateRange ?? '30d'))).length,
      status: body.schedule && body.schedule !== 'One-time' ? 'Scheduled' : 'Ready',
    };
    REPORTS.unshift(newReport);
    persistState();
    return sendJson(res, 201, newReport);
  }

  if (path.startsWith('/api/reports/') && !path.endsWith('/export') && method === 'DELETE') {
    const id = decodeURIComponent(path.replace('/api/reports/', ''));
    const idx = REPORTS.findIndex((r) => r.id === id);
    if (idx === -1) return sendJson(res, 404, { error: 'Report not found' });
    REPORTS.splice(idx, 1);
    persistState();
    return sendJson(res, 200, { deleted: id });
  }

  if (path.startsWith('/api/reports/') && path.endsWith('/export') && method === 'GET') {
    const workspace = getWorkspace(url.searchParams.get('workspaceId'));
    const dateRange = parseRange(url.searchParams.get('dateRange'));
    const campaigns = getCampaigns(workspace.id, dateRange);
    const header = 'Campaign,Platform,Channel,Status,Spend,Impressions,Clicks,CTR%,CPC,Conversions,Revenue,CPA,ROAS';
    const rows = campaigns.map(
      (c) =>
        `"${c.name.replace(/"/g, '""')}",${c.platform},${c.channel},${c.status},${c.metrics.spend},${c.metrics.impressions},${c.metrics.clicks},${c.metrics.ctr},${c.metrics.cpc},${c.metrics.conversions},${c.metrics.revenue},${c.metrics.cpa},${c.metrics.roas}`,
    );
    return sendCsv(res, `adscope-${workspace.id}-${dateRange}.csv`, [header, ...rows].join('\n'));
  }

  // Integrations & Sync
  if (path === '/api/integrations' && method === 'GET') {
    return sendJson(res, 200, { integrations: INTEGRATIONS, history: SYNC_HISTORY });
  }

  if (path.startsWith('/api/integrations/') && path.endsWith('/sync') && method === 'POST') {
    const id = decodeURIComponent(path.replace('/api/integrations/', '').replace('/sync', ''));
    const item = INTEGRATIONS.find((i) => i.id === id);
    if (!item) return sendJson(res, 404, { error: 'Integration not found' });
    const now = new Date().toISOString();
    const added = 180 + Math.floor(Math.random() * 420);
    item.lastSyncAt = now;
    item.recordsSynced += added;
    if (item.status === 'Needs Attention') {
      item.status = 'Connected';
      item.errorMessage = undefined;
    }
    const syncEntry = {
      id: `syn-${Date.now()}`,
      integrationId: item.id,
      integrationName: item.name,
      startedAt: now,
      durationSec: 11 + Math.floor(Math.random() * 14),
      recordsProcessed: added,
      status: 'Succeeded' as const,
      message: `Manual sync completed (${added} records updated).`,
    };
    SYNC_HISTORY.unshift(syncEntry);
    persistState();
    return sendJson(res, 200, { integration: item, syncEntry });
  }

  // Data Imports
  if (path === '/api/imports' && method === 'GET') {
    return sendJson(res, 200, { jobs: IMPORT_JOBS });
  }

  if (path === '/api/imports' && method === 'POST') {
    const body = await readBody(req);
    const filename = String(body.filename ?? 'upload.csv');
    const rowsTotal = Number(body.rowsTotal ?? 0);
    const rowsValid = Number(body.rowsValid ?? 0);
    const rowsError = Number(body.rowsError ?? 0);
    const mapping = (body.mapping as Record<string, string>) ?? {};
    const job = {
      id: `imp-${Date.now()}`,
      filename,
      uploadedAt: new Date().toISOString(),
      rowsTotal,
      rowsValid,
      rowsError,
      status: (rowsError === 0
        ? 'Completed'
        : rowsValid > 0
          ? 'Completed with warnings'
          : 'Failed') as 'Completed' | 'Completed with warnings' | 'Failed',
      mapping,
    };
    IMPORT_JOBS.unshift(job);
    persistState();
    return sendJson(res, 201, job);
  }

  // Settings
  if (path === '/api/settings' && method === 'GET') {
    const workspace = getWorkspace(url.searchParams.get('workspaceId'));
    return sendJson(res, 200, WORKSPACE_SETTINGS_MAP.get(workspace.id));
  }

  if (path === '/api/settings' && method === 'PATCH') {
    const body = await readBody(req);
    const workspace = getWorkspace(String(body.workspaceId ?? ''));
    const existing = WORKSPACE_SETTINGS_MAP.get(workspace.id);
    if (!existing) return sendJson(res, 404, { error: 'Workspace not found' });
    const updated = {
      ...existing,
      attributionModel: (body.attributionModel as typeof existing.attributionModel) ?? existing.attributionModel,
      attributionWindowDays:
        (body.attributionWindowDays as typeof existing.attributionWindowDays) ?? existing.attributionWindowDays,
      targetRoas: Number(body.targetRoas ?? existing.targetRoas),
      targetCpa: Number(body.targetCpa ?? existing.targetCpa),
      monthlyBudgetCap: Number(body.monthlyBudgetCap ?? existing.monthlyBudgetCap),
      alertsEnabled: typeof body.alertsEnabled === 'boolean' ? body.alertsEnabled : existing.alertsEnabled,
      spendSpikeThresholdPct: Number(body.spendSpikeThresholdPct ?? existing.spendSpikeThresholdPct),
      cpaDegradationThresholdPct: Number(body.cpaDegradationThresholdPct ?? existing.cpaDegradationThresholdPct),
    };
    WORKSPACE_SETTINGS_MAP.set(workspace.id, updated);
    persistState();
    return sendJson(res, 200, updated);
  }

  // Notifications
  if (path === '/api/notifications' && method === 'GET') {
    return sendJson(res, 200, { items: NOTIFICATIONS });
  }

  if (path === '/api/notifications/read-all' && method === 'POST') {
    for (const n of NOTIFICATIONS) n.read = true;
    persistState();
    return sendJson(res, 200, { items: NOTIFICATIONS });
  }

  if (path === '/api/reset-demo' && method === 'POST') {
    resetDemoState();
    return sendJson(res, 200, { ok: true });
  }

  // Global Search
  if (path === '/api/search' && method === 'GET') {
    const q = (url.searchParams.get('q') ?? '').trim().toLowerCase();
    const workspace = getWorkspace(url.searchParams.get('workspaceId'));
    if (!q) {
      return sendJson(res, 200, { campaigns: [], insights: [], reports: [] });
    }
    const campaigns = getCampaigns(workspace.id, '30d')
      .filter((c) => `${c.name} ${c.platform} ${c.channel}`.toLowerCase().includes(q))
      .slice(0, 6)
      .map((c) => ({ id: c.id, name: c.name, platform: c.platform, status: c.status }));

    const insights = deriveInsights(workspace.id, '30d')
      .filter((i) => `${i.title} ${i.summary} ${i.category}`.toLowerCase().includes(q))
      .slice(0, 4)
      .map((i) => ({ id: i.id, title: i.title, severity: i.severity }));

    const reports = REPORTS.filter(
      (r) => r.workspaceId === workspace.id && `${r.title} ${r.type}`.toLowerCase().includes(q),
    )
      .slice(0, 4)
      .map((r) => ({ id: r.id, title: r.title, type: r.type }));

    return sendJson(res, 200, { campaigns, insights, reports });
  }

  return sendJson(res, 404, { error: `Unknown endpoint: ${method} ${path}` });
}
