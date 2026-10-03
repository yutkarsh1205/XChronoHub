/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  Square,
  RotateCcw,
  PlusCircle,
  Trash2,
  Clock,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  History,
  Tag,
  ChevronDown
} from 'lucide-react';
import {
  Account,
  TimeLog,
  addAccountTimeLog,
  deleteAccountTimeLog,
  subscribeAccountTimeLogs
} from '../firebase';
import { formatMillisecondsToDisplay, formatTimeHoursMinutesSeconds, formatRelativeTime } from '../utils/formatters';

interface StopwatchViewProps {
  accounts: Account[];
  activeAccount: Account;
  mainAccount: Account | null;
  onSwitchToMainAccount: () => void;
  selectedAccountIdForStopwatch?: string;
  onSelectAccountForStopwatch: (accountId: string) => void;
}

export const StopwatchView: React.FC<StopwatchViewProps> = ({
  accounts,
  activeAccount,
  mainAccount,
  onSwitchToMainAccount,
  selectedAccountIdForStopwatch,
  onSelectAccountForStopwatch,
}) => {
  // Check if current user is the main account
  const isAuthorized = activeAccount.isMain;

  // Selected target account for stopwatch
  const targetAccount = accounts.find((a) => a.id === selectedAccountIdForStopwatch) ||
    accounts.find((a) => !a.isMain) ||
    accounts[0];

  // Stopwatch state
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedMillis, setElapsedMillis] = useState(0);
  const [laps, setLaps] = useState<number[]>([]);

  // Modal when stopped
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [stoppedSeconds, setStoppedSeconds] = useState(0);
  const [sessionNote, setSessionNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Time logs for the selected account
  const [timeLogs, setTimeLogs] = useState<TimeLog[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);

  const startTimeRef = useRef<number>(0);
  const animFrameRef = useRef<number | null>(null);

  // Listen to logs for selected account
  useEffect(() => {
    if (!targetAccount) return;
    setIsLoadingLogs(true);
    const unsubscribe = subscribeAccountTimeLogs(
      targetAccount.id,
      (logs) => {
        setTimeLogs(logs);
        setIsLoadingLogs(false);
      },
      () => setIsLoadingLogs(false)
    );
    return () => unsubscribe();
  }, [targetAccount?.id]);

  // Stopwatch timer loop
  useEffect(() => {
    if (isRunning) {
      startTimeRef.current = performance.now() - elapsedMillis;
      const tick = () => {
        setElapsedMillis(performance.now() - startTimeRef.current);
        animFrameRef.current = requestAnimationFrame(tick);
      };
      animFrameRef.current = requestAnimationFrame(tick);
    } else if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
    }
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isRunning]);

  const handleStart = () => {
    setIsRunning(true);
  };

  const handlePause = () => {
    setIsRunning(false);
  };

  const handleReset = () => {
    setIsRunning(false);
    setElapsedMillis(0);
    setLaps([]);
  };

  const handleLap = () => {
    if (isRunning && elapsedMillis > 0) {
      setLaps((prev) => [elapsedMillis, ...prev]);
    }
  };

  // Called when STOP button is clicked
  const handleStop = () => {
    setIsRunning(false);
    const totalSec = Math.floor(elapsedMillis / 1000);
    if (totalSec <= 0) {
      // Very short click, just reset
      setElapsedMillis(0);
      return;
    }
    setStoppedSeconds(totalSec);
    setShowConfirmModal(true);
  };

  // User selects "Add to Account Total"
  const handleConfirmAddLog = async () => {
    if (!targetAccount) return;
    setIsSubmitting(true);
    try {
      await addAccountTimeLog(targetAccount.id, stoppedSeconds, sessionNote.trim());
      setShowConfirmModal(false);
      setElapsedMillis(0);
      setSessionNote('');
      setLaps([]);
    } catch (err) {
      console.error('Failed to add log:', err);
      alert('Could not save log to Firestore. Please check connection.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // User selects "Delete / Discard Log"
  const handleDiscardLog = () => {
    setShowConfirmModal(false);
    setElapsedMillis(0);
    setSessionNote('');
    setLaps([]);
  };

  const handleDeleteExistingLog = async (log: TimeLog) => {
    if (!confirm(`Delete this log of ${formatTimeHoursMinutesSeconds(log.durationSeconds)}? It will be deducted from @${targetAccount.handle}'s total.`)) {
      return;
    }
    try {
      await deleteAccountTimeLog(targetAccount.id, log.id, log.durationSeconds);
    } catch (err) {
      console.error('Failed to delete log:', err);
    }
  };

  const timeDisplay = formatMillisecondsToDisplay(elapsedMillis);

  // If active user is not the main account, block and show switch prompt
  if (!isAuthorized) {
    return (
      <div className="flex-1 p-6 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center mb-4">
          <ShieldAlert size={32} />
        </div>
        <h2 className="text-xl font-bold text-white mb-2">Restricted Access</h2>
        <p className="text-neutral-400 text-sm max-w-sm mb-6 leading-relaxed">
          Stopwatches are strictly managed by your <strong className="text-white">Main Account</strong>.
          You are currently acting as <strong className="text-[#1d9bf0]">@{activeAccount.handle}</strong>.
        </p>
        <button
          onClick={onSwitchToMainAccount}
          className="px-6 py-3 bg-[#1d9bf0] hover:bg-[#1a8cd8] text-white font-bold rounded-full transition-all flex items-center space-x-2"
        >
          <CheckCircle2 size={18} />
          <span>Switch to Main Account</span>
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-y-auto pb-24 text-white">
      {/* Header bar */}
      <div className="px-4 py-3 border-b border-[#2f3336] sticky top-0 bg-black/90 backdrop-blur-md z-10 flex items-center justify-between">
        <div>
          <h1 className="text-base font-bold flex items-center gap-1.5">
            <span>Account Dedicated Stopwatch</span>
            <span className="text-[10px] bg-[#1d9bf0]/20 text-[#1d9bf0] px-2 py-0.5 rounded-full font-semibold">
              Master Admin
            </span>
          </h1>
          <p className="text-xs text-neutral-400">
            Control time tracking for each managed profile
          </p>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Account Selector Bar */}
        <div className="bg-[#16181c] rounded-2xl p-3 border border-[#2f3336]">
          <label className="text-xs text-neutral-400 font-medium block mb-2">
            SELECT ACCOUNT TO TRACK:
          </label>
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            {accounts.map((acc) => {
              const isSelected = acc.id === targetAccount?.id;
              return (
                <button
                  key={acc.id}
                  onClick={() => onSelectAccountForStopwatch(acc.id)}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-xl text-left border transition-all shrink-0 ${
                    isSelected
                      ? 'bg-[#1d9bf0]/20 border-[#1d9bf0] text-white'
                      : 'bg-[#202327] border-transparent text-neutral-400 hover:text-white hover:border-[#2f3336]'
                  }`}
                >
                  <img
                    src={acc.avatarUrl}
                    alt={acc.name}
                    className="w-7 h-7 rounded-full object-cover border border-[#2f3336]"
                  />
                  <div>
                    <div className="text-xs font-bold leading-tight truncate max-w-[100px]">
                      {acc.name}
                    </div>
                    <div className="text-[11px] text-neutral-400">
                      @{acc.handle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Account Overview Card */}
        {targetAccount && (
          <div className="bg-gradient-to-br from-[#16181c] to-[#0f1419] rounded-2xl p-4 border border-[#2f3336] flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <img
                src={targetAccount.avatarUrl}
                alt={targetAccount.name}
                className="w-12 h-12 rounded-full object-cover border-2 border-[#1d9bf0]"
              />
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="font-bold text-sm text-white">{targetAccount.name}</h3>
                  {targetAccount.isMain && (
                    <span className="text-[10px] bg-neutral-800 text-neutral-300 px-1.5 py-0.5 rounded font-bold">
                      MAIN
                    </span>
                  )}
                </div>
                <p className="text-xs text-neutral-400">@{targetAccount.handle}</p>
              </div>
            </div>

            <div className="text-right">
              <div className="text-[11px] text-neutral-400 uppercase font-semibold">
                Account Total Time
              </div>
              <div className="text-base font-extrabold text-[#1d9bf0] tracking-wide font-mono">
                {formatTimeHoursMinutesSeconds(targetAccount.totalTimeSeconds)}
              </div>
            </div>
          </div>
        )}

        {/* Big Stopwatch Display */}
        <div className="bg-[#0b0e11] rounded-3xl p-6 border border-[#2f3336] flex flex-col items-center justify-center shadow-inner relative overflow-hidden">
          {/* Subtle pulse ring when running */}
          {isRunning && (
            <div className="absolute inset-0 border-2 border-[#1d9bf0]/20 rounded-3xl animate-pulse pointer-events-none" />
          )}

          <div className="text-xs font-mono uppercase tracking-widest text-neutral-400 mb-2 flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                isRunning ? 'bg-[#00ba7c] animate-ping' : 'bg-neutral-600'
              }`}
            />
            <span>{isRunning ? 'RECORDING TIME' : elapsedMillis > 0 ? 'PAUSED' : 'READY'}</span>
          </div>

          {/* Time Digits */}
          <div className="flex items-baseline space-x-1 my-3 font-mono">
            <div className="text-4xl sm:text-5xl font-black text-white tracking-tight">
              {timeDisplay.hours}:{timeDisplay.minutes}:{timeDisplay.seconds}
            </div>
            <div className="text-xl sm:text-2xl font-bold text-[#1d9bf0] tracking-tight">
              .{timeDisplay.hundredths}
            </div>
          </div>

          {/* Stopwatch Controls */}
          <div className="flex items-center space-x-3 mt-4 w-full max-w-xs">
            {!isRunning ? (
              <button
                onClick={handleStart}
                className="flex-1 py-3 px-4 bg-[#00ba7c] hover:bg-[#00a36c] text-white font-bold rounded-full transition-all flex items-center justify-center space-x-2 shadow-lg shadow-[#00ba7c]/20 cursor-pointer active:scale-95"
              >
                <Play size={18} fill="currentColor" />
                <span>{elapsedMillis > 0 ? 'Resume' : 'Start'}</span>
              </button>
            ) : (
              <button
                onClick={handlePause}
                className="flex-1 py-3 px-4 bg-amber-500 hover:bg-amber-600 text-black font-bold rounded-full transition-all flex items-center justify-center space-x-2 cursor-pointer active:scale-95"
              >
                <Pause size={18} fill="currentColor" />
                <span>Pause</span>
              </button>
            )}

            {/* STOP Button (Triggers add/delete confirmation) */}
            <button
              onClick={handleStop}
              disabled={elapsedMillis === 0}
              className={`flex-1 py-3 px-4 font-bold rounded-full transition-all flex items-center justify-center space-x-2 active:scale-95 ${
                elapsedMillis > 0
                  ? 'bg-[#f4212e] hover:bg-[#e0202d] text-white shadow-lg shadow-[#f4212e]/20 cursor-pointer'
                  : 'bg-neutral-800 text-neutral-600 cursor-not-allowed'
              }`}
            >
              <Square size={16} fill="currentColor" />
              <span>Stop</span>
            </button>

            {/* Reset button */}
            <button
              onClick={handleReset}
              disabled={elapsedMillis === 0}
              title="Reset timer without logging"
              className="p-3 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded-full transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <RotateCcw size={18} />
            </button>
          </div>
        </div>

        {/* Past Activity Logs Section for Target Account */}
        <div className="bg-[#16181c] rounded-2xl p-4 border border-[#2f3336]">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <History size={16} className="text-[#1d9bf0]" />
              <h4 className="text-sm font-bold text-white">
                Logged Sessions for @{targetAccount?.handle}
              </h4>
            </div>
            <span className="text-xs text-neutral-400 font-mono">
              {timeLogs.length} session{timeLogs.length === 1 ? '' : 's'}
            </span>
          </div>

          {isLoadingLogs ? (
            <div className="py-6 text-center text-xs text-neutral-400">Loading sessions...</div>
          ) : timeLogs.length === 0 ? (
            <div className="py-8 text-center text-neutral-400 text-xs">
              <Clock size={28} className="mx-auto mb-2 opacity-30" />
              <p>No logged sessions yet for @{targetAccount?.handle}.</p>
              <p className="text-neutral-400 mt-1">
                Start the stopwatch above and press Stop to record your first time log!
              </p>
            </div>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {timeLogs.map((log) => (
                <div
                  key={log.id}
                  className="bg-[#202327] rounded-xl p-3 flex items-center justify-between border border-[#2f3336]/50 hover:border-[#2f3336] transition-colors"
                >
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-mono font-bold text-sm text-[#00ba7c]">
                        +{formatTimeHoursMinutesSeconds(log.durationSeconds)}
                      </span>
                      {log.note && (
                        <span className="text-xs bg-neutral-800 text-neutral-300 px-2 py-0.5 rounded-md flex items-center gap-1">
                          <Tag size={10} className="text-[#1d9bf0]" />
                          <span>{log.note}</span>
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-neutral-400 mt-0.5">
                      {formatRelativeTime(log.timestamp)} •{' '}
                      {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>

                  <button
                    onClick={() => handleDeleteExistingLog(log)}
                    title="Delete log and subtract from account total"
                    className="p-1.5 text-neutral-400 hover:text-[#f4212e] hover:bg-[#f4212e]/10 rounded-lg transition-colors"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* CRITICAL MODAL DIALOG: STOPPED TIMER PROMPT TO ADD OR DELETE LOG */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#16181c] border border-[#2f3336] rounded-3xl p-6 w-full max-w-sm shadow-2xl text-left animate-in fade-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-full bg-[#1d9bf0]/20 text-[#1d9bf0] flex items-center justify-center mb-4">
              <Clock size={24} />
            </div>

            <h3 className="text-lg font-bold text-white mb-1">
              Stopwatch Stopped
            </h3>
            <p className="text-xs text-neutral-400 mb-4">
              Session duration:{' '}
              <strong className="text-white font-mono font-bold text-sm">
                {formatTimeHoursMinutesSeconds(stoppedSeconds)}
              </strong>
            </p>

            <div className="bg-[#202327] rounded-xl p-3 mb-4 border border-[#2f3336]">
              <p className="text-xs text-neutral-300 leading-relaxed">
                Do you want to <strong className="text-[#00ba7c]">ADD</strong> this session to{' '}
                <strong className="text-white">@{targetAccount?.handle}</strong>'s total logged time, or{' '}
                <strong className="text-[#f4212e]">DELETE</strong> it?
              </p>
            </div>

            {/* Optional Note */}
            <div className="mb-5">
              <label className="text-xs text-neutral-400 block mb-1 font-medium">
                Activity Note (Optional):
              </label>
              <input
                type="text"
                placeholder="e.g. Drafting tweet, Community Space, Research"
                value={sessionNote}
                onChange={(e) => setSessionNote(e.target.value)}
                maxLength={60}
                className="w-full bg-[#0a0d10] border border-[#2f3336] rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-600 focus:outline-none focus:border-[#1d9bf0]"
              />
            </div>

            {/* Decision Buttons */}
            <div className="space-y-2">
              <button
                onClick={handleConfirmAddLog}
                disabled={isSubmitting}
                className="w-full py-3 bg-[#1d9bf0] hover:bg-[#1a8cd8] text-white font-bold rounded-full text-xs transition-all flex items-center justify-center space-x-2 cursor-pointer shadow-lg shadow-[#1d9bf0]/20 disabled:opacity-50"
              >
                <PlusCircle size={16} />
                <span>
                  {isSubmitting
                    ? 'Adding to Total...'
                    : `Add to Total (+${formatTimeHoursMinutesSeconds(stoppedSeconds)})`}
                </span>
              </button>

              <button
                onClick={handleDiscardLog}
                disabled={isSubmitting}
                className="w-full py-2.5 bg-transparent hover:bg-[#f4212e]/10 text-[#f4212e] font-semibold rounded-full text-xs transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                <Trash2 size={15} />
                <span>Delete / Discard Log</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
