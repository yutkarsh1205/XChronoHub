/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  X as CloseIcon,
  ShieldCheck,
  Timer,
  Plus,
  Check,
  ExternalLink,
  Clock,
  Layers
} from 'lucide-react';
import { Account } from '../firebase';
import { formatTimeHoursMinutesSeconds } from '../utils/formatters';

interface AccountDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: Account[];
  activeAccount: Account;
  onSelectAccount: (account: Account) => void;
  onOpenDashboard: () => void;
  onOpenStopwatch: (accountId: string) => void;
}

export const AccountDrawer: React.FC<AccountDrawerProps> = ({
  isOpen,
  onClose,
  accounts,
  activeAccount,
  onSelectAccount,
  onOpenDashboard,
  onOpenStopwatch,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex justify-start animate-in fade-in duration-200">
      <div className="w-80 max-w-[85vw] h-full bg-[#000000] border-r border-[#2f3336] p-4 flex flex-col justify-between overflow-y-auto">
        <div>
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-[#2f3336]">
            <h3 className="font-bold text-white text-base">Account Info</h3>
            <button
              onClick={onClose}
              className="p-1 text-neutral-400 hover:text-white rounded-full hover:bg-neutral-800 transition-colors"
            >
              <CloseIcon size={18} />
            </button>
          </div>

          {/* Active Profile Header Card */}
          <div className="py-4 border-b border-[#2f3336]">
            <div className="flex items-start justify-between">
              <img
                src={activeAccount.avatarUrl}
                alt={activeAccount.name}
                className="w-14 h-14 rounded-full object-cover border-2 border-[#1d9bf0]"
              />
              {activeAccount.isMain ? (
                <span className="px-2 py-0.5 rounded-full bg-[#1d9bf0]/20 text-[#1d9bf0] text-xs font-bold flex items-center space-x-1">
                  <ShieldCheck size={12} />
                  <span>Main Account</span>
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-300 text-xs font-medium">
                  Sub-account
                </span>
              )}
            </div>

            <div className="mt-2.5">
              <div className="font-bold text-white text-base leading-tight">
                {activeAccount.name}
              </div>
              <div className="text-xs text-neutral-400">@{activeAccount.handle}</div>
            </div>

            {activeAccount.bio && (
              <p className="text-xs text-neutral-300 mt-2 leading-relaxed">
                {activeAccount.bio}
              </p>
            )}

            {/* Stopwatch Time for Active Account */}
            <div className="mt-3 p-2.5 bg-[#16181c] rounded-xl border border-[#2f3336] flex items-center justify-between">
              <span className="text-xs text-neutral-400 flex items-center gap-1">
                <Timer size={13} className="text-[#1d9bf0]" />
                <span>Stopwatch Total:</span>
              </span>
              <span className="text-xs font-mono font-bold text-[#1d9bf0]">
                {formatTimeHoursMinutesSeconds(activeAccount.totalTimeSeconds)}
              </span>
            </div>
          </div>

          {/* Accounts Switcher Section */}
          <div className="pt-4">
            <div className="text-xs font-bold text-neutral-400 uppercase tracking-wider mb-2.5 flex items-center justify-between">
              <span>Switch Accounts ({accounts.length})</span>
            </div>

            <div className="space-y-1.5 max-h-[40vh] overflow-y-auto pr-1">
              {accounts.map((acc) => {
                const isCurrent = acc.id === activeAccount.id;
                return (
                  <button
                    key={acc.id}
                    onClick={() => {
                      onSelectAccount(acc);
                      onClose();
                    }}
                    className={`w-full flex items-center justify-between p-2.5 rounded-xl transition-all text-left border ${
                      isCurrent
                        ? 'bg-[#1d9bf0]/15 border-[#1d9bf0] text-white'
                        : 'bg-[#16181c] border-transparent hover:border-[#2f3336] text-neutral-300'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5 min-w-0">
                      <img
                        src={acc.avatarUrl}
                        alt={acc.name}
                        className="w-8 h-8 rounded-full object-cover shrink-0"
                      />
                      <div className="min-w-0 truncate">
                        <div className="text-xs font-bold text-white truncate flex items-center gap-1">
                          <span>{acc.name}</span>
                          {acc.isMain && (
                            <span className="text-[9px] bg-neutral-800 text-neutral-300 px-1 py-0.2 rounded font-bold">
                              M
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-neutral-400 truncate">
                          @{acc.handle} • {formatTimeHoursMinutesSeconds(acc.totalTimeSeconds)}
                        </div>
                      </div>
                    </div>

                    {isCurrent && <Check size={16} className="text-[#1d9bf0] shrink-0 ml-2" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="pt-4 border-t border-[#2f3336] space-y-2">
          <button
            onClick={() => {
              onClose();
              onOpenDashboard();
            }}
            className="w-full py-2.5 bg-[#16181c] hover:bg-[#202327] border border-[#2f3336] rounded-xl text-xs font-bold text-white flex items-center justify-center space-x-2 transition-colors"
          >
            <Layers size={14} className="text-[#1d9bf0]" />
            <span>Open Main Dashboard</span>
          </button>
        </div>
      </div>

      {/* Backdrop click closer */}
      <div className="flex-1" onClick={onClose} />
    </div>
  );
};
