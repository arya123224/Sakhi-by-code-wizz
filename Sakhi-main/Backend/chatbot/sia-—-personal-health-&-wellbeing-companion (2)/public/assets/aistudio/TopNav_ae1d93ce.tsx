import React from 'react';
import { CalendarDays, FileText, MessageCircleHeart, Plus, ShieldCheck } from 'lucide-react';
import type { WorkspaceTab } from '../types/sia';

interface TopNavProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onNewChat: () => void;
}

const NAV_ITEMS: Array<{
  id: WorkspaceTab;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'companion', label: 'Companion', mobileLabel: 'Chat', icon: MessageCircleHeart },
  { id: 'cycle', label: 'Cycle & Logs', mobileLabel: 'Cycle', icon: CalendarDays },
  { id: 'reports', label: 'Report Explainer', mobileLabel: 'Reports', icon: FileText },
  { id: 'privacy', label: 'Memory & Privacy', mobileLabel: 'Privacy', icon: ShieldCheck },
];

export function TopNav({ activeTab, onSelectTab, onNewChat }: TopNavProps) {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-[#FAF9F7]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 md:h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => onSelectTab('companion')}
            className="font-display text-2xl font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6A5E] rounded-md px-1"
          >
            Sia
          </button>

          <nav
            aria-label="Primary workspace navigation"
            className="hidden md:flex items-center gap-7"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6A5E] ${
                    isActive
                      ? 'text-[#1C1917]'
                      : 'text-[#6B6560] hover:text-[#1C1917]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-0.5 bg-[#2D6A5E]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onNewChat}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2D6A5E] px-3.5 py-2 text-xs sm:text-sm font-medium text-white transition-colors hover:bg-[#23544B] whitespace-nowrap shrink-0 min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6A5E] focus-visible:ring-offset-2"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New chat</span>
            </button>
          </div>
        </div>
      </header>

      <nav
        aria-label="Mobile bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-stone-200 bg-[#FAF9F7]/95 backdrop-blur-md md:hidden"
      >
        <div className="grid grid-cols-4 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2D6A5E] ${
                  isActive ? 'text-[#2D6A5E]' : 'text-[#6B6560] hover:text-[#1C1917]'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="text-[11px] font-medium whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
