/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  X as CloseIcon,
  Image as ImageIcon,
  Send,
  Sparkles,
  ChevronDown
} from 'lucide-react';
import { Account, Tweet, createTweet } from '../firebase';

interface ComposeTweetModalProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: Account[];
  activeAccount: Account;
  onSelectAccount: (account: Account) => void;
}

const PRESET_TWEET_IMAGES = [
  'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80',
];

export const ComposeTweetModal: React.FC<ComposeTweetModalProps> = ({
  isOpen,
  onClose,
  accounts,
  activeAccount,
  onSelectAccount,
}) => {
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [showImageOptions, setShowImageOptions] = useState(false);
  const [showAccountDropdown, setShowAccountDropdown] = useState(false);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageUrl(reader.result as string);
        setShowImageOptions(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePost = async () => {
    if (!content.trim() && !imageUrl) return;

    setIsPosting(true);
    const newTweet: Tweet = {
      id: `tweet-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      accountId: activeAccount.id,
      accountName: activeAccount.name,
      accountHandle: activeAccount.handle,
      accountAvatar: activeAccount.avatarUrl,
      content: content.trim(),
      imageUrl: imageUrl.trim() || undefined,
      likes: 0,
      retweets: 0,
      createdAt: new Date().toISOString(),
    };

    try {
      await createTweet(newTweet);
      setContent('');
      setImageUrl('');
      onClose();
    } catch (err) {
      console.error(err);
      alert('Could not publish post. Please check connection.');
    } finally {
      setIsPosting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div className="bg-[#000000] border border-[#2f3336] rounded-3xl w-full max-w-lg p-5 flex flex-col max-h-[90vh] shadow-2xl text-left overflow-y-auto">
        {/* Top Bar */}
        <div className="flex items-center justify-between pb-3 border-b border-[#2f3336]">
          <button
            onClick={onClose}
            className="p-1 text-neutral-400 hover:text-white rounded-full transition-colors"
          >
            <CloseIcon size={20} />
          </button>

          {/* Account Selector Pill */}
          <div className="relative">
            <button
              onClick={() => setShowAccountDropdown(!showAccountDropdown)}
              className="flex items-center space-x-1.5 px-3 py-1 bg-[#16181c] hover:bg-[#202327] border border-[#2f3336] rounded-full text-xs text-white"
            >
              <img
                src={activeAccount.avatarUrl}
                alt={activeAccount.name}
                className="w-4 h-4 rounded-full object-cover"
              />
              <span className="font-semibold max-w-[120px] truncate">@{activeAccount.handle}</span>
              <ChevronDown size={12} className="text-neutral-500" />
            </button>

            {showAccountDropdown && (
              <div className="absolute right-0 mt-1 w-52 bg-[#16181c] border border-[#2f3336] rounded-2xl p-1 shadow-2xl z-30">
                {accounts.map((acc) => (
                  <button
                    key={acc.id}
                    onClick={() => {
                      onSelectAccount(acc);
                      setShowAccountDropdown(false);
                    }}
                    className={`w-full flex items-center space-x-2 p-2 rounded-xl text-left text-xs ${
                      acc.id === activeAccount.id ? 'bg-[#1d9bf0]/20 text-[#1d9bf0]' : 'text-white hover:bg-[#202327]'
                    }`}
                  >
                    <img src={acc.avatarUrl} alt={acc.name} className="w-5 h-5 rounded-full object-cover" />
                    <span className="truncate flex-1 font-semibold">{acc.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Content Area */}
        <div className="py-4 flex space-x-3">
          <img
            src={activeAccount.avatarUrl}
            alt={activeAccount.name}
            className="w-10 h-10 rounded-full object-cover border border-[#2f3336]"
          />
          <div className="flex-1">
            <textarea
              autoFocus
              placeholder="What is happening?!"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              maxLength={280}
              rows={4}
              className="w-full bg-transparent text-sm text-white placeholder-neutral-500 focus:outline-none resize-none leading-relaxed"
            />

            {/* Image Preview */}
            {imageUrl && (
              <div className="relative mt-2 rounded-2xl overflow-hidden border border-[#2f3336] max-h-56 bg-neutral-900">
                <img src={imageUrl} alt="Attached" className="w-full object-cover max-h-56" />
                <button
                  onClick={() => setImageUrl('')}
                  className="absolute top-2 right-2 p-1.5 bg-black/80 hover:bg-black text-white rounded-full"
                >
                  <CloseIcon size={16} />
                </button>
              </div>
            )}

            {/* Image attachment options */}
            {showImageOptions && (
              <div className="mt-3 p-3 bg-[#16181c] rounded-2xl border border-[#2f3336] space-y-2">
                <div className="text-xs text-neutral-400 font-medium">Add Media:</div>
                <div className="flex items-center space-x-2">
                  <label className="cursor-pointer px-3 py-1.5 bg-[#202327] hover:bg-[#2a2e33] text-white text-xs font-semibold rounded-xl border border-[#2f3336] flex items-center space-x-1.5">
                    <ImageIcon size={14} className="text-[#1d9bf0]" />
                    <span>Upload Image</span>
                    <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                  </label>
                  <button
                    onClick={() => setShowImageOptions(false)}
                    className="text-xs text-neutral-400 hover:text-white"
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
                          setShowImageOptions(false);
                        }}
                        className="w-14 h-14 rounded-lg object-cover cursor-pointer border border-[#2f3336] hover:border-[#1d9bf0] shrink-0"
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Toolbar */}
        <div className="pt-3 border-t border-[#2f3336] flex items-center justify-between">
          <button
            onClick={() => setShowImageOptions(!showImageOptions)}
            className="p-2 text-[#1d9bf0] hover:bg-[#1d9bf0]/10 rounded-full transition-colors"
            title="Attach Image"
          >
            <ImageIcon size={20} />
          </button>

          <div className="flex items-center space-x-3">
            <span className="text-xs text-neutral-500 font-mono">
              {280 - content.length}
            </span>
            <button
              onClick={handlePost}
              disabled={isPosting || (!content.trim() && !imageUrl)}
              className="px-5 py-2 bg-[#1d9bf0] hover:bg-[#1a8cd8] text-white text-xs font-bold rounded-full transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center space-x-1.5 shadow-lg shadow-[#1d9bf0]/20"
            >
              <Send size={13} />
              <span>{isPosting ? 'Posting...' : 'Post'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
