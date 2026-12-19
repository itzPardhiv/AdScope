import React, { useEffect, useState } from 'react';
import { Download, Plus, Trash2 } from 'lucide-react';
import type { DateRangePreset, ReportItem } from '../types';
import { api } from '../lib/api';
import { formatRelativeTime } from '../lib/format';
import {
  Button,
  ErrorState,
  Input,
  PageHeader,
  Panel,
  Select,
  StatusText,
  SuccessBanner,
} from '../components/ui';

export function ReportsPage({
  workspaceId,
  dateRange,
}: {
  workspaceId: string;
  dateRange: DateRangePreset;
}) {
  const [items, setItems] = useState<ReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<ReportItem['type']>('Executive Summary');
  const [schedule, setSchedule] = useState<ReportItem['schedule']>('One-time');
  const [format, setFormat] = useState<ReportItem['format']>('CSV');
  const [notice, setNotice] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    api
      .getReports(workspaceId)
      .then((res) => setItems(res.items))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load reports'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const created = await api.createReport({
      workspaceId,
      title: title.trim() || `${type} (${dateRange})`,
      type,
      schedule,
      dateRange,
      format,
    });
    setItems((prev) => [created, ...prev]);
    setTitle('');
    setCreating(false);
    setNotice(`Report "${created.title}" created and ready.`);
  }

  async function handleDelete(rep: ReportItem) {
    await api.deleteReport(rep.id);
    setItems((prev) => prev.filter((item) => item.id !== rep.id));
    setNotice(`Deleted report "${rep.title}".`);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Scheduled & Ad-Hoc Exports"
        title="Reports"
        description="Generate, schedule, and export standardized campaign reporting packages."
        actions={
          <>
            <a
              href={`/api/reports/live/export?workspaceId=${encodeURIComponent(workspaceId)}&dateRange=${dateRange}`}
              className="inline-flex"
            >
              <Button size="md">
                <Download className="h-3.5 w-3.5" />
                Export current CSV
              </Button>
            </a>
            <Button variant="primary" size="md" onClick={() => setCreating((v) => !v)}>
              <Plus className="h-3.5 w-3.5" />
              New report
            </Button>
          </>
        }
      />

      {error && <ErrorState message={error} onRetry={load} />}
      {notice && <SuccessBanner message={notice} />}

      {creating && (
        <Panel className="p-4">
          <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-4 space-y-1">
              <label className="text-[11px] font-medium text-[#9AA8B8]">Report title</label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Q4 Executive Efficiency Review"
                className="w-full"
              />
            </div>
            <div className="md:col-span-3 space-y-1">
              <label className="text-[11px] font-medium text-[#9AA8B8]">Template</label>
              <Select
                value={type}
                onChange={(e) => setType(e.target.value as ReportItem['type'])}
                className="w-full"
              >
                <option value="Executive Summary">Executive Summary</option>
                <option value="Channel Attribution">Channel Attribution</option>
                <option value="Pacing & Budget">Pacing & Budget</option>
                <option value="Campaign Audit">Campaign Audit</option>
              </Select>
            </div>
            <div className="md:col-span-2 space-y-1">
              <label className="text-[11px] font-medium text-[#9AA8B8]">Schedule</label>
              <Select
                value={schedule}
                onChange={(e) => setSchedule(e.target.value as ReportItem['schedule'])}
                className="w-full"
              >
                <option value="One-time">One-time</option>
                <option value="Weekly (Mon 08:00)">Weekly</option>
                <option value="Monthly (1st)">Monthly</option>
              </Select>
            </div>
            <div className="md:col-span-1 space-y-1">
              <label className="text-[11px] font-medium text-[#9AA8B8]">Format</label>
              <Select
                value={format}
                onChange={(e) => setFormat(e.target.value as ReportItem['format'])}
                className="w-full"
              >
                <option value="CSV">CSV</option>
                <option value="PDF">PDF</option>
                <option value="JSON">JSON</option>
              </Select>
            </div>
            <div className="md:col-span-2 flex gap-2">
              <Button variant="primary" type="submit" className="w-full">
                Create
              </Button>
            </div>
          </form>
        </Panel>
      )}

      <Panel className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#2B3441] bg-[#161B23]">
                <th className="h-9 px-4 text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">Report</th>
                <th className="h-9 px-4 text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">Template</th>
                <th className="h-9 px-4 text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">Schedule</th>
                <th className="h-9 px-4 text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">Status</th>
                <th className="h-9 px-4 text-right text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">Rows</th>
                <th className="h-9 px-4 text-right text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">Updated</th>
                <th className="h-9 px-4 text-right text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2B3441]/70">
              {loading && items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-4">
                    <div className="skeleton h-8 w-full" />
                  </td>
                </tr>
              ) : (
                items.map((rep) => (
                  <tr key={rep.id} className="h-11 hover:bg-[#202733]/55">
                    <td className="px-4">
                      <div className="text-[12.5px] font-medium text-[#E6EDF5]">{rep.title}</div>
                      <div className="text-[11px] text-[#738093]">{rep.createdBy} · {rep.dateRange} · {rep.format}</div>
                    </td>
                    <td className="px-4 text-[12px] text-[#9AA8B8]">{rep.type}</td>
                    <td className="px-4 text-[12px] text-[#9AA8B8]">{rep.schedule}</td>
                    <td className="px-4"><StatusText status={rep.status} /></td>
                    <td className="px-4 text-right font-num text-[12.5px] text-[#E6EDF5]">{rep.rowCount}</td>
                    <td className="px-4 text-right font-num text-[12px] text-[#738093]">
                      {formatRelativeTime(rep.createdAt)}
                    </td>
                    <td className="px-4 text-right">
                      <div className="inline-flex items-center gap-1 justify-end">
                        <a
                          href={`/api/reports/${encodeURIComponent(rep.id)}/export?workspaceId=${encodeURIComponent(workspaceId)}&dateRange=${rep.dateRange}`}
                          className="inline-flex"
                        >
                          <Button size="sm" variant="ghost">
                            <Download className="h-3.5 w-3.5" />
                            Download
                          </Button>
                        </a>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Delete ${rep.title}`}
                          onClick={() => handleDelete(rep)}
                          className="text-[#738093] hover:text-[#E16F78]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
