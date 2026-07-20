'use client';

import React, { useState } from 'react';
import { X, Palmtree, Calendar, DollarSign, AlertCircle } from 'lucide-react';
import { CURRENCY_SYMBOLS } from '@/lib/utils/formatters';

interface CreateGroupModalProps {
  isOpen: boolean;
  onClose: () => void;
  isLoading?: boolean;
  onCreateGroup: (data: {
    name: string;
    cover_emoji: string;
    base_currency: string;
    start_date?: string;
    end_date?: string;
  }) => void;
}

const EMOJI_OPTIONS = ['🏖️', '⛰️', '🏄‍♂️', '🛥️', '🌴', '🍕', '🚗', '⛺', '✈️', '🍹'];

export const CreateGroupModal: React.FC<CreateGroupModalProps> = ({
  isOpen,
  onClose,
  isLoading = false,
  onCreateGroup,
}) => {
  const [name, setName] = useState('');
  const [coverEmoji, setCoverEmoji] = useState('🏖️');
  const [baseCurrency, setBaseCurrency] = useState('INR');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!name.trim()) {
      setErrorMsg('Please enter a trip name.');
      return;
    }

    if (startDate && endDate && new Date(startDate) > new Date(endDate)) {
      setErrorMsg('End date cannot be earlier than start date.');
      return;
    }

    onCreateGroup({
      name: name.trim(),
      cover_emoji: coverEmoji,
      base_currency: baseCurrency,
      start_date: startDate || undefined,
      end_date: endDate || undefined,
    });

    setName('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-teal-500/20 overflow-hidden">
        {/* Header */}
        <div className="ocean-gradient-header px-6 py-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Palmtree className="w-6 h-6 text-[#2EC4B6]" />
            <h2 className="text-xl font-bold">Create New Trip</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-white/20 text-white/80 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Cover Emoji Selection */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#1B4965] mb-2">
              Trip Icon / Emoji
            </label>
            <div className="flex flex-wrap gap-2">
              {EMOJI_OPTIONS.map((emoji) => (
                <button
                  type="button"
                  key={emoji}
                  onClick={() => setCoverEmoji(emoji)}
                  className={`w-10 h-10 rounded-xl text-xl flex items-center justify-center transition-all ${
                    coverEmoji === emoji
                      ? 'bg-[#E6F8F6] ring-2 ring-[#2EC4B6] scale-110'
                      : 'bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          {/* Trip Name */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#1B4965] mb-1.5">
              Trip Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Goa Sunset Vacation, Bali Getaway"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#2EC4B6] text-slate-800 font-medium"
            />
          </div>

          {/* Base Currency */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#1B4965] mb-1.5 flex items-center gap-1">
              <DollarSign className="w-3.5 h-3.5 text-[#2EC4B6]" />
              Trip Base Currency
            </label>
            <select
              value={baseCurrency}
              onChange={(e) => setBaseCurrency(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#2EC4B6] text-slate-800 font-medium bg-white"
            >
              {Object.keys(CURRENCY_SYMBOLS).map((code) => (
                <option key={code} value={code}>
                  {code} ({CURRENCY_SYMBOLS[code]})
                </option>
              ))}
            </select>
          </div>

          {/* Dates (Optional) */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#1B4965] mb-1.5 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-[#4FB8A6]" />
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#2EC4B6] text-xs font-medium text-slate-700"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#1B4965] mb-1.5 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-[#4FB8A6]" />
                End Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#2EC4B6] text-xs font-medium text-slate-700"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="w-1/2 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="w-1/2 py-2.5 rounded-xl bg-gradient-to-r from-[#1B4965] to-[#2EC4B6] text-white font-semibold shadow-md hover:shadow-lg transition-all flex items-center justify-center"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                'Create Trip'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
