'use client';

import React, { useState } from 'react';
import { X, CheckCircle, ArrowRight, DollarSign } from 'lucide-react';
import { GroupMember, Settlement } from '@/types';
import { formatCurrency, CURRENCY_SYMBOLS } from '@/lib/utils/formatters';

interface SettleUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  members: GroupMember[];
  baseCurrency: string;
  defaultFromUser?: string;
  defaultToUser?: string;
  defaultAmount?: number;
  onRecordSettlement: (settlement: Omit<Settlement, 'id' | 'created_at'>) => void;
}

export const SettleUpModal: React.FC<SettleUpModalProps> = ({
  isOpen,
  onClose,
  members,
  baseCurrency,
  defaultFromUser,
  defaultToUser,
  defaultAmount,
  onRecordSettlement,
}) => {
  const [fromUser, setFromUser] = useState(defaultFromUser || members[0]?.user_id || '');
  const [toUser, setToUser] = useState(defaultToUser || members[1]?.user_id || '');
  const [amount, setAmount] = useState<string>(defaultAmount ? defaultAmount.toString() : '');
  const [paymentMethod, setPaymentMethod] = useState('UPI / Cash');
  const [note, setNote] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount);
    if (!numericAmount || numericAmount <= 0) return;
    if (fromUser === toUser) return;

    onRecordSettlement({
      group_id: members[0]?.group_id || '',
      from_user: fromUser,
      to_user: toUser,
      amount: numericAmount,
      payment_method: paymentMethod,
      note: note.trim() || undefined,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-teal-500/20 overflow-hidden">
        <div className="ocean-gradient-header px-6 py-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-6 h-6 text-[#2EC4B6]" />
            <h2 className="text-xl font-bold">Record a Settlement</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-white/20 text-white/80 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Payer & Receiver selectors */}
          <div className="flex items-center gap-3">
            <div className="w-1/2">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#1B4965] mb-1">
                Payer (Who Paid)
              </label>
              <select
                value={fromUser}
                onChange={(e) => setFromUser(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white"
              >
                {members.map((m) => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.profile?.full_name}
                  </option>
                ))}
              </select>
            </div>

            <ArrowRight className="w-5 h-5 text-[#2EC4B6] shrink-0 mt-5" />

            <div className="w-1/2">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#1B4965] mb-1">
                Recipient (Who Got Paid)
              </label>
              <select
                value={toUser}
                onChange={(e) => setToUser(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white"
              >
                {members.map((m) => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.profile?.full_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Amount */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#1B4965] mb-1 flex items-center gap-1">
              <DollarSign className="w-3.5 h-3.5 text-[#2EC4B6]" />
              Settlement Amount ({baseCurrency}) *
            </label>
            <input
              type="number"
              step="0.01"
              required
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#2EC4B6] text-lg font-bold text-[#1B4965]"
            />
          </div>

          {/* Payment Method */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#1B4965] mb-1">
              Payment Method
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white"
            >
              <option value="UPI / GPay / PhonePe">UPI / GPay / PhonePe</option>
              <option value="Cash">Cash</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="PayPal / Venmo">PayPal / Venmo</option>
              <option value="Other">Other</option>
            </select>
          </div>

          {/* Note */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#1B4965] mb-1">
              Note (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Cleared Goa speedboat debt"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700"
            />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="w-1/2 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="w-1/2 py-2.5 rounded-xl bg-gradient-to-r from-[#1B4965] to-[#2EC4B6] text-white font-semibold shadow-md hover:shadow-lg transition-all"
            >
              Record Payment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
