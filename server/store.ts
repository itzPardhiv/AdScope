import fs from 'node:fs';
import path from 'node:path';
import type {
  ImportJob,
  InsightItem,
  IntegrationItem,
  NotificationItem,
  ReportItem,
  SyncHistoryItem,
  WorkspaceSettings,
} from '../src/types/index.ts';

export interface PersistedState {
  insightStatuses: Record<string, InsightItem['status']>;
  reports: ReportItem[];
  integrations: IntegrationItem[];
  syncHistory: SyncHistoryItem[];
  importJobs: ImportJob[];
  settings: Record<string, WorkspaceSettings>;
  notifications: NotificationItem[];
}

const STATE_FILE = path.resolve(process.cwd(), 'server', '.adscope-state.json');

export function loadPersistedState(): Partial<PersistedState> | null {
  try {
    if (!fs.existsSync(STATE_FILE)) return null;
    const raw = fs.readFileSync(STATE_FILE, 'utf8');
    return JSON.parse(raw) as Partial<PersistedState>;
  } catch {
    return null;
  }
}

export function savePersistedState(state: PersistedState): void {
  try {
    fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
  } catch {
    // Non-fatal in read-only environments
  }
}

export function clearPersistedState(): void {
  try {
    if (fs.existsSync(STATE_FILE)) {
      fs.unlinkSync(STATE_FILE);
    }
  } catch {
    // ignore
  }
}
