/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Account,
  Tweet,
  subscribeAccounts,
  subscribeTweets,
  testFirestoreConnection,
  seedInitialDataIfEmpty,
  DEFAULT_MAIN_ACCOUNT,
} from './firebase';
import { PhoneContainer } from './components/PhoneContainer';
import { Header } from './components/Header';
import { Navbar, NavTab } from './components/Navbar';
import { FeedView } from './components/FeedView';
import { StopwatchView } from './components/StopwatchView';
import { DashboardView } from './components/DashboardView';
import { KotlinComposeViewer } from './components/KotlinComposeViewer';
import { AccountDrawer } from './components/AccountDrawer';
import { ComposeTweetModal } from './components/ComposeTweetModal';
import { formatTimeHoursMinutesSeconds } from './utils/formatters';

export default function App() {
  const [accounts, setAccounts] = useState<Account[]>([DEFAULT_MAIN_ACCOUNT]);
  const [tweets, setTweets] = useState<Tweet[]>([]);
  const [activeAccount, setActiveAccount] = useState<Account>(DEFAULT_MAIN_ACCOUNT);
  const [currentTab, setCurrentTab] = useState<NavTab>('feed');
  const [selectedAccountIdForStopwatch, setSelectedAccountIdForStopwatch] = useState<string>(
    DEFAULT_MAIN_ACCOUNT.id
  );

  // UI state
  const [isPhoneFrame, setIsPhoneFrame] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isComposeModalOpen, setIsComposeModalOpen] = useState(false);
  const [dbConnected, setDbConnected] = useState<boolean | null>(null);

  // Find the primary master account
  const mainAccount = accounts.find((a) => a.isMain) || accounts[0] || DEFAULT_MAIN_ACCOUNT;

  // Initialize and subscribe
  useEffect(() => {
    let unsubscribeAccounts: (() => void) | undefined;
    let unsubscribeTweets: (() => void) | undefined;

    async function init() {
      const connected = await testFirestoreConnection();
      setDbConnected(connected);
      await seedInitialDataIfEmpty();

      // Subscribe to real-time accounts
      unsubscribeAccounts = subscribeAccounts((loadedAccounts) => {
        if (loadedAccounts && loadedAccounts.length > 0) {
          setAccounts(loadedAccounts);
          // Keep activeAccount in sync with updated data (e.g. updated totalTimeSeconds)
          setActiveAccount((curr) => {
            const match = loadedAccounts.find((a) => a.id === curr.id);
            return match || loadedAccounts.find((a) => a.isMain) || loadedAccounts[0];
          });
        }
      });

      // Subscribe to real-time tweets
      unsubscribeTweets = subscribeTweets((loadedTweets) => {
        setTweets(loadedTweets);
      });
    }

    init();

    return () => {
      if (unsubscribeAccounts) unsubscribeAccounts();
      if (unsubscribeTweets) unsubscribeTweets();
    };
  }, []);

  // Handler to switch back to Main account
  const handleSwitchToMain = () => {
    if (mainAccount) {
      setActiveAccount(mainAccount);
    }
  };

  // Open dedicated stopwatch for a specific account
  const handleOpenStopwatchForAccount = (accountId: string) => {
    setSelectedAccountIdForStopwatch(accountId);
    // If not on main account, switch to main since only main account can run stopwatches
    if (!activeAccount.isMain) {
      handleSwitchToMain();
    }
    setCurrentTab('stopwatch');
  };

  // Navigate to post tweet as specific account
  const handleNavigateToCompose = (account: Account) => {
    setActiveAccount(account);
    setIsComposeModalOpen(true);
  };

  return (
    <PhoneContainer
      isPhoneFrame={isPhoneFrame}
      onToggleFrame={() => setIsPhoneFrame(!isPhoneFrame)}
    >
      {/* App Top Header Bar */}
      <Header
        activeAccount={activeAccount}
        onOpenAccountDrawer={() => setIsDrawerOpen(true)}
        onSwitchToMainAccount={handleSwitchToMain}
      />

      {/* Main Tab Screen View */}
      <main className="flex-1 flex flex-col overflow-hidden relative bg-black">
        {currentTab === 'feed' && (
          <FeedView
            accounts={accounts}
            activeAccount={activeAccount}
            onSwitchActiveAccount={(acc) => setActiveAccount(acc)}
            tweets={tweets}
            onOpenStopwatch={handleOpenStopwatchForAccount}
          />
        )}

        {currentTab === 'stopwatch' && (
          <StopwatchView
            accounts={accounts}
            activeAccount={activeAccount}
            mainAccount={mainAccount}
            onSwitchToMainAccount={handleSwitchToMain}
            selectedAccountIdForStopwatch={selectedAccountIdForStopwatch}
            onSelectAccountForStopwatch={(id) => setSelectedAccountIdForStopwatch(id)}
          />
        )}

        {currentTab === 'dashboard' && (
          <DashboardView
            accounts={accounts}
            activeAccount={activeAccount}
            mainAccount={mainAccount}
            onOpenStopwatchForAccount={handleOpenStopwatchForAccount}
            onSwitchActiveAccount={(acc) => setActiveAccount(acc)}
            onNavigateToCompose={handleNavigateToCompose}
          />
        )}

        {currentTab === 'kotlin' && (
          <div className="flex-1 p-3 pb-24 overflow-y-auto">
            <KotlinComposeViewer />
          </div>
        )}
      </main>

      {/* App Bottom Navigation Bar */}
      <Navbar
        currentTab={currentTab}
        onSelectTab={(tab) => setCurrentTab(tab)}
        onOpenQuickCompose={() => setIsComposeModalOpen(true)}
        isMainAccount={activeAccount.isMain}
      />

      {/* Slide-out Account Profile & Switcher Drawer */}
      <AccountDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        accounts={accounts}
        activeAccount={activeAccount}
        onSelectAccount={(acc) => setActiveAccount(acc)}
        onOpenDashboard={() => setCurrentTab('dashboard')}
        onOpenStopwatch={(accId) => handleOpenStopwatchForAccount(accId)}
      />

      {/* Quick Tweet Compose Modal */}
      <ComposeTweetModal
        isOpen={isComposeModalOpen}
        onClose={() => setIsComposeModalOpen(false)}
        accounts={accounts}
        activeAccount={activeAccount}
        onSelectAccount={(acc) => setActiveAccount(acc)}
      />
    </PhoneContainer>
  );
}
