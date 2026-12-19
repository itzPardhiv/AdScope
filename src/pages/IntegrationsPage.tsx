import { useEffect, useState } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import type { IntegrationItem, SyncHistoryItem } from '../types';
import { api } from '../lib/api';
import { formatNumber, formatRelativeTime } from '../lib/format';
import {
  Button,
  ErrorState,
  PageHeader,
  Panel,
  StatusText,
} from '../components/ui';

export function IntegrationsPage() {
  const [integrations, setIntegrations] = useState<IntegrationItem[]>([]);
  const [history, setHistory] = useState<SyncHistoryItem[]>([]);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setError(null);
    api
      .getIntegrations()
      .then((res) => {
        setIntegrations(res.integrations);
        setHistory(res.history);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load integrations'));
  };

  useEffect(() => {
    load();
  }, []);

  async function handleSync(id: string) {
    setSyncingId(id);
    try {
      const res = await api.syncIntegration(id);
      setIntegrations((prev) => prev.map((i) => (i.id === id ? res.integration : i)));
      setHistory((prev) => [res.syncEntry, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sync failed');
    } finally {
      setSyncingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Connected Data Sources"
        title="Integrations"
        description="Monitor platform authentication health, sync schedules, and ingestion logs."
      />

      {error && <ErrorState message={error} onRetry={load} />}

      {/* Connections List */}
      <Panel className="overflow-hidden">
        <div className="px-4 py-3 border-b border-[#2B3441]">
          <h2 className="text-[13.5px] font-semibold text-[#E6EDF5]">Configured connectors</h2>
        </div>
        <div className="divide-y divide-[#2B3441]">
          {integrations.map((int) => (
            <div
              key={int.id}
              className="flex flex-col md:flex-row md:items-center justify-between gap-3 px-4 py-3.5 hover:bg-[#202733]/40 transition-colors"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-[13px] font-semibold text-[#E6EDF5]">{int.name}</span>
                  <span className="text-[11.5px] text-[#738093]">{int.platform}</span>
                  <StatusText status={int.status} />
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-[#9AA8B8]">
                  <span className="font-num">{int.accountLabel}</span>
                  <span className="text-[#2B3441]">·</span>
                  <span>{int.syncFrequency}</span>
                  <span className="text-[#2B3441]">·</span>
                  <span className="font-num">{formatNumber(int.recordsSynced)} records</span>
                  <span className="text-[#2B3441]">·</span>
                  <span>Last sync: {formatRelativeTime(int.lastSyncAt)}</span>
                </div>
                {int.errorMessage && (
                  <p className="inline-flex items-center gap-1.5 text-[11.5px] text-[#E6A85C] pt-0.5">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    {int.errorMessage}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="sm"
                  disabled={syncingId === int.id || int.status === 'Disconnected'}
                  onClick={() => handleSync(int.id)}
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${syncingId === int.id ? 'animate-spin' : ''}`} />
                  {int.status === 'Disconnected'
                    ? 'Not configured'
                    : syncingId === int.id
                      ? 'Syncing…'
                      : 'Sync now'}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      {/* Sync History */}
      <Panel className="overflow-hidden">
        <div className="px-4 py-3 border-b border-[#2B3441]">
          <h2 className="text-[13.5px] font-semibold text-[#E6EDF5]">Synchronization history</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#2B3441] bg-[#161B23]">
                <th className="h-9 px-4 text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">Connector</th>
                <th className="h-9 px-4 text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">Status</th>
                <th className="h-9 px-4 text-right text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">Records</th>
                <th className="h-9 px-4 text-right text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">Duration</th>
                <th className="h-9 px-4 text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">Details</th>
                <th className="h-9 px-4 text-right text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2B3441]/70">
              {history.map((h) => (
                <tr key={h.id} className="h-10 hover:bg-[#202733]/50">
                  <td className="px-4 text-[12.5px] font-medium text-[#E6EDF5] whitespace-nowrap">{h.integrationName}</td>
                  <td className="px-4 whitespace-nowrap"><StatusText status={h.status} /></td>
                  <td className="px-4 text-right font-num text-[12.5px] text-[#E6EDF5]">{formatNumber(h.recordsProcessed)}</td>
                  <td className="px-4 text-right font-num text-[12px] text-[#9AA8B8]">{h.durationSec}s</td>
                  <td className="px-4 text-[12px] text-[#9AA8B8] max-w-[340px] truncate">{h.message}</td>
                  <td className="px-4 text-right font-num text-[12px] text-[#738093] whitespace-nowrap">
                    {formatRelativeTime(h.startedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
