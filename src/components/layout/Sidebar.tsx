import React from 'react';
import {
  BarChart3,
  FileText,
  GitCompare,
  LayoutDashboard,
  Lightbulb,
  Megaphone,
  Plug,
  Settings,
  Upload,
  X,
} from 'lucide-react';
import type { NavRoute, Workspace } from '../../types';
import { cx } from '../../lib/format';
import { BrandMark } from './BrandMark';

interface NavGroup {
  label: string;
  items: {
    route: NavRoute;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Performance',
    items: [
      { route: 'overview', label: 'Overview', icon: LayoutDashboard },
      { route: 'campaigns', label: 'Campaigns', icon: Megaphone },
      { route: 'analytics', label: 'Analytics', icon: BarChart3 },
      { route: 'compare', label: 'Compare', icon: GitCompare },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { route: 'imports', label: 'Data Imports', icon: Upload },
      { route: 'insights', label: 'Insights', icon: Lightbulb },
      { route: 'reports', label: 'Reports', icon: FileText },
    ],
  },
  {
    label: 'Workspace',
    items: [
      { route: 'integrations', label: 'Integrations', icon: Plug },
      { route: 'settings', label: 'Settings', icon: Settings },
    ],
  },
];

export function Sidebar({
  activeRoute,
  onNavigate,
  workspace,
  openInsightCount,
  mobileOpen,
  onCloseMobile,
}: {
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  workspace: Workspace | null;
  openInsightCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const effectiveActive: NavRoute =
    activeRoute === 'campaign-detail' ? 'campaigns' : activeRoute;

  const content = (
    <aside className="flex h-full w-[216px] shrink-0 flex-col border-r border-[#2B3441] bg-[#101319]">
      {/* Brand Header */}
      <div className="flex h-12 items-center justify-between px-4 border-b border-[#2B3441]">
        <button
          type="button"
          onClick={() => {
            onNavigate('overview');
            onCloseMobile();
          }}
          className="cursor-pointer focus-visible:outline-offset-4"
        >
          <BrandMark />
        </button>
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onCloseMobile}
          className="lg:hidden p-1 text-[#9AA8B8] hover:text-[#E6EDF5] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation Groups */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-2.5 mb-1.5 text-[10.5px] font-medium uppercase tracking-[0.07em] text-[#738093]">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = effectiveActive === item.route;
                return (
                  <li key={item.route}>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate(item.route);
                        onCloseMobile();
                      }}
                      aria-current={isActive ? 'page' : undefined}
                      className={cx(
                        'relative flex w-full items-center justify-between h-8 px-2.5 rounded-[4px] text-[12.5px] font-medium transition-colors duration-100 cursor-pointer',
                        isActive
                          ? 'bg-[#191F28] text-[#E6EDF5]'
                          : 'text-[#9AA8B8] hover:bg-[#191F28]/60 hover:text-[#E6EDF5]',
                      )}
                    >
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-r-[2px] bg-[#7EA9E8]"
                        />
                      )}
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon
                          className={cx(
                            'h-[15px] w-[15px] shrink-0',
                            isActive ? 'text-[#7EA9E8]' : 'text-[#738093]',
                          )}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.route === 'insights' && openInsightCount > 0 && (
                        <span className="font-num text-[11px] text-[#9AA8B8] bg-[#202733] border border-[#2B3441] rounded-[3px] px-1.5 leading-[17px]">
                          {openInsightCount}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Workspace Footer */}
      <div className="border-t border-[#2B3441] px-3.5 py-3">
        <div className="min-w-0">
          <p className="text-[12px] font-medium text-[#E6EDF5] truncate">
            {workspace?.name ?? 'Loading workspace…'}
          </p>
          <p className="text-[11px] text-[#738093] truncate mt-0.5">
            {workspace ? `${workspace.region} · ${workspace.currency}` : '—'}
          </p>
        </div>
        <div className="mt-2 pt-2 border-t border-[#2B3441]/70 flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#E6A85C] shrink-0" />
          <span className="text-[10.5px] text-[#738093] tracking-[0.01em]">
            Synthetic demo dataset
          </span>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className="hidden lg:block h-full">{content}</div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#080A0E]/75"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
