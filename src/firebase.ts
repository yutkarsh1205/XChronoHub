/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp, getApps } from 'firebase/app';
import {
  getFirestore,
  doc,
  getDocFromServer,
  collection,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
  increment,
  query,
  orderBy,
  getDocs
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

// Initialize Firestore with configured databaseId
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: 'local-main-user',
      email: null,
      emailVerified: true,
      isAnonymous: true,
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Test connection on boot
export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    console.log('Firebase Firestore connection verified.');
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firebase client is offline, using cache.');
    } else {
      console.log('Test doc check completed or initiated.');
    }
    return true;
  }
}

// Interfaces
export interface Account {
  id: string;
  name: string;
  handle: string;
  avatarUrl: string;
  bio: string;
  isMain: boolean;
  totalTimeSeconds: number;
  createdAt: string;
  verified?: boolean;
}

export interface TimeLog {
  id: string;
  accountId: string;
  durationSeconds: number;
  note?: string;
  timestamp: string;
}

export interface Tweet {
  id: string;
  accountId: string;
  accountName: string;
  accountHandle: string;
  accountAvatar: string;
  content: string;
  imageUrl?: string;
  likes: number;
  retweets: number;
  createdAt: string;
}

// Initial seed accounts if none exist
export const DEFAULT_MAIN_ACCOUNT: Account = {
  id: 'main-admin-01',
  name: 'Master Account',
  handle: 'master_admin',
  avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
  bio: 'Main controller account. Manages sub-accounts, tweets, and stopwatch time tracking.',
  isMain: true,
  totalTimeSeconds: 1450,
  createdAt: new Date().toISOString(),
  verified: true,
};

export const INITIAL_DEMO_ACCOUNTS: Account[] = [
  DEFAULT_MAIN_ACCOUNT,
  {
    id: 'sub-tech-02',
    name: 'Tech Insider',
    handle: 'tech_insider',
    avatarUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=150&q=80',
    bio: 'Breaking tech news, AI developments, and developer insights.',
    isMain: false,
    totalTimeSeconds: 3600,
    createdAt: new Date().toISOString(),
    verified: true,
  },
  {
    id: 'sub-crypto-03',
    name: 'Macro Trends',
    handle: 'macro_insights',
    avatarUrl: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=150&q=80',
    bio: 'Global financial analysis, market commentary & economy graphs.',
    isMain: false,
    totalTimeSeconds: 1820,
    createdAt: new Date().toISOString(),
    verified: false,
  },
];

export const INITIAL_DEMO_TWEETS: Tweet[] = [
  {
    id: 'tweet-demo-1',
    accountId: 'main-admin-01',
    accountName: 'Master Account',
    accountHandle: 'master_admin',
    accountAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
    content: 'Welcome to the X Multi-Account Hub! 🚀 You can switch between any account, track individual task timers via the dedicated stopwatch, and post text & image tweets seamlessly.',
    imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
    likes: 42,
    retweets: 12,
    createdAt: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 'tweet-demo-2',
    accountId: 'sub-tech-02',
    accountName: 'Tech Insider',
    accountHandle: 'tech_insider',
    accountAvatar: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=150&q=80',
    content: 'Jetpack Compose + Kotlin + Firebase backend makes building reactive mobile apps an absolute pleasure. Real-time Firestore sync enabled!',
    imageUrl: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80',
    likes: 89,
    retweets: 24,
    createdAt: new Date(Date.now() - 7200000).toISOString(),
  }
];

// Helper to seed initial data if empty
export async function seedInitialDataIfEmpty() {
  try {
    const accountsRef = collection(db, 'accounts');
    const snap = await getDocs(accountsRef);
    if (snap.empty) {
      console.log('Seeding initial demo accounts into Firestore...');
      for (const acc of INITIAL_DEMO_ACCOUNTS) {
        await setDoc(doc(db, 'accounts', acc.id), acc);
      }
      for (const tw of INITIAL_DEMO_TWEETS) {
        await setDoc(doc(db, 'tweets', tw.id), tw);
      }
    }
  } catch (err) {
    console.warn('Initial seeding note:', err);
  }
}

// Accounts listener
export function subscribeAccounts(onData: (accounts: Account[]) => void, onError?: (err: unknown) => void) {
  const colPath = 'accounts';
  return onSnapshot(
    collection(db, colPath),
    (snapshot) => {
      const accounts: Account[] = [];
      snapshot.forEach((docSnap) => {
        accounts.push(docSnap.data() as Account);
      });
      // Sort main first, then by creation
      accounts.sort((a, b) => (b.isMain ? 1 : 0) - (a.isMain ? 1 : 0));
      onData(accounts);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, colPath);
      if (onError) onError(err);
    }
  );
}

// Create new account
export async function addAccount(account: Account): Promise<void> {
  const path = `accounts/${account.id}`;
  try {
    await setDoc(doc(db, 'accounts', account.id), account);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// Update account time total
export async function updateAccountTotalTime(accountId: string, addedSeconds: number): Promise<void> {
  const path = `accounts/${accountId}`;
  try {
    await updateDoc(doc(db, 'accounts', accountId), {
      totalTimeSeconds: increment(addedSeconds)
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// Add a time log to an account's subcollection and increment account total
export async function addAccountTimeLog(
  accountId: string,
  durationSeconds: number,
  note: string = ''
): Promise<string> {
  const logId = `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const logPath = `accounts/${accountId}/timeLogs/${logId}`;
  const logData: TimeLog = {
    id: logId,
    accountId,
    durationSeconds,
    note,
    timestamp: new Date().toISOString(),
  };

  try {
    // 1. Write the log doc
    await setDoc(doc(db, 'accounts', accountId, 'timeLogs', logId), logData);
    // 2. Increment account total time
    await updateAccountTotalTime(accountId, durationSeconds);
    return logId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, logPath);
    throw error;
  }
}

// Delete a time log and subtract from account total
export async function deleteAccountTimeLog(
  accountId: string,
  logId: string,
  durationSeconds: number
): Promise<void> {
  const logPath = `accounts/${accountId}/timeLogs/${logId}`;
  try {
    await deleteDoc(doc(db, 'accounts', accountId, 'timeLogs', logId));
    await updateAccountTotalTime(accountId, -durationSeconds);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, logPath);
  }
}

// Subscribe to time logs for an account
export function subscribeAccountTimeLogs(
  accountId: string,
  onData: (logs: TimeLog[]) => void,
  onError?: (err: unknown) => void
) {
  const colPath = `accounts/${accountId}/timeLogs`;
  const q = query(collection(db, 'accounts', accountId, 'timeLogs'), orderBy('timestamp', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const logs: TimeLog[] = [];
      snapshot.forEach((d) => logs.push(d.data() as TimeLog));
      onData(logs);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, colPath);
      if (onError) onError(err);
    }
  );
}

// Subscribe to tweets
export function subscribeTweets(onData: (tweets: Tweet[]) => void, onError?: (err: unknown) => void) {
  const colPath = 'tweets';
  const q = query(collection(db, colPath), orderBy('createdAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const tweets: Tweet[] = [];
      snapshot.forEach((d) => tweets.push(d.data() as Tweet));
      onData(tweets);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, colPath);
      if (onError) onError(err);
    }
  );
}

// Create Tweet
export async function createTweet(tweet: Tweet): Promise<void> {
  const path = `tweets/${tweet.id}`;
  try {
    await setDoc(doc(db, 'tweets', tweet.id), tweet);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// Like Tweet
export async function likeTweet(tweetId: string, delta: number = 1): Promise<void> {
  const path = `tweets/${tweetId}`;
  try {
    await updateDoc(doc(db, 'tweets', tweetId), {
      likes: increment(delta)
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// Retweet
export async function retweetPost(tweetId: string, delta: number = 1): Promise<void> {
  const path = `tweets/${tweetId}`;
  try {
    await updateDoc(doc(db, 'tweets', tweetId), {
      retweets: increment(delta)
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// Delete Tweet
export async function deleteTweet(tweetId: string): Promise<void> {
  const path = `tweets/${tweetId}`;
  try {
    await deleteDoc(doc(db, 'tweets', tweetId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
