/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Smartphone, Monitor, Wifi, Battery, Signal, Sparkles } from 'lucide-react';

interface PhoneContainerProps {
  children: React.ReactNode;
  isPhoneFrame: boolean;
  onToggleFrame: () => void;
}

export const PhoneContainer: React.FC<PhoneContainerProps> = ({
  children,
  isPhoneFrame,
  onToggleFrame,
}) => {
  const [time, setTime] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }));
    };
    updateTime();
    const interval = setInterval(updateTime, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-[#07090b] flex flex-col items-center justify-center sm:p-4 text-white">
      {/* Top Bar with View Mode Switcher & Jetpack Compose Indicator */}
      <div className="w-full max-w-4xl px-4 py-2 flex items-center justify-between text-xs text-neutral-400 mb-2">
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 rounded-full bg-[#00ba7c] animate-pulse" />
          <span className="font-semibold text-neutral-200">Firebase Firestore Real-time</span>
          <span className="hidden sm:inline text-neutral-600">|</span>
          <span className="hidden sm:inline text-neutral-400 text-[11px]">
            Jetpack Compose Architecture
          </span>
        </div>

        <button
          onClick={onToggleFrame}
          className="flex items-center space-x-1.5 px-3 py-1.5 bg-[#16181c] hover:bg-[#202327] border border-[#2f3336] rounded-full text-xs text-neutral-300 hover:text-white transition-all shadow-sm"
          title="Toggle phone frame mockup"
        >
          {isPhoneFrame ? (
            <>
              <Monitor size={14} className="text-[#1d9bf0]" />
              <span>Full Screen View</span>
            </>
          ) : (
            <>
              <Smartphone size={14} className="text-[#1d9bf0]" />
              <span>Phone Frame View</span>
            </>
          )}
        </button>
      </div>

      {/* Main Container */}
      <div
        className={`w-full transition-all duration-300 ${
          isPhoneFrame
            ? 'max-w-[420px] h-[870px] max-h-[95vh] rounded-[48px] border-[10px] border-[#1e2329] shadow-[0_25px_60px_-15px_rgba(0,0,0,0.9),0_0_50px_rgba(29,155,240,0.15)] ring-1 ring-white/10 relative overflow-hidden flex flex-col bg-black'
            : 'max-w-2xl min-h-[90vh] rounded-3xl border border-[#2f3336] shadow-2xl flex flex-col bg-black overflow-hidden'
        }`}
      >
        {/* Android / Phone Status Bar */}
        {isPhoneFrame && (
          <div className="h-9 px-6 bg-black flex items-center justify-between text-xs text-neutral-400 shrink-0 select-none z-30">
            <span className="font-medium text-white text-[12px] font-mono tracking-tight">{time || '9:41'}</span>

            {/* Front Camera Punch-hole */}
            <div className="w-3.5 h-3.5 rounded-full bg-neutral-900 border border-neutral-800 shadow-inner flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-[#050505]" />
            </div>

            <div className="flex items-center space-x-1.5 text-[11px]">
              <Signal size={12} className="text-white" />
              <Wifi size={12} className="text-white" />
              <Battery size={13} className="text-white" />
            </div>
          </div>
        )}

        {/* Content App Frame */}
        <div className="flex-1 flex flex-col overflow-hidden relative">
          {children}
        </div>

        {/* Bottom Home Indicator Bar on phone */}
        {isPhoneFrame && (
          <div className="h-4 bg-black flex items-center justify-center shrink-0 z-30 pointer-events-none">
            <div className="w-32 h-1 bg-neutral-700 rounded-full" />
          </div>
        )}
      </div>
    </div>
  );
};
