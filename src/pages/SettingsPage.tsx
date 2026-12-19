import React, { useEffect, useState } from 'react';
import type { WorkspaceSettings } from '../types';
import { api } from '../lib/api';
import {
  Button,
  ErrorState,
  Input,
  PageHeader,
  Panel,
  Select,
  SuccessBanner,
} from '../components/ui';

export function SettingsPage({ workspaceId }: { workspaceId: string }) {
  const [settings, setSettings] = useState<WorkspaceSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSavedMsg(null);
    setError(null);
    api
      .getSettings(workspaceId)
      .then(setSettings)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load settings'));
  }, [workspaceId]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setSavedMsg(null);
    try {
      const updated = await api.updateSettings({
        workspaceId,
        attributionModel: settings.attributionModel,
        attributionWindowDays: settings.attributionWindowDays,
        targetRoas: settings.targetRoas,
        targetCpa: settings.targetCpa,
        monthlyBudgetCap: settings.monthlyBudgetCap,
        alertsEnabled: settings.alertsEnabled,
        spendSpikeThresholdPct: settings.spendSpikeThresholdPct,
        cpaDegradationThresholdPct: settings.cpaDegradationThresholdPct,
      });
      setSettings(updated);
      setSavedMsg('Workspace configuration saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  }

  async function handleResetDemo() {
    setResetting(true);
    setSavedMsg(null);
    setError(null);
    try {
      await api.resetDemoState();
      const fresh = await api.getSettings(workspaceId);
      setSettings(fresh);
      setSavedMsg('Demo workspace state restored to baseline defaults.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reset demo state');
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader
        eyebrow="Workspace Configuration"
        title="Settings"
        description="Define attribution rules, performance benchmarks, and anomaly alerting thresholds."
      />

      {error && <ErrorState message={error} />}
      {savedMsg && <SuccessBanner message={savedMsg} />}

      {settings && (
        <form onSubmit={handleSave} className="space-y-4">
          <Panel className="p-5 space-y-4">
            <div className="border-b border-[#2B3441] pb-3">
              <h2 className="text-[13.5px] font-semibold text-[#E6EDF5]">Attribution & reporting</h2>
              <p className="text-[11.5px] text-[#738093]">
                Applies to KPI rollups and derived insights for {settings.workspace.name}.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[12px] font-medium text-[#9AA8B8]">Attribution model</label>
                <Select
                  value={settings.attributionModel}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      attributionModel: e.target.value as WorkspaceSettings['attributionModel'],
                    })
                  }
                  className="w-full"
                >
                  <option value="Data-Driven">Data-Driven</option>
                  <option value="Last Click">Last Click</option>
                  <option value="Linear">Linear</option>
                  <option value="Time Decay">Time Decay</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[12px] font-medium text-[#9AA8B8]">Lookback window</label>
                <Select
                  value={settings.attributionWindowDays}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      attributionWindowDays: Number(e.target.value) as WorkspaceSettings['attributionWindowDays'],
                    })
                  }
                  className="w-full"
                >
                  <option value={7}>7 days</option>
                  <option value={14}>14 days</option>
                  <option value={28}>28 days</option>
                  <option value={30}>30 days</option>
                </Select>
              </div>
            </div>
          </Panel>

          <Panel className="p-5 space-y-4">
            <div className="border-b border-[#2B3441] pb-3">
              <h2 className="text-[13.5px] font-semibold text-[#E6EDF5]">Performance benchmarks</h2>
              <p className="text-[11.5px] text-[#738093]">
                Reference targets used across campaign evaluation and pacing checks.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-[12px] font-medium text-[#9AA8B8]">Target ROAS</label>
                <Input
                  type="number"
                  step="0.1"
                  value={settings.targetRoas}
                  onChange={(e) =>
                    setSettings({ ...settings, targetRoas: Number(e.target.value) })
                  }
                  className="w-full font-num"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[12px] font-medium text-[#9AA8B8]">
                  Target CPA ({settings.workspace.currency})
                </label>
                <Input
                  type="number"
                  step="1"
                  value={settings.targetCpa}
                  onChange={(e) =>
                    setSettings({ ...settings, targetCpa: Number(e.target.value) })
                  }
                  className="w-full font-num"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[12px] font-medium text-[#9AA8B8]">
                  Monthly budget cap ({settings.workspace.currency})
                </label>
                <Input
                  type="number"
                  step="1000"
                  value={settings.monthlyBudgetCap}
                  onChange={(e) =>
                    setSettings({ ...settings, monthlyBudgetCap: Number(e.target.value) })
                  }
                  className="w-full font-num"
                />
              </div>
            </div>
          </Panel>

          <Panel className="p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#2B3441] pb-3">
              <div>
                <h2 className="text-[13.5px] font-semibold text-[#E6EDF5]">Anomaly alerting</h2>
                <p className="text-[11.5px] text-[#738093]">
                  Thresholds that trigger warning and critical insight signals.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-[12px] text-[#E6EDF5] cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.alertsEnabled}
                  onChange={(e) =>
                    setSettings({ ...settings, alertsEnabled: e.target.checked })
                  }
                  className="h-3.5 w-3.5 accent-[#7EA9E8]"
                />
                Enabled
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[12px] font-medium text-[#9AA8B8]">
                  Spend spike threshold (%)
                </label>
                <Input
                  type="number"
                  value={settings.spendSpikeThresholdPct}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      spendSpikeThresholdPct: Number(e.target.value),
                    })
                  }
                  className="w-full font-num"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[12px] font-medium text-[#9AA8B8]">
                  CPA degradation threshold (%)
                </label>
                <Input
                  type="number"
                  value={settings.cpaDegradationThresholdPct}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      cpaDegradationThresholdPct: Number(e.target.value),
                    })
                  }
                  className="w-full font-num"
                />
              </div>
            </div>
          </Panel>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              type="button"
              variant="danger"
              disabled={resetting}
              onClick={handleResetDemo}
            >
              {resetting ? 'Resetting…' : 'Reset demo state'}
            </Button>
            <Button variant="primary" type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
