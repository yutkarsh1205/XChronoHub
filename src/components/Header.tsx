/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ShieldCheck, UserCheck, ChevronDown, Sparkles } from 'lucide-react';
import { Account } from '../firebase';

interface HeaderProps {
  activeAccount: Account;
  onOpenAccountDrawer: () => void;
  onSwitchToMainAccount: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeAccount,
  onOpenAccountDrawer,
  onSwitchToMainAccount,
}) => {
  return (
    <header className="h-13 border-b border-[#2f3336] bg-black px-4 flex items-center justify-between shrink-0 select-none z-10">
      {/* Active Account Avatar Button */}
      <button
        onClick={onOpenAccountDrawer}
        className="relative group p-0.5 rounded-full transition-transform active:scale-95"
        title="Open Accounts Switcher"
      >
        <img
          src={activeAccount.avatarUrl}
          alt={activeAccount.name}
          className="w-8 h-8 rounded-full object-cover border border-[#2f3336] group-hover:border-[#1d9bf0]"
        />
        {activeAccount.isMain ? (
          <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-[#1d9bf0] rounded-full border-2 border-black flex items-center justify-center">
            <span className="text-[7px] font-black text-black">M</span>
          </span>
        ) : (
          <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-[#00ba7c] rounded-full border-2 border-black" />
        )}
      </button>

      {/* X Logo in Center */}
      <div className="flex items-center space-x-1.5 cursor-pointer">
        <svg viewBox="0 0 24 24" aria-hidden="true" className="w-5 h-5 fill-white">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      </div>

      {/* Right Account Switch / Status Pill */}
      <div className="flex items-center space-x-1.5">
        <button
          onClick={onOpenAccountDrawer}
          className="flex items-center space-x-1 px-2.5 py-1 bg-[#16181c] hover:bg-[#202327] border border-[#2f3336] rounded-full text-xs text-neutral-300 transition-colors"
        >
          <span className="font-semibold text-[11px] truncate max-w-[80px]">
            @{activeAccount.handle}
          </span>
          <ChevronDown size={11} className="text-neutral-500" />
        </button>

        {!activeAccount.isMain && (
          <button
            onClick={onSwitchToMainAccount}
            title="Fast switch back to Main Account"
            className="p-1 text-[#1d9bf0] hover:bg-[#1d9bf0]/10 rounded-full text-xs font-bold"
          >
            <ShieldCheck size={16} />
          </button>
        )}
      </div>
    </header>
  );
};
