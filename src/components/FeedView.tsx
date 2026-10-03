/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Heart,
  Repeat2,
  MessageCircle,
  Share,
  Image as ImageIcon,
  Trash2,
  Sparkles,
  Send,
  X as CloseIcon,
  CheckCircle2,
  Clock,
  ExternalLink,
  ChevronDown
} from 'lucide-react';
import { Account, Tweet, createTweet, likeTweet, retweetPost, deleteTweet } from '../firebase';
import { formatRelativeTime, formatTimeHoursMinutesSeconds } from '../utils/formatters';

interface FeedViewProps {
  accounts: Account[];
  activeAccount: Account;
  onSwitchActiveAccount: (account: Account) => void;
  tweets: Tweet[];
  onOpenStopwatch: (accountId: string) => void;
}

const PRESET_TWEET_IMAGES = [
  'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80',
];

export const FeedView: React.FC<FeedViewProps> = ({
  accounts,
  activeAccount,
  onSwitchActiveAccount,
  tweets,
  onOpenStopwatch,
}) => {
  const [activeTab, setActiveTab] = useState<'for_you' | 'following'>('for_you');
  const [tweetText, setTweetText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [isPosting, setIsPosting] = useState(false);
  const [likedTweetIds, setLikedTweetIds] = useState<Set<string>>(new Set());
  const [retweetedIds, setRetweetedIds] = useState<Set<string>>(new Set());
  const [showAccountMenu, setShowAccountMenu] = useState(false);

  // Handle image upload from user device
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageUrl(reader.result as string);
        setShowImagePicker(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePostTweet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tweetText.trim() && !imageUrl) return;

    setIsPosting(true);
    const newTweet: Tweet = {
      id: `tweet-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      accountId: activeAccount.id,
      accountName: activeAccount.name,
      accountHandle: activeAccount.handle,
      accountAvatar: activeAccount.avatarUrl,
      content: tweetText.trim(),
      imageUrl: imageUrl.trim() || undefined,
      likes: 0,
      retweets: 0,
      createdAt: new Date().toISOString(),
    };

    try {
      await createTweet(newTweet);
      setTweetText('');
      setImageUrl('');
      setShowImagePicker(false);
    } catch (err) {
      console.error('Failed to post tweet:', err);
      alert('Could not publish tweet to Firebase. Please try again.');
    } finally {
      setIsPosting(false);
    }
  };

  const handleLike = async (tweetId: string) => {
    const alreadyLiked = likedTweetIds.has(tweetId);
    setLikedTweetIds((prev) => {
      const next = new Set(prev);
      if (alreadyLiked) next.delete(tweetId);
      else next.add(tweetId);
      return next;
    });

    try {
      await likeTweet(tweetId, alreadyLiked ? -1 : 1);
    } catch (err) {
      console.error('Failed to update like:', err);
    }
  };

  const handleRetweet = async (tweetId: string) => {
    const alreadyRetweeted = retweetedIds.has(tweetId);
    setRetweetedIds((prev) => {
      const next = new Set(prev);
      if (alreadyRetweeted) next.delete(tweetId);
      else next.add(tweetId);
      return next;
    });

    try {
      await retweetPost(tweetId, alreadyRetweeted ? -1 : 1);
    } catch (err) {
      console.error('Failed to update retweet:', err);
    }
  };

  const handleDeleteTweet = async (tweet: Tweet) => {
    if (!confirm('Are you sure you want to delete this tweet?')) return;
    try {
      await deleteTweet(tweet.id);
    } catch (err) {
      console.error('Failed to delete tweet:', err);
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-y-auto pb-24 text-white">
      {/* Top Header Tabs */}
      <div className="sticky top-0 bg-black/90 backdrop-blur-md z-10 border-b border-[#2f3336]">
        {/* Posting Identity Indicator */}
        <div className="px-4 py-2 bg-[#16181c] border-b border-[#2f3336] flex items-center justify-between text-xs">
          <div className="flex items-center space-x-2">
            <span className="text-neutral-400">Posting as:</span>
            <div className="relative">
              <button
                onClick={() => setShowAccountMenu(!showAccountMenu)}
                className="flex items-center space-x-1.5 font-bold text-white bg-[#202327] hover:bg-[#2a2e33] px-2.5 py-1 rounded-full transition-colors border border-[#2f3336]"
              >
                <img
                  src={activeAccount.avatarUrl}
                  alt={activeAccount.name}
                  className="w-4 h-4 rounded-full object-cover"
                />
                <span className="truncate max-w-[110px]">@{activeAccount.handle}</span>
                <ChevronDown size={12} className="text-neutral-400" />
              </button>

              {/* Account Dropdown Switcher */}
              {showAccountMenu && (
                <div className="absolute left-0 mt-1 w-56 bg-[#16181c] border border-[#2f3336] rounded-2xl p-1.5 shadow-2xl z-30 animate-in fade-in">
                  <div className="text-[10px] text-neutral-400 font-semibold px-2.5 py-1 uppercase">
                    Switch Posting Identity
                  </div>
                  {accounts.map((acc) => (
                    <button
                      key={acc.id}
                      onClick={() => {
                        onSwitchActiveAccount(acc);
                        setShowAccountMenu(false);
                      }}
                      className={`w-full flex items-center space-x-2 p-2 rounded-xl text-left transition-colors ${
                        acc.id === activeAccount.id
                          ? 'bg-[#1d9bf0]/20 text-[#1d9bf0]'
                          : 'hover:bg-[#202327] text-white'
                      }`}
                    >
                      <img src={acc.avatarUrl} alt={acc.name} className="w-6 h-6 rounded-full object-cover" />
                      <div className="truncate flex-1">
                        <div className="text-xs font-bold leading-tight truncate">{acc.name}</div>
                        <div className="text-[11px] text-neutral-400 leading-tight">@{acc.handle}</div>
                      </div>
                      {acc.isMain && (
                        <span className="text-[9px] bg-neutral-800 text-neutral-300 px-1 py-0.5 rounded font-bold">
                          MAIN
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Quick stopwatch button for active account */}
          <button
            onClick={() => onOpenStopwatch(activeAccount.id)}
            title="Open stopwatch for this account"
            className="flex items-center space-x-1 text-neutral-400 hover:text-[#1d9bf0] transition-colors font-mono text-[11px]"
          >
            <Clock size={12} />
            <span>{formatTimeHoursMinutesSeconds(activeAccount.totalTimeSeconds)}</span>
          </button>
        </div>

        {/* For You / Following Tabs */}
        <div className="flex text-sm font-bold">
          <button
            onClick={() => setActiveTab('for_you')}
            className={`flex-1 py-3 text-center transition-colors relative ${
              activeTab === 'for_you' ? 'text-white' : 'text-neutral-500 hover:text-neutral-300'
            }`}
          >
            <span>For you</span>
            {activeTab === 'for_you' && (
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-12 h-1 bg-[#1d9bf0] rounded-full" />
            )}
          </button>
          <button
            onClick={() => setActiveTab('following')}
            className={`flex-1 py-3 text-center transition-colors relative ${
              activeTab === 'following' ? 'text-white' : 'text-neutral-500 hover:text-neutral-300'
            }`}
          >
            <span>Following</span>
            {activeTab === 'following' && (
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-16 h-1 bg-[#1d9bf0] rounded-full" />
            )}
          </button>
        </div>
      </div>

      {/* Tweet Composer Box (In-Feed) */}
      <div className="p-4 border-b border-[#2f3336] bg-black">
        <div className="flex space-x-3">
          <img
            src={activeAccount.avatarUrl}
            alt={activeAccount.name}
            className="w-10 h-10 rounded-full object-cover border border-[#2f3336]"
          />
          <div className="flex-1">
            <textarea
              placeholder={`What is happening?! Post as @${activeAccount.handle}...`}
              value={tweetText}
              onChange={(e) => setTweetText(e.target.value)}
              maxLength={280}
              rows={2}
              className="w-full bg-transparent text-sm text-white placeholder-neutral-500 focus:outline-none resize-none"
            />

            {/* Attached Image Preview */}
            {imageUrl && (
              <div className="relative mt-2 rounded-2xl overflow-hidden border border-[#2f3336] max-h-60 bg-neutral-900">
                <img src={imageUrl} alt="Attached" className="w-full object-cover max-h-60" />
                <button
                  type="button"
                  onClick={() => setImageUrl('')}
                  className="absolute top-2 right-2 p-1.5 bg-black/70 hover:bg-black text-white rounded-full transition-colors"
                >
                  <CloseIcon size={16} />
                </button>
              </div>
            )}

            {/* Image Picker Panel */}
            {showImagePicker && (
              <div className="mt-3 p-3 bg-[#16181c] rounded-2xl border border-[#2f3336] space-y-2">
                <div className="text-xs text-neutral-400 font-medium">Attach an Image:</div>
                <div className="flex items-center space-x-2">
                  <label className="cursor-pointer px-3 py-1.5 bg-[#202327] hover:bg-[#2a2e33] text-white text-xs font-semibold rounded-xl border border-[#2f3336] flex items-center space-x-1.5">
                    <ImageIcon size={14} className="text-[#1d9bf0]" />
                    <span>Upload Device Photo</span>
                    <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                  </label>

                  <button
                    type="button"
                    onClick={() => setShowImagePicker(false)}
                    className="text-xs text-neutral-400 hover:text-white px-2 py-1"
                  >
                    Cancel
                  </button>
                </div>

                <div className="pt-1">
                  <span className="text-[11px] text-neutral-500 block mb-1">Or choose photo preset:</span>
                  <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                    {PRESET_TWEET_IMAGES.map((img, i) => (
                      <img
                        key={i}
                        src={img}
                        alt="preset"
                        onClick={() => {
                          setImageUrl(img);
                          setShowImagePicker(false);
                        }}
                        className="w-14 h-14 rounded-lg object-cover cursor-pointer border border-[#2f3336] hover:border-[#1d9bf0] transition-colors shrink-0"
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Composer Footer Actions */}
            <div className="flex items-center justify-between mt-3 pt-2 border-t border-[#2f3336]/60">
              <div className="flex items-center space-x-1">
                <button
                  type="button"
                  onClick={() => setShowImagePicker(!showImagePicker)}
                  className="p-2 text-[#1d9bf0] hover:bg-[#1d9bf0]/10 rounded-full transition-colors"
                  title="Attach image"
                >
                  <ImageIcon size={18} />
                </button>
              </div>

              <div className="flex items-center space-x-3">
                {tweetText.length > 0 && (
                  <span className="text-xs text-neutral-500 font-mono">
                    {280 - tweetText.length}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handlePostTweet}
                  disabled={isPosting || (!tweetText.trim() && !imageUrl)}
                  className="px-4 py-1.5 bg-[#1d9bf0] hover:bg-[#1a8cd8] text-white text-xs font-bold rounded-full transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center space-x-1.5 shadow-md shadow-[#1d9bf0]/20"
                >
                  <Send size={13} />
                  <span>{isPosting ? 'Posting...' : 'Post'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tweets Timeline Feed */}
      <div className="divide-y divide-[#2f3336]">
        {tweets.length === 0 ? (
          <div className="p-8 text-center text-neutral-500 text-sm">
            <Sparkles size={32} className="mx-auto mb-2 opacity-30 text-[#1d9bf0]" />
            <p className="font-semibold text-neutral-300">No tweets yet!</p>
            <p className="text-xs text-neutral-500 mt-1">
              Be the first to post using the composer above.
            </p>
          </div>
        ) : (
          tweets.map((tweet) => {
            const isLiked = likedTweetIds.has(tweet.id);
            const isRetweeted = retweetedIds.has(tweet.id);
            const isAuthor = tweet.accountId === activeAccount.id || activeAccount.isMain;

            return (
              <article
                key={tweet.id}
                className="p-4 hover:bg-[#16181c]/40 transition-colors flex space-x-3"
              >
                {/* Author Avatar */}
                <img
                  src={tweet.accountAvatar}
                  alt={tweet.accountName}
                  className="w-10 h-10 rounded-full object-cover border border-[#2f3336] shrink-0"
                />

                {/* Tweet Body */}
                <div className="flex-1 min-w-0">
                  {/* Author Line */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-1.5 min-w-0">
                      <span className="font-bold text-sm text-white truncate">
                        {tweet.accountName}
                      </span>
                      <span className="text-[#1d9bf0] text-xs">✓</span>
                      <span className="text-neutral-500 text-xs truncate">
                        @{tweet.accountHandle}
                      </span>
                      <span className="text-neutral-500 text-xs">·</span>
                      <span className="text-neutral-500 text-xs whitespace-nowrap">
                        {formatRelativeTime(tweet.createdAt)}
                      </span>
                    </div>

                    {isAuthor && (
                      <button
                        onClick={() => handleDeleteTweet(tweet)}
                        className="text-neutral-500 hover:text-[#f4212e] p-1 rounded-full transition-colors"
                        title="Delete tweet"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>

                  {/* Content text */}
                  {tweet.content && (
                    <p className="text-sm text-neutral-200 mt-1.5 leading-normal whitespace-pre-wrap break-words">
                      {tweet.content}
                    </p>
                  )}

                  {/* Attached Image */}
                  {tweet.imageUrl && (
                    <div className="mt-2.5 rounded-2xl overflow-hidden border border-[#2f3336] bg-neutral-900 max-h-80">
                      <img
                        src={tweet.imageUrl}
                        alt="Post media"
                        className="w-full object-cover max-h-80 hover:opacity-95 transition-opacity"
                        loading="lazy"
                      />
                    </div>
                  )}

                  {/* Tweet Action Bar (Reply, Retweet, Like, Share) */}
                  <div className="flex items-center justify-between text-neutral-500 mt-3 max-w-md text-xs">
                    {/* Reply */}
                    <button className="flex items-center space-x-1.5 hover:text-[#1d9bf0] transition-colors group">
                      <div className="p-1.5 rounded-full group-hover:bg-[#1d9bf0]/10">
                        <MessageCircle size={15} />
                      </div>
                      <span>2</span>
                    </button>

                    {/* Retweet */}
                    <button
                      onClick={() => handleRetweet(tweet.id)}
                      className={`flex items-center space-x-1.5 transition-colors group ${
                        isRetweeted ? 'text-[#00ba7c]' : 'hover:text-[#00ba7c]'
                      }`}
                    >
                      <div className="p-1.5 rounded-full group-hover:bg-[#00ba7c]/10">
                        <Repeat2 size={16} />
                      </div>
                      <span>{tweet.retweets + (isRetweeted ? 1 : 0)}</span>
                    </button>

                    {/* Like */}
                    <button
                      onClick={() => handleLike(tweet.id)}
                      className={`flex items-center space-x-1.5 transition-colors group ${
                        isLiked ? 'text-[#f4212e]' : 'hover:text-[#f4212e]'
                      }`}
                    >
                      <div className="p-1.5 rounded-full group-hover:bg-[#f4212e]/10">
                        <Heart
                          size={15}
                          fill={isLiked ? '#f4212e' : 'none'}
                          className={isLiked ? 'scale-110 transition-transform' : ''}
                        />
                      </div>
                      <span>{tweet.likes + (isLiked ? 1 : 0)}</span>
                    </button>

                    {/* Share */}
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(window.location.href);
                        alert('Link copied to clipboard!');
                      }}
                      className="p-1.5 hover:text-[#1d9bf0] hover:bg-[#1d9bf0]/10 rounded-full transition-colors"
                      title="Share post"
                    >
                      <Share size={15} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};
