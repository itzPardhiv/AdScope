import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Calendar,
  ChevronRight,
  FileText,
  Lightbulb,
  Megaphone,
  Menu,
  Search,
  Settings,
} from 'lucide-react';
import type {
  DateRangePreset,
  NavRoute,
  NotificationItem,
  SearchResult,
  Workspace,
} from '../../types';
import { api } from '../../lib/api';
import { cx, formatRelativeTime } from '../../lib/format';
import { Dropdown, StatusDot } from '../ui';

const ROUTE_LABELS: Record<NavRoute, string> = {
  overview: 'Overview',
  campaigns: 'Campaigns',
  'campaign-detail': 'Campaign Detail',
  analytics: 'Analytics',
  compare: 'Compare',
  imports: 'Data Imports',
  insights: 'Insights',
  reports: 'Reports',
  integrations: 'Integrations',
  settings: 'Settings',
};

const DATE_OPTIONS: { value: DateRangePreset; label: string }[] = [
  { value: '7d', label: 'Last 7 days' },
  { value: '14d', label: 'Last 14 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
];

export function TopToolbar({
  activeRoute,
  breadcrumbDetail,
  workspaces,
  activeWorkspaceId,
  onWorkspaceChange,
  dateRange,
  onDateRangeChange,
  onNavigate,
  onSelectCampaign,
  onOpenMobileMenu,
}: {
  activeRoute: NavRoute;
  breadcrumbDetail?: string;
  workspaces: Workspace[];
  activeWorkspaceId: string;
  onWorkspaceChange: (id: string) => void;
  dateRange: DateRangePreset;
  onDateRangeChange: (preset: DateRangePreset) => void;
  onNavigate: (route: NavRoute) => void;
  onSelectCampaign: (id: string) => void;
  onOpenMobileMenu: () => void;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResult | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.getNotifications().then((d) => setNotifications(d.items)).catch(() => {});
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(() => {
      api
        .search(activeWorkspaceId, q)
        .then((res) => setSearchResults(res))
        .catch(() => setSearchResults(null));
    }, 150);
    return () => clearTimeout(timer);
  }, [searchQuery, activeWorkspaceId]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const totalResults =
    (searchResults?.campaigns.length ?? 0) +
    (searchResults?.insights.length ?? 0) +
    (searchResults?.reports.length ?? 0);

  async function handleMarkAllRead() {
    const res = await api.markAllNotificationsRead();
    setNotifications(res.items);
  }

  return (
    <header className="sticky top-0 z-30 flex h-12 shrink-0 items-center justify-between gap-3 border-b border-[#2B3441] bg-[#101319]/95 px-4 lg:px-6 backdrop-blur-xs">
      {/* Left: Mobile toggle + Breadcrumb */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[#2B3441] bg-[#191F28] text-[#9AA8B8] hover:text-[#E6EDF5] cursor-pointer"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-1.5 text-[12.5px] min-w-0">
          <span className="hidden sm:inline text-[#738093]">AdScope</span>
          <ChevronRight className="hidden sm:inline h-3.5 w-3.5 text-[#738093]" />
          <button
            type="button"
            onClick={() =>
              activeRoute === 'campaign-detail' ? onNavigate('campaigns') : undefined
            }
            className={cx(
              'font-medium truncate',
              activeRoute === 'campaign-detail'
                ? 'text-[#9AA8B8] hover:text-[#E6EDF5] cursor-pointer'
                : 'text-[#E6EDF5]',
            )}
          >
            {activeRoute === 'campaign-detail' ? 'Campaigns' : ROUTE_LABELS[activeRoute]}
          </button>
          {breadcrumbDetail && activeRoute === 'campaign-detail' && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-[#738093] shrink-0" />
              <span className="font-medium text-[#E6EDF5] truncate max-w-[200px] sm:max-w-[300px]">
                {breadcrumbDetail}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Right: Search, Workspace, Date Range, Notifications, Settings */}
      <div className="flex items-center gap-2">
        {/* Global search */}
        <div ref={searchRef} className="relative hidden md:block">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#738093]" />
          <input
            type="search"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Search campaigns, insights…"
            aria-label="Search workspace"
            className="h-8 w-[190px] xl:w-[240px] rounded-[4px] border border-[#2B3441] bg-[#191F28] pl-8 pr-2.5 text-[12px] text-[#E6EDF5] placeholder:text-[#738093] focus:border-[#7EA9E8] focus:outline-none transition-colors"
          />
          {searchOpen && searchQuery.trim().length > 0 && (
            <div className="absolute right-0 mt-1.5 w-[340px] rounded-[6px] border border-[#394455] bg-[#191F28] shadow-lg overflow-hidden z-50">
              {totalResults === 0 ? (
                <div className="px-3.5 py-5 text-center text-[12px] text-[#738093]">
                  No matches for &ldquo;{searchQuery.trim()}&rdquo;
                </div>
              ) : (
                <div className="max-h-[340px] overflow-y-auto divide-y divide-[#2B3441]">
                  {searchResults && searchResults.campaigns.length > 0 && (
                    <div className="p-1.5">
                      <p className="px-2 py-1 text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#738093]">
                        Campaigns
                      </p>
                      {searchResults.campaigns.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            onSelectCampaign(c.id);
                            setSearchOpen(false);
                            setSearchQuery('');
                          }}
                          className="flex w-full items-center justify-between gap-2 rounded-[4px] px-2 py-1.5 text-left text-[12px] hover:bg-[#202733] cursor-pointer"
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <Megaphone className="h-3.5 w-3.5 text-[#738093] shrink-0" />
                            <span className="text-[#E6EDF5] truncate">{c.name}</span>
                          </span>
                          <span className="text-[11px] text-[#738093] shrink-0">{c.platform}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {searchResults && searchResults.insights.length > 0 && (
                    <div className="p-1.5">
                      <p className="px-2 py-1 text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#738093]">
                        Insights
                      </p>
                      {searchResults.insights.map((ins) => (
                        <button
                          key={ins.id}
                          type="button"
                          onClick={() => {
                            onNavigate('insights');
                            setSearchOpen(false);
                            setSearchQuery('');
                          }}
                          className="flex w-full items-center gap-2 rounded-[4px] px-2 py-1.5 text-left text-[12px] hover:bg-[#202733] cursor-pointer"
                        >
                          <Lightbulb className="h-3.5 w-3.5 text-[#E6A85C] shrink-0" />
                          <span className="text-[#E6EDF5] truncate">{ins.title}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {searchResults && searchResults.reports.length > 0 && (
                    <div className="p-1.5">
                      <p className="px-2 py-1 text-[10.5px] font-medium uppercase tracking-[0.06em] text-[#738093]">
                        Reports
                      </p>
                      {searchResults.reports.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => {
                            onNavigate('reports');
                            setSearchOpen(false);
                            setSearchQuery('');
                          }}
                          className="flex w-full items-center gap-2 rounded-[4px] px-2 py-1.5 text-left text-[12px] hover:bg-[#202733] cursor-pointer"
                        >
                          <FileText className="h-3.5 w-3.5 text-[#7EA9E8] shrink-0" />
                          <span className="text-[#E6EDF5] truncate">{r.title}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Workspace Selector */}
        <Dropdown
          ariaLabel="Active workspace"
          value={activeWorkspaceId}
          onChange={onWorkspaceChange}
          align="right"
          className="hidden sm:block max-w-[190px]"
          options={workspaces.map((ws) => ({
            value: ws.id,
            label: ws.name,
            description: `${ws.region} · ${ws.currency}`,
          }))}
        />

        {/* Date range selector */}
        <Dropdown<DateRangePreset>
          ariaLabel="Date range"
          value={dateRange}
          onChange={onDateRangeChange}
          icon={Calendar}
          align="right"
          options={DATE_OPTIONS}
        />

        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            aria-label="Notifications"
            onClick={() => setNotifOpen((prev) => !prev)}
            className="relative inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[#2B3441] bg-[#191F28] text-[#9AA8B8] hover:text-[#E6EDF5] hover:border-[#394455] transition-colors cursor-pointer"
          >
            <Bell className="h-[15px] w-[15px]" />
            {unreadCount > 0 && (
              <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#E6A85C]" />
            )}
          </button>
          {notifOpen && (
            <div className="absolute right-0 mt-1.5 w-[320px] rounded-[6px] border border-[#394455] bg-[#191F28] shadow-lg overflow-hidden z-50">
              <div className="flex items-center justify-between border-b border-[#2B3441] px-3 py-2">
                <span className="text-[12px] font-medium text-[#E6EDF5]">
                  Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="text-[11px] text-[#7EA9E8] hover:underline cursor-pointer"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="divide-y divide-[#2B3441] max-h-[300px] overflow-y-auto">
                {notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      onNavigate(n.route);
                      setNotifOpen(false);
                    }}
                    className="flex w-full items-start gap-2.5 px-3 py-2.5 text-left hover:bg-[#202733] transition-colors cursor-pointer"
                  >
                    <span className="mt-1.5">
                      <StatusDot
                        tone={
                          n.severity === 'critical'
                            ? 'negative'
                            : n.severity === 'warning'
                              ? 'warning'
                              : n.severity === 'positive'
                                ? 'positive'
                                : 'accent'
                        }
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={cx(
                          'text-[12px] leading-snug',
                          n.read ? 'text-[#9AA8B8]' : 'font-medium text-[#E6EDF5]',
                        )}
                      >
                        {n.title}
                      </p>
                      <p className="text-[11.5px] text-[#738093] mt-0.5 leading-snug">
                        {n.message}
                      </p>
                      <p className="text-[10.5px] text-[#738093] mt-1 font-num">
                        {formatRelativeTime(n.timestamp)}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Settings shortcut */}
        <button
          type="button"
          aria-label="Workspace settings"
          onClick={() => onNavigate('settings')}
          className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[#2B3441] bg-[#191F28] text-[#9AA8B8] hover:text-[#E6EDF5] hover:border-[#394455] transition-colors cursor-pointer"
        >
          <Settings className="h-[15px] w-[15px]" />
        </button>
      </div>
    </header>
  );
}
