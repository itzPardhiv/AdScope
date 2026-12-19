import { useEffect, useState } from 'react';
import type { DateRangePreset, NavRoute, Workspace } from './types';
import { api } from './lib/api';
import { Sidebar } from './components/layout/Sidebar';
import { TopToolbar } from './components/layout/TopToolbar';
import { OverviewPage } from './pages/OverviewPage';
import { CampaignsPage } from './pages/CampaignsPage';
import { CampaignDetailPage } from './pages/CampaignDetailPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ComparePage } from './pages/ComparePage';
import { DataImportsPage } from './pages/DataImportsPage';
import { InsightsPage } from './pages/InsightsPage';
import { ReportsPage } from './pages/ReportsPage';
import { IntegrationsPage } from './pages/IntegrationsPage';
import { SettingsPage } from './pages/SettingsPage';

export function App() {
  const [route, setRoute] = useState<NavRoute>('overview');
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [workspaceId, setWorkspaceId] = useState('ws-northstar');
  const [dateRange, setDateRange] = useState<DateRangePreset>('30d');
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);
  const [compareCampaignId, setCompareCampaignId] = useState<string | null>(null);
  const [openInsightCount, setOpenInsightCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    api
      .getWorkspaces()
      .then((res) => {
        setWorkspaces(res.workspaces);
        if (res.workspaces.length > 0 && !res.workspaces.some((w) => w.id === workspaceId)) {
          setWorkspaceId(res.workspaces[0].id);
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeWorkspace = workspaces.find((w) => w.id === workspaceId) ?? workspaces[0] ?? null;
  const currency = activeWorkspace?.currency ?? 'USD';

  function handleSelectCampaign(id: string) {
    setSelectedCampaignId(id);
    setRoute('campaign-detail');
  }

  function handleCompareCampaign(id: string) {
    setCompareCampaignId(id);
    setRoute('compare');
  }

  function handleWorkspaceChange(id: string) {
    setWorkspaceId(id);
    setSelectedCampaignId(null);
    if (route === 'campaign-detail') {
      setRoute('campaigns');
    }
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#101319] text-[#E6EDF5]">
      <Sidebar
        activeRoute={route}
        onNavigate={setRoute}
        workspace={activeWorkspace}
        openInsightCount={openInsightCount}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex flex-1 flex-col min-w-0 h-full overflow-hidden">
        <TopToolbar
          activeRoute={route}
          breadcrumbDetail={selectedCampaignId ?? undefined}
          workspaces={workspaces}
          activeWorkspaceId={workspaceId}
          onWorkspaceChange={handleWorkspaceChange}
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
          onNavigate={setRoute}
          onSelectCampaign={handleSelectCampaign}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 overflow-y-auto px-4 py-5 lg:px-6 lg:py-6">
          <div className="mx-auto max-w-[1480px]">
            {route === 'overview' && (
              <OverviewPage
                workspaceId={workspaceId}
                dateRange={dateRange}
                onSelectCampaign={handleSelectCampaign}
                onNavigate={setRoute}
                onInsightsLoaded={setOpenInsightCount}
              />
            )}
            {route === 'campaigns' && (
              <CampaignsPage
                workspaceId={workspaceId}
                dateRange={dateRange}
                currency={currency}
                onSelectCampaign={handleSelectCampaign}
              />
            )}
            {route === 'campaign-detail' && selectedCampaignId && (
              <CampaignDetailPage
                workspaceId={workspaceId}
                campaignId={selectedCampaignId}
                dateRange={dateRange}
                currency={currency}
                onBack={() => setRoute('campaigns')}
                onCompareCampaign={handleCompareCampaign}
              />
            )}
            {route === 'analytics' && (
              <AnalyticsPage
                workspaceId={workspaceId}
                dateRange={dateRange}
                currency={currency}
              />
            )}
            {route === 'compare' && (
              <ComparePage
                workspaceId={workspaceId}
                dateRange={dateRange}
                currency={currency}
                initialCampaignId={compareCampaignId}
              />
            )}
            {route === 'imports' && <DataImportsPage />}
            {route === 'insights' && (
              <InsightsPage
                workspaceId={workspaceId}
                dateRange={dateRange}
                onSelectCampaign={handleSelectCampaign}
                onOpenCountChange={setOpenInsightCount}
              />
            )}
            {route === 'reports' && (
              <ReportsPage workspaceId={workspaceId} dateRange={dateRange} />
            )}
            {route === 'integrations' && <IntegrationsPage />}
            {route === 'settings' && <SettingsPage workspaceId={workspaceId} />}
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;
