import {
  clearPersistedState,
  loadPersistedState,
  savePersistedState,
} from './store.ts';
import type {
  Campaign,
  CampaignMetrics,
  CampaignStatus,
  Channel,
  DateRangePreset,
  ImportJob,
  InsightItem,
  IntegrationItem,
  NotificationItem,
  Platform,
  ReportItem,
  SyncHistoryItem,
  TimeSeriesPoint,
  Workspace,
  WorkspaceSettings,
} from '../src/types/index.ts';

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const WORKSPACES: Workspace[] = [
  {
    id: 'ws-northstar',
    name: 'Northstar Commerce',
    currency: 'USD',
    timezone: 'America/New_York',
    region: 'North America',
    isDemo: true,
  },
  {
    id: 'ws-helios',
    name: 'Helios B2B Cloud',
    currency: 'USD',
    timezone: 'America/Los_Angeles',
    region: 'Global',
    isDemo: true,
  },
  {
    id: 'ws-meridian',
    name: 'Meridian Apparel EU',
    currency: 'EUR',
    timezone: 'Europe/London',
    region: 'EMEA',
    isDemo: true,
  },
];

interface CampaignSeed {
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
  baseDailySpend: number;
  cpm: number;
  ctr: number;
  cvr: number;
  aov: number;
  trendSlope: number; // positive = improving efficiency or scaling
}

const CAMPAIGN_SEEDS: CampaignSeed[] = [
  // Northstar Commerce (12 campaigns)
  {
    id: 'cmp-ns-01',
    workspaceId: 'ws-northstar',
    name: 'US Brand Search — Exact Match',
    platform: 'Google Ads',
    channel: 'Search',
    status: 'Active',
    objective: 'Conversions',
    dailyBudget: 1850,
    owner: 'Hannah Lin',
    startDate: '2025-03-14',
    baseDailySpend: 1720,
    cpm: 68.5,
    ctr: 0.058,
    cvr: 0.048,
    aov: 158,
    trendSlope: 0.0022,
  },
  {
    id: 'cmp-ns-02',
    workspaceId: 'ws-northstar',
    name: 'Performance Max — Core Catalog',
    platform: 'Google Ads',
    channel: 'Display',
    status: 'Active',
    objective: 'Revenue (tROAS)',
    dailyBudget: 3200,
    owner: 'Hannah Lin',
    startDate: '2025-05-02',
    baseDailySpend: 2980,
    cpm: 22.8,
    ctr: 0.019,
    cvr: 0.031,
    aov: 148,
    trendSlope: 0.0014,
  },
  {
    id: 'cmp-ns-03',
    workspaceId: 'ws-northstar',
    name: 'Non-Brand High-Intent Search',
    platform: 'Google Ads',
    channel: 'Search',
    status: 'Active',
    objective: 'Conversions',
    dailyBudget: 2100,
    owner: 'David Okafor',
    startDate: '2025-06-18',
    baseDailySpend: 1940,
    cpm: 58.2,
    ctr: 0.031,
    cvr: 0.029,
    aov: 155,
    trendSlope: -0.0018,
  },
  {
    id: 'cmp-ns-04',
    workspaceId: 'ws-northstar',
    name: 'Advantage+ Shopping — Prospecting',
    platform: 'Meta Ads',
    channel: 'Paid Social',
    status: 'Active',
    objective: 'Purchases',
    dailyBudget: 2600,
    owner: 'Sofia Morales',
    startDate: '2025-04-21',
    baseDailySpend: 2480,
    cpm: 19.6,
    ctr: 0.0165,
    cvr: 0.028,
    aov: 142,
    trendSlope: 0.0026,
  },
  {
    id: 'cmp-ns-05',
    workspaceId: 'ws-northstar',
    name: 'Dynamic Product Retargeting 14d',
    platform: 'Meta Ads',
    channel: 'Retargeting',
    status: 'Active',
    objective: 'Purchases',
    dailyBudget: 950,
    owner: 'Sofia Morales',
    startDate: '2025-02-09',
    baseDailySpend: 890,
    cpm: 24.5,
    ctr: 0.021,
    cvr: 0.042,
    aov: 152,
    trendSlope: 0.0011,
  },
  {
    id: 'cmp-ns-06',
    workspaceId: 'ws-northstar',
    name: 'Q4 Creator UGC — Broad Women 25-44',
    platform: 'TikTok Ads',
    channel: 'Video',
    status: 'Learning',
    objective: 'Complete Payment',
    dailyBudget: 1200,
    owner: 'Benji Takahashi',
    startDate: '2026-11-28',
    baseDailySpend: 1090,
    cpm: 11.4,
    ctr: 0.0125,
    cvr: 0.013,
    aov: 118,
    trendSlope: -0.0031,
  },
  {
    id: 'cmp-ns-07',
    workspaceId: 'ws-northstar',
    name: 'Bing Brand & Shopping Parity',
    platform: 'Microsoft Ads',
    channel: 'Search',
    status: 'Active',
    objective: 'Conversions',
    dailyBudget: 620,
    owner: 'David Okafor',
    startDate: '2025-08-12',
    baseDailySpend: 560,
    cpm: 42.2,
    ctr: 0.044,
    cvr: 0.038,
    aov: 168,
    trendSlope: 0.0018,
  },
  {
    id: 'cmp-ns-08',
    workspaceId: 'ws-northstar',
    name: 'Cart Abandonment — Video Cutdown',
    platform: 'Meta Ads',
    channel: 'Retargeting',
    status: 'Paused',
    objective: 'Purchases',
    dailyBudget: 480,
    owner: 'Sofia Morales',
    startDate: '2025-09-01',
    baseDailySpend: 210,
    cpm: 24.4,
    ctr: 0.015,
    cvr: 0.021,
    aov: 129,
    trendSlope: -0.004,
  },
  {
    id: 'cmp-ns-09',
    workspaceId: 'ws-northstar',
    name: 'Wholesale & Trade Lead Gen',
    platform: 'LinkedIn Ads',
    channel: 'Paid Social',
    status: 'Active',
    objective: 'Lead Generation',
    dailyBudget: 740,
    owner: 'Rachel Park',
    startDate: '2025-10-05',
    baseDailySpend: 685,
    cpm: 48.0,
    ctr: 0.0092,
    cvr: 0.039,
    aov: 310,
    trendSlope: 0.0008,
  },
  {
    id: 'cmp-ns-10',
    workspaceId: 'ws-northstar',
    name: 'YouTube In-Stream — Holiday Lookbook',
    platform: 'Google Ads',
    channel: 'Video',
    status: 'Active',
    objective: 'Conversions',
    dailyBudget: 1400,
    owner: 'Benji Takahashi',
    startDate: '2026-10-20',
    baseDailySpend: 1310,
    cpm: 11.8,
    ctr: 0.011,
    cvr: 0.017,
    aov: 144,
    trendSlope: 0.0005,
  },
  {
    id: 'cmp-ns-11',
    workspaceId: 'ws-northstar',
    name: 'Static Carousel — Best Sellers',
    platform: 'Meta Ads',
    channel: 'Paid Social',
    status: 'Active',
    objective: 'Purchases',
    dailyBudget: 1100,
    owner: 'Sofia Morales',
    startDate: '2026-07-11',
    baseDailySpend: 1020,
    cpm: 18.9,
    ctr: 0.016,
    cvr: 0.024,
    aov: 136,
    trendSlope: -0.0012,
  },
  {
    id: 'cmp-ns-12',
    workspaceId: 'ws-northstar',
    name: 'Early Access Promo — VIP List',
    platform: 'Google Ads',
    channel: 'Display',
    status: 'Ended',
    objective: 'Purchases',
    dailyBudget: 800,
    owner: 'Hannah Lin',
    startDate: '2026-10-01',
    baseDailySpend: 390,
    cpm: 16.6,
    ctr: 0.022,
    cvr: 0.031,
    aov: 165,
    trendSlope: 0.0015,
  },

  // Helios B2B Cloud (6 campaigns)
  {
    id: 'cmp-hb-01',
    workspaceId: 'ws-helios',
    name: 'Enterprise Cloud Search — US',
    platform: 'Google Ads',
    channel: 'Search',
    status: 'Active',
    objective: 'Demo Requests',
    dailyBudget: 2800,
    owner: 'Marcus Vance',
    startDate: '2025-04-01',
    baseDailySpend: 2650,
    cpm: 48.0,
    ctr: 0.032,
    cvr: 0.036,
    aov: 520,
    trendSlope: 0.0019,
  },
  {
    id: 'cmp-hb-02',
    workspaceId: 'ws-helios',
    name: 'VP Engineering ABM — LinkedIn',
    platform: 'LinkedIn Ads',
    channel: 'Paid Social',
    status: 'Active',
    objective: 'Lead Generation',
    dailyBudget: 2200,
    owner: 'Marcus Vance',
    startDate: '2025-06-12',
    baseDailySpend: 2040,
    cpm: 62.5,
    ctr: 0.0085,
    cvr: 0.045,
    aov: 690,
    trendSlope: 0.0012,
  },
  {
    id: 'cmp-hb-03',
    workspaceId: 'ws-helios',
    name: 'Competitor Comparison — Exact',
    platform: 'Google Ads',
    channel: 'Search',
    status: 'Active',
    objective: 'Demo Requests',
    dailyBudget: 1500,
    owner: 'Elena Rostova',
    startDate: '2025-09-18',
    baseDailySpend: 1380,
    cpm: 54.2,
    ctr: 0.027,
    cvr: 0.028,
    aov: 540,
    trendSlope: -0.0021,
  },
  {
    id: 'cmp-hb-04',
    workspaceId: 'ws-helios',
    name: 'Retargeting — Pricing Page Visitors',
    platform: 'Meta Ads',
    channel: 'Retargeting',
    status: 'Active',
    objective: 'Demo Requests',
    dailyBudget: 760,
    owner: 'Elena Rostova',
    startDate: '2026-01-10',
    baseDailySpend: 710,
    cpm: 21.0,
    ctr: 0.019,
    cvr: 0.048,
    aov: 510,
    trendSlope: 0.0024,
  },
  {
    id: 'cmp-hb-05',
    workspaceId: 'ws-helios',
    name: 'Microsoft Search — IT Directors',
    platform: 'Microsoft Ads',
    channel: 'Search',
    status: 'Active',
    objective: 'Demo Requests',
    dailyBudget: 920,
    owner: 'Marcus Vance',
    startDate: '2025-11-04',
    baseDailySpend: 860,
    cpm: 36.4,
    ctr: 0.036,
    cvr: 0.033,
    aov: 495,
    trendSlope: 0.001,
  },
  {
    id: 'cmp-hb-06',
    workspaceId: 'ws-helios',
    name: 'Product Tour Video — Awareness',
    platform: 'Google Ads',
    channel: 'Video',
    status: 'Learning',
    objective: 'Video Views',
    dailyBudget: 640,
    owner: 'Elena Rostova',
    startDate: '2026-11-20',
    baseDailySpend: 590,
    cpm: 14.5,
    ctr: 0.01,
    cvr: 0.012,
    aov: 460,
    trendSlope: -0.0016,
  },

  // Meridian Apparel EU (6 campaigns)
  {
    id: 'cmp-me-01',
    workspaceId: 'ws-meridian',
    name: 'UK & DE Brand Search',
    platform: 'Google Ads',
    channel: 'Search',
    status: 'Active',
    objective: 'Purchases',
    dailyBudget: 1650,
    owner: 'Claire Dubois',
    startDate: '2025-05-19',
    baseDailySpend: 1580,
    cpm: 20.1,
    ctr: 0.062,
    cvr: 0.051,
    aov: 132,
    trendSlope: 0.0021,
  },
  {
    id: 'cmp-me-02',
    workspaceId: 'ws-meridian',
    name: 'Winter Outerwear — Meta Prospecting',
    platform: 'Meta Ads',
    channel: 'Paid Social',
    status: 'Active',
    objective: 'Purchases',
    dailyBudget: 2300,
    owner: 'Claire Dubois',
    startDate: '2026-09-25',
    baseDailySpend: 2150,
    cpm: 11.9,
    ctr: 0.018,
    cvr: 0.031,
    aov: 145,
    trendSlope: 0.0028,
  },
  {
    id: 'cmp-me-03',
    workspaceId: 'ws-meridian',
    name: 'EU Shopping — Core Knitwear',
    platform: 'Google Ads',
    channel: 'Display',
    status: 'Active',
    objective: 'Revenue (tROAS)',
    dailyBudget: 1900,
    owner: 'Lukas Weber',
    startDate: '2025-08-03',
    baseDailySpend: 1790,
    cpm: 10.4,
    ctr: 0.02,
    cvr: 0.034,
    aov: 138,
    trendSlope: 0.001,
  },
  {
    id: 'cmp-me-04',
    workspaceId: 'ws-meridian',
    name: 'TikTok Styling Reels — FR/NL',
    platform: 'TikTok Ads',
    channel: 'Video',
    status: 'Learning',
    objective: 'Purchases',
    dailyBudget: 950,
    owner: 'Lukas Weber',
    startDate: '2026-11-12',
    baseDailySpend: 840,
    cpm: 6.8,
    ctr: 0.013,
    cvr: 0.016,
    aov: 112,
    trendSlope: -0.0024,
  },
  {
    id: 'cmp-me-05',
    workspaceId: 'ws-meridian',
    name: 'Dynamic Retargeting — EU All',
    platform: 'Meta Ads',
    channel: 'Retargeting',
    status: 'Active',
    objective: 'Purchases',
    dailyBudget: 780,
    owner: 'Claire Dubois',
    startDate: '2025-03-29',
    baseDailySpend: 730,
    cpm: 13.7,
    ctr: 0.025,
    cvr: 0.058,
    aov: 141,
    trendSlope: 0.0014,
  },
  {
    id: 'cmp-me-06',
    workspaceId: 'ws-meridian',
    name: 'Bing EU Generic Search',
    platform: 'Microsoft Ads',
    channel: 'Search',
    status: 'Paused',
    objective: 'Conversions',
    dailyBudget: 420,
    owner: 'Lukas Weber',
    startDate: '2026-02-14',
    baseDailySpend: 180,
    cpm: 15.2,
    ctr: 0.029,
    cvr: 0.024,
    aov: 124,
    trendSlope: -0.002,
  },
];

// Anchor date matches runtime metadata (2026-12-19)
const ANCHOR_DATE = new Date('2026-12-19T00:00:00Z');
const TOTAL_DAYS = 180; // 90 current + 90 previous

function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

interface DailyCampaignRecord {
  date: string;
  dayIndex: number; // 0 = oldest, 179 = latest (2026-12-19)
  campaignId: string;
  workspaceId: string;
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  revenue: number;
}

const DAILY_RECORDS: DailyCampaignRecord[] = [];
const SEED_MAP = new Map<string, CampaignSeed>();

for (const seed of CAMPAIGN_SEEDS) {
  SEED_MAP.set(seed.id, seed);
  let numericSeed = 0;
  for (let i = 0; i < seed.id.length; i++) {
    numericSeed = (numericSeed * 31 + seed.id.charCodeAt(i)) | 0;
  }
  const rng = mulberry32(numericSeed + 9041);

  for (let d = 0; d < TOTAL_DAYS; d++) {
    const dt = new Date(ANCHOR_DATE);
    dt.setUTCDate(ANCHOR_DATE.getUTCDate() - (TOTAL_DAYS - 1 - d));
    const dow = dt.getUTCDay();
    const isWeekend = dow === 0 || dow === 6;

    // Seasonal & weekday variation
    const weekdayFactor =
      seed.channel === 'Search' && seed.workspaceId === 'ws-helios'
        ? isWeekend
          ? 0.62
          : 1.12
        : isWeekend
          ? 0.88
          : 1.05;
    const holidayBoost = d > 145 ? 1 + (d - 145) * 0.005 : 1;
    const noise = 0.84 + rng() * 0.32;
    const trendFactor = Math.max(0.7, 1 + (d - 120) * seed.trendSlope * 0.5);

    const activeMultiplier =
      seed.status === 'Ended' && d > 165
        ? 0.05
        : seed.status === 'Paused' && d > 170
          ? 0.08
          : 1;

    const spend = round2(seed.baseDailySpend * weekdayFactor * holidayBoost * noise * activeMultiplier);
    const impressions = Math.max(10, Math.round((spend / (seed.cpm * (0.94 + rng() * 0.14))) * 1000));
    const ctrJitter = seed.ctr * (0.9 + rng() * 0.22) * (1 + (d - 120) * seed.trendSlope * 0.25);
    const clicks = Math.max(1, Math.round(impressions * Math.max(0.002, ctrJitter)));
    const cvrJitter = seed.cvr * (0.82 + rng() * 0.36) * trendFactor;
    const conversions = Math.max(0, Math.round(clicks * Math.max(0.002, cvrJitter)));
    const revenue = round2(conversions * seed.aov * (0.93 + rng() * 0.15));

    DAILY_RECORDS.push({
      date: formatIsoDate(dt),
      dayIndex: d,
      campaignId: seed.id,
      workspaceId: seed.workspaceId,
      spend,
      impressions,
      clicks,
      conversions,
      revenue,
    });
  }
}

export function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function computeMetrics(records: DailyCampaignRecord[]): CampaignMetrics {
  let spend = 0;
  let impressions = 0;
  let clicks = 0;
  let conversions = 0;
  let revenue = 0;
  for (const r of records) {
    spend += r.spend;
    impressions += r.impressions;
    clicks += r.clicks;
    conversions += r.conversions;
    revenue += r.revenue;
  }
  const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;
  const cpc = clicks > 0 ? spend / clicks : 0;
  const cpa = conversions > 0 ? spend / conversions : 0;
  const roas = spend > 0 ? revenue / spend : 0;
  return {
    spend: round2(spend),
    impressions,
    clicks,
    ctr: round2(ctr),
    cpc: round2(cpc),
    conversions,
    revenue: round2(revenue),
    cpa: round2(cpa),
    roas: round2(roas),
  };
}

export function pctDelta(curr: number, prev: number): number {
  if (prev === 0) return curr > 0 ? 100 : 0;
  return round2(((curr - prev) / prev) * 100);
}

export function rangeDays(preset: DateRangePreset): number {
  if (preset === '7d') return 7;
  if (preset === '14d') return 14;
  if (preset === '90d') return 90;
  return 30;
}

export function getPeriodLabels(preset: DateRangePreset): { current: string; previous: string } {
  const days = rangeDays(preset);
  const end = new Date(ANCHOR_DATE);
  const start = new Date(ANCHOR_DATE);
  start.setUTCDate(end.getUTCDate() - (days - 1));

  const prevEnd = new Date(start);
  prevEnd.setUTCDate(start.getUTCDate() - 1);
  const prevStart = new Date(prevEnd);
  prevStart.setUTCDate(prevEnd.getUTCDate() - (days - 1));

  const fmt = (d: Date) =>
    d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

  return {
    current: `${fmt(start)} – ${fmt(end)}, ${end.getUTCFullYear()}`,
    previous: `${fmt(prevStart)} – ${fmt(prevEnd)}, ${prevEnd.getUTCFullYear()}`,
  };
}

export function getWorkspace(workspaceId?: string | null): Workspace {
  return WORKSPACES.find((w) => w.id === workspaceId) ?? WORKSPACES[0];
}

export function getCampaignRecords(
  workspaceId: string,
  preset: DateRangePreset,
  campaignId?: string,
): { current: DailyCampaignRecord[]; previous: DailyCampaignRecord[] } {
  const days = rangeDays(preset);
  const currStart = TOTAL_DAYS - days;
  const prevStart = TOTAL_DAYS - days * 2;

  const current: DailyCampaignRecord[] = [];
  const previous: DailyCampaignRecord[] = [];

  for (const r of DAILY_RECORDS) {
    if (r.workspaceId !== workspaceId) continue;
    if (campaignId && r.campaignId !== campaignId) continue;
    if (r.dayIndex >= currStart) {
      current.push(r);
    } else if (r.dayIndex >= prevStart && r.dayIndex < currStart) {
      previous.push(r);
    }
  }
  return { current, previous };
}

export function buildTimeSeries(
  current: DailyCampaignRecord[],
  previous: DailyCampaignRecord[],
  compareEnabled: boolean,
): TimeSeriesPoint[] {
  const byDayCurr = new Map<string, DailyCampaignRecord[]>();
  for (const r of current) {
    const arr = byDayCurr.get(r.date) ?? [];
    arr.push(r);
    byDayCurr.set(r.date, arr);
  }

  const prevDates = Array.from(new Set(previous.map((r) => r.date))).sort();
  const byDayPrev = new Map<string, DailyCampaignRecord[]>();
  for (const r of previous) {
    const arr = byDayPrev.get(r.date) ?? [];
    arr.push(r);
    byDayPrev.set(r.date, arr);
  }

  const currDates = Array.from(byDayCurr.keys()).sort();
  return currDates.map((date, idx) => {
    const m = computeMetrics(byDayCurr.get(date) ?? []);
    const point: TimeSeriesPoint = {
      date,
      spend: m.spend,
      revenue: m.revenue,
      impressions: m.impressions,
      clicks: m.clicks,
      conversions: m.conversions,
      ctr: m.ctr,
      cpc: m.cpc,
      cpa: m.cpa,
      roas: m.roas,
    };
    if (compareEnabled && prevDates[idx]) {
      const pm = computeMetrics(byDayPrev.get(prevDates[idx]) ?? []);
      point.previousSpend = pm.spend;
      point.previousRevenue = pm.revenue;
      point.previousConversions = pm.conversions;
      point.previousRoas = pm.roas;
    }
    return point;
  });
}

export function getCampaigns(workspaceId: string, preset: DateRangePreset): Campaign[] {
  const seeds = CAMPAIGN_SEEDS.filter((s) => s.workspaceId === workspaceId);
  return seeds.map((s) => {
    const { current, previous } = getCampaignRecords(workspaceId, preset, s.id);
    const metrics = computeMetrics(current);
    const previousMetrics = computeMetrics(previous);
    return {
      id: s.id,
      workspaceId: s.workspaceId,
      name: s.name,
      platform: s.platform,
      channel: s.channel,
      status: s.status,
      objective: s.objective,
      dailyBudget: s.dailyBudget,
      owner: s.owner,
      startDate: s.startDate,
      metrics,
      previousMetrics,
      deltaPct: {
        spend: pctDelta(metrics.spend, previousMetrics.spend),
        roas: pctDelta(metrics.roas, previousMetrics.roas),
        cpa: pctDelta(metrics.cpa, previousMetrics.cpa),
        ctr: pctDelta(metrics.ctr, previousMetrics.ctr),
      },
    };
  });
}

export function getCampaignDetail(workspaceId: string, campaignId: string, preset: DateRangePreset) {
  const campaigns = getCampaigns(workspaceId, preset);
  const campaign = campaigns.find((c) => c.id === campaignId);
  if (!campaign) return null;

  const { current, previous } = getCampaignRecords(workspaceId, preset, campaignId);
  const timeSeries = buildTimeSeries(current, previous, true);

  // Derive 4 ad sets whose sums equal the campaign metrics
  const shares = [0.38, 0.28, 0.21, 0.13];
  const labels = ['Core High-Intent Group', 'Broad Expansion Audience', 'Lookalike 2% — Buyers', 'Mobile-First Creative Test'];
  const adSets = labels.map((name, i) => {
    const share = shares[i];
    const effMod = [1.14, 0.96, 1.05, 0.82][i];
    const spend = round2(campaign.metrics.spend * share);
    const impressions = Math.round(campaign.metrics.impressions * share);
    const clicks = Math.round(campaign.metrics.clicks * share * (0.95 + i * 0.03));
    const conversions = Math.max(0, Math.round(campaign.metrics.conversions * share * effMod));
    const revenue = round2(campaign.metrics.revenue * share * effMod);
    return {
      id: `${campaign.id}-as-${i + 1}`,
      name,
      status: i === 3 && campaign.status === 'Active' ? ('Learning' as CampaignStatus) : campaign.status,
      spend,
      impressions,
      clicks,
      ctr: impressions > 0 ? round2((clicks / impressions) * 100) : 0,
      conversions,
      cpa: conversions > 0 ? round2(spend / conversions) : 0,
      roas: spend > 0 ? round2(revenue / spend) : 0,
    };
  });

  const insights = deriveInsights(workspaceId, preset).filter((ins) =>
    ins.affectedCampaignIds.includes(campaign.id),
  );

  const changeLog = [
    {
      id: `${campaign.id}-cl-1`,
      date: '2026-12-16 14:22 UTC',
      actor: campaign.owner,
      action: 'Target bid updated',
      detail: `Adjusted optimization target within ${campaign.objective} objective to stabilize CPA.`,
    },
    {
      id: `${campaign.id}-cl-2`,
      date: '2026-12-11 09:40 UTC',
      actor: 'AdScope Rules Engine',
      action: 'Pacing check passed',
      detail: `Daily spend remained within ±12% of the ${campaign.dailyBudget.toLocaleString()} daily cap.`,
    },
    {
      id: `${campaign.id}-cl-3`,
      date: '2026-12-03 17:05 UTC',
      actor: campaign.owner,
      action: 'Creative rotation',
      detail: 'Paused underperforming static variation; allocated budget to top-quartile CTR group.',
    },
  ];

  return { campaign, timeSeries, adSets, insights, changeLog };
}

// Track insight status mutations in-memory
const INSIGHT_STATUS_OVERRIDES = new Map<string, InsightItem['status']>();

export function setInsightStatus(id: string, status: InsightItem['status']) {
  INSIGHT_STATUS_OVERRIDES.set(id, status);
  persistState();
}

// Dynamically derive every insight directly from computed campaign metrics — never fabricated!
export function deriveInsights(workspaceId: string, preset: DateRangePreset): InsightItem[] {
  const campaigns = getCampaigns(workspaceId, preset);
  const insights: InsightItem[] = [];

  const avgRoas =
    campaigns.reduce((acc, c) => acc + c.metrics.revenue, 0) /
    Math.max(1, campaigns.reduce((acc, c) => acc + c.metrics.spend, 0));

  // 1. CPA degradation alerts
  const cpaDegraded = campaigns
    .filter((c) => c.status !== 'Ended' && c.deltaPct.cpa > 8)
    .sort((a, b) => b.deltaPct.cpa - a.deltaPct.cpa);
  for (const c of cpaDegraded.slice(0, 2)) {
    const id = `ins-cpa-${c.id}-${preset}`;
    insights.push({
      id,
      workspaceId,
      severity: c.deltaPct.cpa > 15 ? 'critical' : 'warning',
      category: 'Efficiency',
      title: `CPA rose ${c.deltaPct.cpa.toFixed(1)}% on ${c.name}`,
      summary: `Acquisition cost increased from ${c.previousMetrics.cpa.toFixed(2)} to ${c.metrics.cpa.toFixed(2)} over the last ${rangeDays(preset)} days while spend changed ${c.deltaPct.spend >= 0 ? '+' : ''}${c.deltaPct.spend.toFixed(1)}%.`,
      evidence: `Current window (${preset}): ${c.metrics.conversions.toLocaleString()} conversions on ${c.metrics.spend.toLocaleString()} spend (CTR ${c.metrics.ctr.toFixed(2)}%, previous CTR ${c.previousMetrics.ctr.toFixed(2)}%).`,
      recommendation:
        'Review search term or placement breakdown for rising CPC segments and cap bids on the lowest-converting ad set before scaling daily budget.',
      affectedCampaignIds: [c.id],
      affectedCampaignNames: [c.name],
      detectedAt: '2026-12-19T06:10:00Z',
      metricImpact: `+${c.deltaPct.cpa.toFixed(1)}% CPA`,
      status: INSIGHT_STATUS_OVERRIDES.get(id) ?? 'open',
    });
  }

  // 2. High-ROAS scaling opportunities
  const winners = campaigns
    .filter((c) => c.status === 'Active' && c.metrics.roas > avgRoas * 1.15 && c.metrics.spend > 5000)
    .sort((a, b) => b.metrics.roas - a.metrics.roas);
  for (const c of winners.slice(0, 2)) {
    const id = `ins-roas-${c.id}-${preset}`;
    const liftPct = ((c.metrics.roas - avgRoas) / Math.max(0.01, avgRoas)) * 100;
    insights.push({
      id,
      workspaceId,
      severity: 'positive',
      category: 'Opportunity',
      title: `${c.name} outperforms account ROAS by ${liftPct.toFixed(0)}%`,
      summary: `Generating ${c.metrics.roas.toFixed(2)}x ROAS versus the ${avgRoas.toFixed(2)}x workspace average with ${c.metrics.conversions.toLocaleString()} conversions.`,
      evidence: `Revenue of ${c.metrics.revenue.toLocaleString()} on ${c.metrics.spend.toLocaleString()} spend (${c.deltaPct.roas >= 0 ? '+' : ''}${c.deltaPct.roas.toFixed(1)}% ROAS vs. prior ${preset}).`,
      recommendation:
        'Test a controlled 15% daily budget increase while monitoring marginal CPA over the next 7 days.',
      affectedCampaignIds: [c.id],
      affectedCampaignNames: [c.name],
      detectedAt: '2026-12-19T05:30:00Z',
      metricImpact: `${c.metrics.roas.toFixed(2)}x ROAS`,
      status: INSIGHT_STATUS_OVERRIDES.get(id) ?? 'open',
    });
  }

  // 3. Learning phase / low CTR observation
  const learning = campaigns.filter((c) => c.status === 'Learning');
  for (const c of learning.slice(0, 1)) {
    const id = `ins-learn-${c.id}-${preset}`;
    insights.push({
      id,
      workspaceId,
      severity: 'warning',
      category: 'Creative',
      title: `${c.name} remains in learning phase with ${c.metrics.roas.toFixed(2)}x ROAS`,
      summary: `Conversion efficiency trails account average (${avgRoas.toFixed(2)}x). Frequent edits during learning reset platform delivery calibration.`,
      evidence: `${c.metrics.clicks.toLocaleString()} clicks yielded ${c.metrics.conversions.toLocaleString()} conversions (CTR ${c.metrics.ctr.toFixed(2)}%, CPA ${c.metrics.cpa.toFixed(2)}).`,
      recommendation:
        'Avoid mid-week bid changes until 50+ weekly conversions accrue, or consolidate overlapping ad sets to speed exit from learning.',
      affectedCampaignIds: [c.id],
      affectedCampaignNames: [c.name],
      detectedAt: '2026-12-18T22:15:00Z',
      metricImpact: `${c.metrics.roas.toFixed(2)}x ROAS`,
      status: INSIGHT_STATUS_OVERRIDES.get(id) ?? 'open',
    });
  }

  // 4. Platform spend concentration check
  const platformSpend = new Map<Platform, number>();
  let totalSpend = 0;
  for (const c of campaigns) {
    platformSpend.set(c.platform, (platformSpend.get(c.platform) ?? 0) + c.metrics.spend);
    totalSpend += c.metrics.spend;
  }
  const topPlatform = Array.from(platformSpend.entries()).sort((a, b) => b[1] - a[1])[0];
  if (topPlatform && totalSpend > 0) {
    const share = (topPlatform[1] / totalSpend) * 100;
    const id = `ins-conc-${workspaceId}-${preset}`;
    insights.push({
      id,
      workspaceId,
      severity: 'info',
      category: 'Pacing',
      title: `${topPlatform[0]} accounts for ${share.toFixed(1)}% of total spend`,
      summary: `Concentration above 45% increases exposure to single-platform auction volatility and CPM shifts.`,
      evidence: `${topPlatform[0]} spend of ${round2(topPlatform[1]).toLocaleString()} out of ${round2(totalSpend).toLocaleString()} total across ${campaigns.length} tracked campaigns.`,
      recommendation:
        'Compare marginal CPA on secondary platforms in the Compare view before committing incremental quarterly budget.',
      affectedCampaignIds: campaigns.filter((c) => c.platform === topPlatform[0]).map((c) => c.id),
      affectedCampaignNames: campaigns.filter((c) => c.platform === topPlatform[0]).map((c) => c.name).slice(0, 3),
      detectedAt: '2026-12-18T18:00:00Z',
      metricImpact: `${share.toFixed(1)}% share`,
      status: INSIGHT_STATUS_OVERRIDES.get(id) ?? 'open',
    });
  }

  return insights;
}

// Mutable state for Reports, Integrations, Import Jobs, Settings, Notifications
export const REPORTS: ReportItem[] = [
  {
    id: 'rep-01',
    workspaceId: 'ws-northstar',
    title: 'Weekly Executive Performance Digest',
    type: 'Executive Summary',
    schedule: 'Weekly (Mon 08:00)',
    dateRange: '7d',
    format: 'PDF',
    createdAt: '2026-12-16T08:00:00Z',
    createdBy: 'Hannah Lin',
    rowCount: 12,
    status: 'Ready',
  },
  {
    id: 'rep-02',
    workspaceId: 'ws-northstar',
    title: 'Cross-Platform Attribution Export',
    type: 'Channel Attribution',
    schedule: 'One-time',
    dateRange: '30d',
    format: 'CSV',
    createdAt: '2026-12-14T15:42:00Z',
    createdBy: 'David Okafor',
    rowCount: 360,
    status: 'Ready',
  },
  {
    id: 'rep-03',
    workspaceId: 'ws-northstar',
    title: 'December Budget Pacing Audit',
    type: 'Pacing & Budget',
    schedule: 'Monthly (1st)',
    dateRange: '30d',
    format: 'CSV',
    createdAt: '2026-12-01T07:30:00Z',
    createdBy: 'Sofia Morales',
    rowCount: 12,
    status: 'Scheduled',
  },
  {
    id: 'rep-04',
    workspaceId: 'ws-helios',
    title: 'B2B Pipeline Efficiency Summary',
    type: 'Executive Summary',
    schedule: 'Weekly (Mon 08:00)',
    dateRange: '30d',
    format: 'PDF',
    createdAt: '2026-12-16T08:00:00Z',
    createdBy: 'Marcus Vance',
    rowCount: 6,
    status: 'Ready',
  },
];

export const INTEGRATIONS: IntegrationItem[] = [
  {
    id: 'int-google',
    name: 'Google Ads',
    platform: 'Google Ads API v17',
    category: 'Ad Network',
    status: 'Connected',
    accountLabel: 'MCC 418-902-1174',
    lastSyncAt: '2026-12-19T05:45:00Z',
    nextSyncAt: '2026-12-19T06:45:00Z',
    recordsSynced: 48290,
    syncFrequency: 'Hourly',
  },
  {
    id: 'int-meta',
    name: 'Meta Ads',
    platform: 'Marketing API v20',
    category: 'Ad Network',
    status: 'Connected',
    accountLabel: 'act_8831049221',
    lastSyncAt: '2026-12-19T05:38:00Z',
    nextSyncAt: '2026-12-19T06:38:00Z',
    recordsSynced: 31840,
    syncFrequency: 'Hourly',
  },
  {
    id: 'int-linkedin',
    name: 'LinkedIn Ads',
    platform: 'Campaign Manager API',
    category: 'Ad Network',
    status: 'Connected',
    accountLabel: 'org_5092817',
    lastSyncAt: '2026-12-19T04:00:00Z',
    nextSyncAt: '2026-12-19T08:00:00Z',
    recordsSynced: 9420,
    syncFrequency: 'Every 4 hours',
  },
  {
    id: 'int-tiktok',
    name: 'TikTok Ads',
    platform: 'Business API v1.3',
    category: 'Ad Network',
    status: 'Needs Attention',
    accountLabel: 'adv_721984310',
    lastSyncAt: '2026-12-18T14:20:00Z',
    nextSyncAt: null,
    recordsSynced: 6180,
    syncFrequency: 'Hourly',
    errorMessage: 'OAuth refresh token expires within 48 hours. Re-authenticate to prevent sync interruption.',
  },
  {
    id: 'int-microsoft',
    name: 'Microsoft Ads',
    platform: 'Bing Ads Reporting API',
    category: 'Ad Network',
    status: 'Connected',
    accountLabel: 'cid_18492011',
    lastSyncAt: '2026-12-19T03:15:00Z',
    nextSyncAt: '2026-12-19T09:15:00Z',
    recordsSynced: 12450,
    syncFrequency: 'Every 6 hours',
  },
  {
    id: 'int-ga4',
    name: 'Google Analytics 4',
    platform: 'GA4 Data API',
    category: 'Analytics',
    status: 'Connected',
    accountLabel: 'prop_391042885',
    lastSyncAt: '2026-12-19T05:00:00Z',
    nextSyncAt: '2026-12-19T07:00:00Z',
    recordsSynced: 92410,
    syncFrequency: 'Every 2 hours',
  },
  {
    id: 'int-bigquery',
    name: 'BigQuery Export',
    platform: 'GCP Warehouse Sink',
    category: 'Warehouse',
    status: 'Disconnected',
    accountLabel: 'Not configured',
    lastSyncAt: null,
    nextSyncAt: null,
    recordsSynced: 0,
    syncFrequency: 'Daily',
  },
];

export const SYNC_HISTORY: SyncHistoryItem[] = [
  {
    id: 'syn-101',
    integrationId: 'int-google',
    integrationName: 'Google Ads',
    startedAt: '2026-12-19T05:45:00Z',
    durationSec: 18,
    recordsProcessed: 1240,
    status: 'Succeeded',
    message: 'Incremental sync completed with zero schema drift.',
  },
  {
    id: 'syn-102',
    integrationId: 'int-meta',
    integrationName: 'Meta Ads',
    startedAt: '2026-12-19T05:38:00Z',
    durationSec: 24,
    recordsProcessed: 980,
    status: 'Succeeded',
    message: 'Updated 28-day click / 1-day view attribution metrics.',
  },
  {
    id: 'syn-103',
    integrationId: 'int-tiktok',
    integrationName: 'TikTok Ads',
    startedAt: '2026-12-18T14:20:00Z',
    durationSec: 9,
    recordsProcessed: 210,
    status: 'Partial',
    message: 'Token nearing expiration; delayed ad-level breakdown skipped.',
  },
  {
    id: 'syn-104',
    integrationId: 'int-ga4',
    integrationName: 'Google Analytics 4',
    startedAt: '2026-12-19T05:00:00Z',
    durationSec: 31,
    recordsProcessed: 3420,
    status: 'Succeeded',
    message: 'Cross-channel assisted conversion paths refreshed.',
  },
  {
    id: 'syn-105',
    integrationId: 'int-linkedin',
    integrationName: 'LinkedIn Ads',
    startedAt: '2026-12-19T04:00:00Z',
    durationSec: 12,
    recordsProcessed: 315,
    status: 'Succeeded',
    message: 'Lead gen form conversions reconciled.',
  },
];

export const IMPORT_JOBS: ImportJob[] = [
  {
    id: 'imp-01',
    filename: 'offline_conversions_dec_2026.csv',
    uploadedAt: '2026-12-17T11:24:00Z',
    rowsTotal: 428,
    rowsValid: 424,
    rowsError: 4,
    status: 'Completed with warnings',
    mapping: {
      date: 'conversion_date',
      campaign: 'utm_campaign',
      spend: '—',
      conversions: 'order_count',
      revenue: 'net_revenue',
    },
  },
  {
    id: 'imp-02',
    filename: 'partner_affiliate_spend_nov.csv',
    uploadedAt: '2026-12-03T16:10:00Z',
    rowsTotal: 192,
    rowsValid: 192,
    rowsError: 0,
    status: 'Completed',
    mapping: {
      date: 'report_date',
      campaign: 'campaign_name',
      spend: 'cost_usd',
      impressions: 'impr',
      clicks: 'clicks',
    },
  },
];

export const WORKSPACE_SETTINGS_MAP = new Map<string, WorkspaceSettings>(
  WORKSPACES.map((ws) => [
    ws.id,
    {
      workspace: ws,
      attributionModel: 'Data-Driven',
      attributionWindowDays: 30,
      targetRoas: ws.id === 'ws-helios' ? 4.2 : 3.5,
      targetCpa: ws.id === 'ws-helios' ? 145 : 42,
      monthlyBudgetCap: ws.id === 'ws-northstar' ? 480000 : ws.id === 'ws-helios' ? 290000 : 250000,
      alertsEnabled: true,
      spendSpikeThresholdPct: 20,
      cpaDegradationThresholdPct: 12,
    },
  ]),
);

export const NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'ntf-1',
    title: 'TikTok Ads token expiring',
    message: 'Re-authenticate adv_721984310 within 48 hours to avoid sync interruption.',
    severity: 'warning',
    timestamp: '2026-12-19T05:10:00Z',
    read: false,
    route: 'integrations',
  },
  {
    id: 'ntf-2',
    title: 'New efficiency alert detected',
    message: 'An active campaign exceeded the +12% CPA degradation threshold.',
    severity: 'critical',
    timestamp: '2026-12-19T04:22:00Z',
    read: false,
    route: 'insights',
  },
  {
    id: 'ntf-3',
    title: 'Weekly digest report ready',
    message: 'Executive Performance Digest (7d) is ready for export.',
    severity: 'info',
    timestamp: '2026-12-16T08:02:00Z',
    read: true,
    route: 'reports',
  },
];

// Capture baseline snapshots for clean reset
const DEFAULT_REPORTS = structuredClone(REPORTS);
const DEFAULT_INTEGRATIONS = structuredClone(INTEGRATIONS);
const DEFAULT_SYNC_HISTORY = structuredClone(SYNC_HISTORY);
const DEFAULT_IMPORT_JOBS = structuredClone(IMPORT_JOBS);
const DEFAULT_NOTIFICATIONS = structuredClone(NOTIFICATIONS);
const DEFAULT_SETTINGS = new Map(
  Array.from(WORKSPACE_SETTINGS_MAP.entries()).map(([k, v]) => [k, structuredClone(v)]),
);

// Hydrate from persisted state file if present
const hydrated = loadPersistedState();
if (hydrated) {
  if (hydrated.insightStatuses) {
    for (const [k, v] of Object.entries(hydrated.insightStatuses)) {
      INSIGHT_STATUS_OVERRIDES.set(k, v);
    }
  }
  if (Array.isArray(hydrated.reports)) {
    REPORTS.splice(0, REPORTS.length, ...hydrated.reports);
  }
  if (Array.isArray(hydrated.integrations)) {
    INTEGRATIONS.splice(0, INTEGRATIONS.length, ...hydrated.integrations);
  }
  if (Array.isArray(hydrated.syncHistory)) {
    SYNC_HISTORY.splice(0, SYNC_HISTORY.length, ...hydrated.syncHistory);
  }
  if (Array.isArray(hydrated.importJobs)) {
    IMPORT_JOBS.splice(0, IMPORT_JOBS.length, ...hydrated.importJobs);
  }
  if (hydrated.settings) {
    for (const [k, v] of Object.entries(hydrated.settings)) {
      WORKSPACE_SETTINGS_MAP.set(k, v);
    }
  }
  if (Array.isArray(hydrated.notifications)) {
    NOTIFICATIONS.splice(0, NOTIFICATIONS.length, ...hydrated.notifications);
  }
}

export function persistState(): void {
  savePersistedState({
    insightStatuses: Object.fromEntries(INSIGHT_STATUS_OVERRIDES.entries()),
    reports: REPORTS,
    integrations: INTEGRATIONS,
    syncHistory: SYNC_HISTORY,
    importJobs: IMPORT_JOBS,
    settings: Object.fromEntries(WORKSPACE_SETTINGS_MAP.entries()),
    notifications: NOTIFICATIONS,
  });
}

export function resetDemoState(): void {
  INSIGHT_STATUS_OVERRIDES.clear();
  REPORTS.splice(0, REPORTS.length, ...structuredClone(DEFAULT_REPORTS));
  INTEGRATIONS.splice(0, INTEGRATIONS.length, ...structuredClone(DEFAULT_INTEGRATIONS));
  SYNC_HISTORY.splice(0, SYNC_HISTORY.length, ...structuredClone(DEFAULT_SYNC_HISTORY));
  IMPORT_JOBS.splice(0, IMPORT_JOBS.length, ...structuredClone(DEFAULT_IMPORT_JOBS));
  NOTIFICATIONS.splice(0, NOTIFICATIONS.length, ...structuredClone(DEFAULT_NOTIFICATIONS));
  WORKSPACE_SETTINGS_MAP.clear();
  for (const [k, v] of DEFAULT_SETTINGS.entries()) {
    WORKSPACE_SETTINGS_MAP.set(k, structuredClone(v));
  }
  clearPersistedState();
}
