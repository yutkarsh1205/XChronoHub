/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  UserPlus,
  Timer,
  Send,
  Sparkles,
  ShieldCheck,
  Check,
  Clock,
  Layers,
  BarChart3,
  ExternalLink,
  ChevronRight,
  Plus
} from 'lucide-react';
import { Account, addAccount } from '../firebase';
import { formatTimeHoursMinutesSeconds } from '../utils/formatters';

interface DashboardViewProps {
  accounts: Account[];
  activeAccount: Account;
  mainAccount: Account | null;
  onOpenStopwatchForAccount: (accountId: string) => void;
  onSwitchActiveAccount: (account: Account) => void;
  onNavigateToCompose: (account: Account) => void;
}

const PRESET_AVATARS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=150&q=80',
  'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=150&q=80',
  'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=150&q=80',
  'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=150&q=80',
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  accounts,
  activeAccount,
  mainAccount,
  onOpenStopwatchForAccount,
  onSwitchActiveAccount,
  onNavigateToCompose,
}) => {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [bio, setBio] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState(PRESET_AVATARS[0]);
  const [customAvatarUrl, setCustomAvatarUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Calculate cumulative stats
  const totalStopwatchSeconds = accounts.reduce((sum, acc) => sum + (acc.totalTimeSeconds || 0), 0);
  const subAccountsCount = accounts.filter((a) => !a.isMain).length;

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanHandle = handle.trim().replace(/^@/, '').toLowerCase().replace(/[^a-z0-9_]/g, '');
    const cleanName = name.trim();

    if (!cleanName || !cleanHandle) {
      setErrorMsg('Please enter both name and handle.');
      return;
    }

    if (accounts.some((a) => a.handle.toLowerCase() === cleanHandle)) {
      setErrorMsg(`@${cleanHandle} is already registered.`);
      return;
    }

    setIsSubmitting(true);
    const newAccount: Account = {
      id: `acc-${Date.now()}-${cleanHandle}`,
      name: cleanName,
      handle: cleanHandle,
      avatarUrl: customAvatarUrl.trim() || selectedAvatar,
      bio: bio.trim() || 'X Account managed via Master Dashboard.',
      isMain: false,
      totalTimeSeconds: 0,
      createdAt: new Date().toISOString(),
      verified: false,
    };

    try {
      await addAccount(newAccount);
      setName('');
      setHandle('');
      setBio('');
      setCustomAvatarUrl('');
      setShowCreateModal(false);
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to create account in Firestore. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-y-auto pb-24 text-white">
      {/* Header bar */}
      <div className="px-4 py-3 border-b border-[#2f3336] sticky top-0 bg-black/90 backdrop-blur-md z-10 flex items-center justify-between">
        <div>
          <h1 className="text-base font-bold flex items-center gap-1.5">
            <span>Main Account Dashboard</span>
            <ShieldCheck size={16} className="text-[#1d9bf0]" />
          </h1>
          <p className="text-xs text-neutral-400">
            Control room for all managed profiles & stopwatches
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="px-3.5 py-1.5 bg-[#1d9bf0] hover:bg-[#1a8cd8] text-white text-xs font-bold rounded-full transition-all flex items-center space-x-1.5 cursor-pointer shadow-md shadow-[#1d9bf0]/20"
        >
          <UserPlus size={14} />
          <span>Add Account</span>
        </button>
      </div>

      <div className="p-4 space-y-4">
        {/* Main Account Control Status Card */}
        <div className="bg-gradient-to-r from-[#16181c] to-[#0f1419] rounded-2xl p-4 border border-[#2f3336] relative overflow-hidden">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <div className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded-full bg-[#1d9bf0]/20 text-[#1d9bf0] text-[11px] font-semibold">
                <ShieldCheck size={12} />
                <span>Master Controller Active</span>
              </div>
              <h2 className="text-sm font-bold text-white pt-1">
                {mainAccount?.name || 'Main Account'} (@{mainAccount?.handle || 'master_admin'})
              </h2>
              <p className="text-xs text-neutral-400 max-w-sm">
                From here you can create sub-accounts, start their dedicated stopwatches, and post tweets under any profile.
              </p>
            </div>
            <img
              src={mainAccount?.avatarUrl}
              alt="Main Avatar"
              className="w-12 h-12 rounded-full object-cover border-2 border-[#1d9bf0]"
            />
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 gap-3 mt-4 pt-3 border-t border-[#2f3336]">
            <div className="bg-[#202327] rounded-xl p-2.5">
              <span className="text-[11px] text-neutral-400 block">Managed Profiles</span>
              <span className="text-lg font-bold text-white font-mono">{accounts.length}</span>
              <span className="text-[10px] text-neutral-400 ml-1">({subAccountsCount} sub)</span>
            </div>
            <div className="bg-[#202327] rounded-xl p-2.5">
              <span className="text-[11px] text-neutral-400 block">Total Tracked Time</span>
              <span className="text-lg font-bold text-[#1d9bf0] font-mono">
                {formatTimeHoursMinutesSeconds(totalStopwatchSeconds)}
              </span>
            </div>
          </div>
        </div>

        {/* Section Title */}
        <div className="flex items-center justify-between pt-1">
          <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
            <Layers size={16} className="text-neutral-400" />
            <span>Managed Accounts ({accounts.length})</span>
          </h3>
          <span className="text-xs text-neutral-400">
            Click 'Stopwatch' to run session
          </span>
        </div>

        {/* Accounts List */}
        <div className="space-y-3">
          {accounts.map((acc) => {
            const isCurrentActive = acc.id === activeAccount.id;

            return (
              <div
                key={acc.id}
                className={`bg-[#16181c] rounded-2xl p-4 border transition-all ${
                  isCurrentActive
                    ? 'border-[#1d9bf0] shadow-md shadow-[#1d9bf0]/10'
                    : 'border-[#2f3336] hover:border-neutral-700'
                }`}
              >
                {/* Account Header */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <img
                      src={acc.avatarUrl}
                      alt={acc.name}
                      className="w-12 h-12 rounded-full object-cover border border-[#2f3336]"
                    />
                    <div>
                      <div className="flex items-center space-x-1.5">
                        <span className="font-bold text-sm text-white">{acc.name}</span>
                        {acc.isMain && (
                          <span className="text-[10px] bg-[#1d9bf0]/20 text-[#1d9bf0] px-1.5 py-0.2 rounded font-bold">
                            MAIN
                          </span>
                        )}
                        {acc.verified && (
                          <span className="text-[#1d9bf0] text-xs">✓</span>
                        )}
                      </div>
                      <div className="text-xs text-neutral-400">@{acc.handle}</div>
                    </div>
                  </div>

                  {isCurrentActive && (
                    <span className="text-[11px] bg-[#00ba7c]/20 text-[#00ba7c] px-2 py-0.5 rounded-full font-semibold">
                      Posting Active
                    </span>
                  )}
                </div>

                {acc.bio && (
                  <p className="text-xs text-neutral-300 mt-2.5 line-clamp-2">
                    {acc.bio}
                  </p>
                )}

                {/* Total Stopwatch Time Badge */}
                <div className="bg-[#202327] rounded-xl p-2.5 mt-3 flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-xs text-neutral-300">
                    <Timer size={15} className="text-[#1d9bf0]" />
                    <span className="text-neutral-400">Account Stopwatch Total:</span>
                  </div>
                  <div className="font-mono font-bold text-sm text-[#1d9bf0]">
                    {formatTimeHoursMinutesSeconds(acc.totalTimeSeconds)}
                  </div>
                </div>

                {/* Action buttons */}
                <div className="grid grid-cols-2 gap-2 mt-3">
                  {/* Dedicated Stopwatch Launch Button */}
                  <button
                    onClick={() => onOpenStopwatchForAccount(acc.id)}
                    className="py-2 px-3 bg-[#202327] hover:bg-[#2a2e33] text-white text-xs font-semibold rounded-xl transition-colors flex items-center justify-center space-x-1.5 border border-[#2f3336]"
                  >
                    <Clock size={14} className="text-amber-400" />
                    <span>Run Stopwatch</span>
                  </button>

                  {/* Switch to Post as Account */}
                  <button
                    onClick={() => onNavigateToCompose(acc)}
                    className="py-2 px-3 bg-[#1d9bf0] hover:bg-[#1a8cd8] text-white text-xs font-semibold rounded-xl transition-colors flex items-center justify-center space-x-1.5"
                  >
                    <Send size={13} />
                    <span>Post Tweet</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* CREATE NEW ACCOUNT MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#16181c] border border-[#2f3336] rounded-3xl p-6 w-full max-w-sm shadow-2xl text-left animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-white mb-1">
              Create New X Account
            </h3>
            <p className="text-xs text-neutral-400 mb-4">
              Add a new persona or brand profile. Each profile gets its own dedicated stopwatch.
            </p>

            {errorMsg && (
              <div className="p-2.5 bg-[#f4212e]/10 border border-[#f4212e]/30 rounded-xl text-xs text-[#f4212e] mb-3">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleCreateAccount} className="space-y-3.5">
              <div>
                <label className="text-xs text-neutral-400 block mb-1 font-medium">
                  Display Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Design Daily, AI Reporter"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={50}
                  required
                  className="w-full bg-[#0a0d10] border border-[#2f3336] rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-600 focus:outline-none focus:border-[#1d9bf0]"
                />
              </div>

              <div>
                <label className="text-xs text-neutral-400 block mb-1 font-medium">
                  Handle (@) *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-xs text-neutral-500 font-mono">@</span>
                  <input
                    type="text"
                    placeholder="design_daily"
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    maxLength={30}
                    required
                    className="w-full bg-[#0a0d10] border border-[#2f3336] rounded-xl pl-7 pr-3 py-2 text-xs text-white placeholder-neutral-600 focus:outline-none focus:border-[#1d9bf0]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-neutral-400 block mb-1 font-medium">
                  Bio / Description
                </label>
                <textarea
                  placeholder="Tell followers what this account is about..."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={160}
                  rows={2}
                  className="w-full bg-[#0a0d10] border border-[#2f3336] rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-600 focus:outline-none focus:border-[#1d9bf0] resize-none"
                />
              </div>

              {/* Avatar Picker */}
              <div>
                <label className="text-xs text-neutral-400 block mb-1.5 font-medium">
                  Select Profile Avatar
                </label>
                <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                  {PRESET_AVATARS.map((url, i) => (
                    <button
                      type="button"
                      key={i}
                      onClick={() => {
                        setSelectedAvatar(url);
                        setCustomAvatarUrl('');
                      }}
                      className={`relative rounded-full shrink-0 p-0.5 border-2 transition-all ${
                        selectedAvatar === url && !customAvatarUrl
                          ? 'border-[#1d9bf0] scale-105'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={url} alt="preset" className="w-10 h-10 rounded-full object-cover" />
                      {selectedAvatar === url && !customAvatarUrl && (
                        <div className="absolute inset-0 bg-[#1d9bf0]/30 rounded-full flex items-center justify-center">
                          <Check size={12} className="text-white" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>

                <div className="mt-2">
                  <input
                    type="url"
                    placeholder="Or paste custom image URL..."
                    value={customAvatarUrl}
                    onChange={(e) => setCustomAvatarUrl(e.target.value)}
                    className="w-full bg-[#0a0d10] border border-[#2f3336] rounded-xl px-3 py-1.5 text-xs text-white placeholder-neutral-600 focus:outline-none focus:border-[#1d9bf0]"
                  />
                </div>
              </div>

              <div className="pt-2 space-y-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 bg-[#1d9bf0] hover:bg-[#1a8cd8] text-white font-bold rounded-full text-xs transition-all flex items-center justify-center space-x-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Plus size={16} />
                  <span>{isSubmitting ? 'Creating Profile...' : 'Save & Add Account'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="w-full py-2 text-neutral-400 hover:text-white text-xs font-semibold rounded-full transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
