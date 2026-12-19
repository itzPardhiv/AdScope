import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import { cx, formatRelativeTime } from '../lib/format';
import {
  Button,
  ErrorState,
  PageHeader,
  Panel,
  Select,
  StatusText,
  SuccessBanner,
} from '../components/ui';

type Step = 1 | 2 | 3 | 4 | 5;

interface MappingSuggestion {
  canonical_field: string;
  required: boolean;
  suggested_header: string | null;
  ambiguous_headers: string[];
}

interface UploadResult {
  id: string;
  filename: string;
  file_size_bytes: number;
  headers: string[];
  total_rows: number;
  mapping_suggestions: MappingSuggestion[];
  suggested_mapping: Record<string, string>;
  ambiguous_fields: string[];
}

interface PreviewRow {
  row_number: number;
  status: 'valid' | 'invalid' | 'duplicate';
  date: string | null;
  campaign_id: string | null;
  impressions: number | null;
  clicks: number | null;
  cost: string | null;
  conversions: string | null;
  conversion_value: string | null;
  currency: string | null;
  errors: string[];
}

interface ValidationErrorItem {
  row_number: number;
  column_name: string | null;
  error_type: string;
  error_message: string;
  suggested_fix: string | null;
}

interface PreviewResult {
  id: string;
  filename: string;
  status: string;
  duplicate_strategy: 'skip' | 'error';
  total_rows: number;
  valid_rows: number;
  invalid_rows: number;
  duplicate_rows: number;
  preview_rows: PreviewRow[];
  errors_sample: ValidationErrorItem[];
  can_confirm: boolean;
}

interface ConfirmResult {
  id: string;
  filename: string;
  status: string;
  imported_rows: number;
  skipped_rows: number;
  duplicate_rows: number;
  already_confirmed: boolean;
  message: string;
}

interface ImportJob {
  id: string;
  filename: string;
  source: string;
  status: string;
  total_rows: number;
  valid_rows: number;
  invalid_rows: number;
  duplicate_rows: number;
  imported_rows: number;
  created_at: string;
  completed_at: string | null;
}

const SAMPLE_VALID_CSV = `date,campaign_id,campaign_name,platform,impressions,clicks,cost,conversions,conversion_value,currency,campaign_status
2026-12-20,demo-cmp-01,[DEMO] US Brand Search — Exact Match,Google Ads,24500,1420,1680.50,68,10744.00,USD,active
2026-12-20,demo-cmp-04,[DEMO] Advantage+ Shopping — Prospecting,Meta Ads,118400,1980,2310.00,56,7952.00,USD,active`;

const SAMPLE_ERROR_CSV = `date,campaign_id,Views,clicks,Ad Spend,conversions,Conversions Value,currency
2026-12-22,demo-cmp-01,1000,1200,500.00,10,1500.00,USD
not-a-date,demo-cmp-02,15000,320,-45.00,5,750.00,XYZ
2026-12-22,missing-campaign,12000,240,310.00,-1,400.00,USD`;

const API_BASE = '/api/v1/imports';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DataImportsPage() {
  const [step, setStep] = useState<Step>(1);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [validating, setValidating] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [duplicateStrategy, setDuplicateStrategy] = useState<'skip' | 'error'>('skip');
  const [error, setError] = useState<string | null>(null);

  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [confirmResult, setConfirmResult] = useState<ConfirmResult | null>(null);
  const [confirmedCheck, setConfirmedCheck] = useState(false);
  const [jobs, setJobs] = useState<ImportJob[]>([]);

  async function loadHistory() {
    try {
      const res = await fetch(API_BASE);
      if (!res.ok) return;
      const data = (await res.json()) as { items: ImportJob[] };
      setJobs(data.items);
    } catch {
      // ignore initial offline state
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  async function uploadFile(file: File) {
    setError(null);
    if (file.size > 10 * 1024 * 1024) {
      setError('File exceeds maximum allowed size of 10 MB.');
      return;
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch(`${API_BASE}/upload`, { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || `Upload failed (${res.status})`);
      const uploaded = data as UploadResult;
      setUploadResult(uploaded);
      setMapping(uploaded.suggested_mapping);
      setPreview(null);
      setConfirmResult(null);
      setConfirmedCheck(false);
      setStep(2);
      loadHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) uploadFile(file);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) uploadFile(file);
  }

  function loadSampleCsv(name: string, content: string) {
    const file = new File([content], name, { type: 'text/csv' });
    uploadFile(file);
  }

  async function handleValidate() {
    if (!uploadResult) return;
    setError(null);
    setValidating(true);
    try {
      const res = await fetch(`${API_BASE}/${encodeURIComponent(uploadResult.id)}/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mapping, duplicate_strategy: duplicateStrategy }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || `Validation failed (${res.status})`);
      setPreview(data as PreviewResult);
      setConfirmedCheck(false);
      setStep(3);
      loadHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Validation failed');
    } finally {
      setValidating(false);
    }
  }

  async function handleConfirm() {
    if (!uploadResult || !confirmedCheck) return;
    setError(null);
    setConfirming(true);
    try {
      const res = await fetch(`${API_BASE}/${encodeURIComponent(uploadResult.id)}/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mapping,
          duplicate_strategy: duplicateStrategy,
          confirmed: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || `Import failed (${res.status})`);
      setConfirmResult(data as ConfirmResult);
      setStep(5);
      loadHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Confirmation failed');
    } finally {
      setConfirming(false);
    }
  }

  function resetWizard() {
    setStep(1);
    setUploadResult(null);
    setMapping({});
    setPreview(null);
    setConfirmResult(null);
    setConfirmedCheck(false);
    setError(null);
  }

  const requiredUnmapped = uploadResult
    ? uploadResult.mapping_suggestions
        .filter((s) => s.required)
        .some((s) => !mapping[s.canonical_field])
    : true;

  const steps: { num: Step; label: string }[] = [
    { num: 1, label: 'Upload' },
    { num: 2, label: 'Map columns' },
    { num: 3, label: 'Validate & preview' },
    { num: 4, label: 'Confirm' },
    { num: 5, label: 'Complete' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="CSV Ingestion & Validation Engine"
        title="Data Imports"
        description="Upload campaign performance CSVs, resolve column mappings, validate every row, and persist verified metrics transactionally."
        actions={
          <a href={`${API_BASE}/template`} className="inline-flex">
            <Button size="md">
              <Download className="h-3.5 w-3.5" />
              Download template
            </Button>
          </a>
        }
      />

      {error && <ErrorState message={error} onRetry={() => setError(null)} />}

      <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-center border-b border-[#2B3441] bg-[#161B23]">
          {steps.map((s) => {
            const active = step === s.num;
            const done = step > s.num;
            return (
              <div
                key={s.num}
                className={cx(
                  'flex items-center gap-2 px-4 py-2.5 text-[12px] border-r border-[#2B3441]',
                  active
                    ? 'text-[#E6EDF5] font-medium bg-[#191F28]'
                    : done
                      ? 'text-[#46C7A5]'
                      : 'text-[#738093]',
                )}
              >
                <span className="font-num text-[11px]">{done ? '✓' : `0${s.num}`}</span>
                <span>{s.label}</span>
              </div>
            );
          })}
        </div>

        <div className="p-5">
          {step === 1 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                className={cx(
                  'lg:col-span-8 flex flex-col items-center justify-center rounded-[6px] border border-dashed px-6 py-10 text-center transition-colors cursor-pointer',
                  dragActive
                    ? 'border-[#7EA9E8] bg-[#7EA9E8]/5'
                    : 'border-[#394455] bg-[#101319] hover:border-[#7EA9E8]',
                )}
              >
                <Upload className="h-5 w-5 text-[#7EA9E8] mb-2.5" />
                <p className="text-[13.5px] font-medium text-[#E6EDF5]">
                  {uploading ? 'Uploading & inspecting CSV…' : 'Drag and drop a CSV file, or click to browse'}
                </p>
                <p className="text-[12px] text-[#738093] mt-1">
                  UTF-8 encoded CSV · Max 10 MB · Up to 50,000 rows · Validated by FastAPI backend
                </p>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  disabled={uploading}
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>

              <div className="lg:col-span-4 space-y-3">
                <p className="text-[12.5px] font-medium text-[#E6EDF5]">
                  Try sample demo files
                </p>
                <p className="text-[12px] text-[#738093] leading-relaxed">
                  Test live backend validation against existing demo campaigns (<code className="text-[#9AA8B8]">demo-cmp-01</code>, <code className="text-[#9AA8B8]">demo-cmp-04</code>).
                </p>
                <div className="flex flex-col gap-2">
                  <Button
                    size="sm"
                    disabled={uploading}
                    onClick={() => loadSampleCsv('valid_demo_sample.csv', SAMPLE_VALID_CSV)}
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    Load valid sample CSV
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={uploading}
                    onClick={() => loadSampleCsv('errors_demo_sample.csv', SAMPLE_ERROR_CSV)}
                  >
                    <AlertTriangle className="h-3.5 w-3.5 text-[#E6A85C]" />
                    Load error-handling sample CSV
                  </Button>
                </div>
              </div>
            </div>
          )}

          {step === 2 && uploadResult && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[12.5px] text-[#9AA8B8]">
                  File: <span className="font-num text-[#E6EDF5]">{uploadResult.filename}</span> ·{' '}
                  <span className="font-num">{formatBytes(uploadResult.file_size_bytes)}</span> ·{' '}
                  <span className="font-num">{uploadResult.total_rows}</span> rows
                </p>
                <Button variant="ghost" size="sm" onClick={resetWizard}>
                  Change file
                </Button>
              </div>

              {uploadResult.ambiguous_fields.length > 0 && (
                <div className="flex items-start gap-2 rounded-[4px] border border-[#E6A85C]/30 bg-[#E6A85C]/10 px-3 py-2 text-[12px] text-[#E6A85C]">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    Ambiguous headers detected for: {uploadResult.ambiguous_fields.join(', ')}. Please choose the exact column manually.
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {uploadResult.mapping_suggestions.map((s) => (
                  <div
                    key={s.canonical_field}
                    className="flex items-center justify-between gap-3 rounded-[4px] border border-[#2B3441] bg-[#101319] px-3 py-2"
                  >
                    <span className="text-[12.5px] text-[#E6EDF5]">
                      {s.canonical_field}
                      {s.required && <span className="text-[#E16F78] ml-1">*</span>}
                    </span>
                    <Select
                      aria-label={`Map ${s.canonical_field}`}
                      value={mapping[s.canonical_field] ?? ''}
                      onChange={(e) =>
                        setMapping((prev) => ({ ...prev, [s.canonical_field]: e.target.value }))
                      }
                      className="w-[190px]"
                    >
                      <option value="">— Skip column —</option>
                      {uploadResult.headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </Select>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#2B3441]">
                <div className="flex items-center gap-2 text-[12px] text-[#9AA8B8]">
                  <span>Duplicate handling:</span>
                  <Select
                    aria-label="Duplicate handling strategy"
                    value={duplicateStrategy}
                    onChange={(e) => setDuplicateStrategy(e.target.value as 'skip' | 'error')}
                  >
                    <option value="skip">Skip duplicate rows</option>
                    <option value="error">Block import on duplicates</option>
                  </Select>
                </div>
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={resetWizard}>
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    disabled={requiredUnmapped || validating}
                    onClick={handleValidate}
                  >
                    {validating ? 'Validating…' : 'Validate & preview'}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {step === 3 && preview && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-4 text-[12.5px]">
                  <span className="text-[#9AA8B8]">
                    Total: <span className="font-num text-[#E6EDF5]">{preview.total_rows}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#46C7A5]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span className="font-num">{preview.valid_rows}</span> valid
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#E16F78]">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span className="font-num">{preview.invalid_rows}</span> invalid
                  </span>
                  <span className="text-[#E6A85C]">
                    <span className="font-num">{preview.duplicate_rows}</span> duplicates
                  </span>
                </div>

                {preview.errors_sample.length > 0 && (
                  <a href={`${API_BASE}/${encodeURIComponent(preview.id)}/errors/download`}>
                    <Button size="sm">
                      <Download className="h-3.5 w-3.5" />
                      Download errors CSV
                    </Button>
                  </a>
                )}
              </div>

              <div className="overflow-x-auto rounded-[4px] border border-[#2B3441]">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#2B3441] bg-[#161B23]">
                      <th className="h-8 px-3 text-[11px] font-medium text-[#738093]">Row</th>
                      <th className="h-8 px-3 text-[11px] font-medium text-[#738093]">Status</th>
                      <th className="h-8 px-3 text-[11px] font-medium text-[#738093]">Date</th>
                      <th className="h-8 px-3 text-[11px] font-medium text-[#738093]">Campaign ID</th>
                      <th className="h-8 px-3 text-right text-[11px] font-medium text-[#738093]">Impr.</th>
                      <th className="h-8 px-3 text-right text-[11px] font-medium text-[#738093]">Clicks</th>
                      <th className="h-8 px-3 text-right text-[11px] font-medium text-[#738093]">Cost</th>
                      <th className="h-8 px-3 text-[11px] font-medium text-[#738093]">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2B3441]/70">
                    {preview.preview_rows.map((r) => (
                      <tr
                        key={r.row_number}
                        className={cx(
                          'h-9',
                          r.status === 'invalid' && 'bg-[#E16F78]/5',
                          r.status === 'duplicate' && 'bg-[#E6A85C]/5',
                        )}
                      >
                        <td className="px-3 font-num text-[12px] text-[#738093]">{r.row_number}</td>
                        <td className="px-3 text-[11.5px] capitalize">
                          <span
                            className={
                              r.status === 'valid'
                                ? 'text-[#46C7A5]'
                                : r.status === 'duplicate'
                                  ? 'text-[#E6A85C]'
                                  : 'text-[#E16F78]'
                            }
                          >
                            {r.status}
                          </span>
                        </td>
                        <td className="px-3 font-num text-[12px] text-[#E6EDF5]">{r.date ?? '—'}</td>
                        <td className="px-3 font-num text-[12px] text-[#E6EDF5]">{r.campaign_id ?? '—'}</td>
                        <td className="px-3 text-right font-num text-[12px] text-[#9AA8B8]">{r.impressions ?? '—'}</td>
                        <td className="px-3 text-right font-num text-[12px] text-[#9AA8B8]">{r.clicks ?? '—'}</td>
                        <td className="px-3 text-right font-num text-[12px] text-[#E6EDF5]">{r.cost ?? '—'}</td>
                        <td className="px-3 text-[11.5px] text-[#9AA8B8] max-w-[300px] truncate">
                          {r.errors.length > 0 ? r.errors.join(' · ') : 'OK'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setStep(2)}>
                  Back to mapping
                </Button>
                <Button
                  variant="primary"
                  disabled={!preview.can_confirm}
                  onClick={() => setStep(4)}
                >
                  Continue to confirmation
                </Button>
              </div>
            </div>
          )}

          {step === 4 && preview && (
            <div className="space-y-4 max-w-xl">
              <p className="text-[13.5px] font-semibold text-[#E6EDF5]">
                Confirm database import
              </p>
              <div className="rounded-[4px] border border-[#2B3441] bg-[#101319] p-4 space-y-2 text-[12.5px] text-[#9AA8B8]">
                <p>
                  File: <span className="font-num text-[#E6EDF5]">{preview.filename}</span>
                </p>
                <p>
                  Rows to commit: <span className="font-num font-semibold text-[#46C7A5]">{preview.valid_rows}</span>
                </p>
                <p>
                  Rows skipped (invalid): <span className="font-num text-[#E16F78]">{preview.invalid_rows}</span>
                </p>
                <p>
                  Duplicates ({duplicateStrategy}): <span className="font-num text-[#E6A85C]">{preview.duplicate_rows}</span>
                </p>
                <p className="text-[11.5px] text-[#738093] pt-1">
                  All records will be revalidated inside a database transaction and tagged with <code className="text-[#9AA8B8]">data_source=&quot;CSV_IMPORT&quot;</code>.
                </p>
              </div>

              <label className="flex items-center gap-2 text-[12.5px] text-[#E6EDF5] cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmedCheck}
                  onChange={(e) => setConfirmedCheck(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#7EA9E8]"
                />
                I confirm importing {preview.valid_rows} verified metric row(s) into AdScope.
              </label>

              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => setStep(3)}>
                  Back to preview
                </Button>
                <Button
                  variant="primary"
                  disabled={!confirmedCheck || confirming}
                  onClick={handleConfirm}
                >
                  {confirming ? 'Committing…' : `Commit ${preview.valid_rows} rows`}
                </Button>
              </div>
            </div>
          )}

          {step === 5 && confirmResult && (
            <div className="space-y-4">
              <SuccessBanner message={confirmResult.message} />
              <div className="flex flex-wrap gap-2">
                <Button onClick={resetWizard}>Start another import</Button>
                {confirmResult.skipped_rows > 0 && (
                  <a href={`${API_BASE}/${encodeURIComponent(confirmResult.id)}/errors/download`}>
                    <Button variant="ghost">
                      <Download className="h-3.5 w-3.5" />
                      Download error report
                    </Button>
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </Panel>

      {/* Import History */}
      <Panel className="overflow-hidden">
        <div className="px-4 py-3 border-b border-[#2B3441]">
          <h2 className="text-[13.5px] font-semibold text-[#E6EDF5]">Import history</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#2B3441] bg-[#161B23]">
                <th className="h-9 px-4 text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">File</th>
                <th className="h-9 px-4 text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">Status</th>
                <th className="h-9 px-4 text-right text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">Imported</th>
                <th className="h-9 px-4 text-right text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">Invalid</th>
                <th className="h-9 px-4 text-right text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">Duplicates</th>
                <th className="h-9 px-4 text-right text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093]">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2B3441]/70">
              {jobs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-[12px] text-[#738093]">
                    No CSV imports recorded yet. Upload a CSV above to begin.
                  </td>
                </tr>
              ) : (
                jobs.map((job) => (
                  <tr key={job.id} className="h-10 hover:bg-[#202733]/50">
                    <td className="px-4 font-num text-[12px] text-[#E6EDF5]">{job.filename}</td>
                    <td className="px-4"><StatusText status={job.status} /></td>
                    <td className="px-4 text-right font-num text-[12.5px] text-[#46C7A5]">{job.imported_rows}</td>
                    <td className="px-4 text-right font-num text-[12.5px] text-[#9AA8B8]">{job.invalid_rows}</td>
                    <td className="px-4 text-right font-num text-[12.5px] text-[#9AA8B8]">{job.duplicate_rows}</td>
                    <td className="px-4 text-right font-num text-[12px] text-[#738093]">
                      {formatRelativeTime(job.created_at)}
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
