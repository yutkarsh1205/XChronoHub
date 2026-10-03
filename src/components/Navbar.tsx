/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Home, Timer, LayoutDashboard, Code2, Feather } from 'lucide-react';

export type NavTab = 'feed' | 'stopwatch' | 'dashboard' | 'kotlin';

interface NavbarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenQuickCompose: () => void;
  totalAccountTimeFormatted?: string;
  isMainAccount: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onSelectTab,
  onOpenQuickCompose,
  isMainAccount,
}) => {
  return (
    <div className="absolute bottom-0 left-0 right-0 bg-black/95 backdrop-blur-md border-t border-[#2f3336] z-20 px-2 py-1.5 flex items-center justify-around select-none">
      {/* Home / Feed */}
      <button
        onClick={() => onSelectTab('feed')}
        className={`flex flex-col items-center justify-center p-2 rounded-xl transition-colors relative ${
          currentTab === 'feed' ? 'text-white' : 'text-neutral-500 hover:text-neutral-300'
        }`}
        title="Timeline Feed"
      >
        <Home size={22} strokeWidth={currentTab === 'feed' ? 2.5 : 2} />
        <span className="text-[10px] mt-0.5 font-medium">Home</span>
      </button>

      {/* Stopwatch Tab */}
      <button
        onClick={() => onSelectTab('stopwatch')}
        className={`flex flex-col items-center justify-center p-2 rounded-xl transition-colors relative ${
          currentTab === 'stopwatch' ? 'text-[#1d9bf0]' : 'text-neutral-500 hover:text-neutral-300'
        }`}
        title="Stopwatch"
      >
        <div className="relative">
          <Timer size={22} strokeWidth={currentTab === 'stopwatch' ? 2.5 : 2} />
          {isMainAccount && (
            <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[#1d9bf0]" />
          )}
        </div>
        <span className="text-[10px] mt-0.5 font-medium">Stopwatch</span>
      </button>

      {/* Floating Compose Button in center */}
      <button
        onClick={onOpenQuickCompose}
        className="w-11 h-11 rounded-full bg-[#1d9bf0] hover:bg-[#1a8cd8] text-white flex items-center justify-center shadow-lg shadow-[#1d9bf0]/30 active:scale-95 transition-all -translate-y-2 border-2 border-black"
        title="Compose Tweet"
      >
        <Feather size={20} />
      </button>

      {/* Dashboard (Main Account) */}
      <button
        onClick={() => onSelectTab('dashboard')}
        className={`flex flex-col items-center justify-center p-2 rounded-xl transition-colors relative ${
          currentTab === 'dashboard' ? 'text-white' : 'text-neutral-500 hover:text-neutral-300'
        }`}
        title="Account Dashboard"
      >
        <LayoutDashboard size={22} strokeWidth={currentTab === 'dashboard' ? 2.5 : 2} />
        <span className="text-[10px] mt-0.5 font-medium">Dashboard</span>
      </button>

      {/* Kotlin / Jetpack Compose Source */}
      <button
        onClick={() => onSelectTab('kotlin')}
        className={`flex flex-col items-center justify-center p-2 rounded-xl transition-colors relative ${
          currentTab === 'kotlin' ? 'text-[#00ba7c]' : 'text-neutral-500 hover:text-neutral-300'
        }`}
        title="Jetpack Compose Kotlin Code"
      >
        <Code2 size={22} strokeWidth={currentTab === 'kotlin' ? 2.5 : 2} />
        <span className="text-[10px] mt-0.5 font-medium">Compose</span>
      </button>
    </div>
  );
};
