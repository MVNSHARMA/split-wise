'use client';

import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { ArrowRight, CheckCircle2, RefreshCw, Zap, ShieldCheck } from 'lucide-react';
import { GroupMember, Expense, Settlement } from '@/types';
import { formatCurrency } from '@/lib/utils/formatters';
import {
  calculateMemberNetBalances,
  calculatePairwiseBalances,
  calculateSimplifiedDebts,
} from '@/lib/utils/debtSimplifier';
import { SettleUpModal } from './SettleUpModal';

interface BalancesTabProps {
  members: GroupMember[];
  expenses: Expense[];
  settlements: Settlement[];
  currentUserId: string;
  baseCurrency: string;
  onRecordSettlement: (settlement: Omit<Settlement, 'id' | 'created_at'>) => void;
}

export const BalancesTab: React.FC<BalancesTabProps> = ({
  members,
  expenses,
  settlements,
  currentUserId,
  baseCurrency,
  onRecordSettlement,
}) => {
  const [isSettleModalOpen, setIsSettleModalOpen] = useState(false);
  const [selectedFromUser, setSelectedFromUser] = useState('');
  const [selectedToUser, setSelectedToUser] = useState('');
  const [selectedAmount, setSelectedAmount] = useState(0);

  const netBalances = calculateMemberNetBalances(members, expenses, settlements);
  const pairwiseBalances = calculatePairwiseBalances(currentUserId, members, expenses, settlements);
  const simplifiedDebts = calculateSimplifiedDebts(members, expenses, settlements);

  // Map member names
  const memberMap: Record<string, GroupMember> = {};
  members.forEach((m) => (memberMap[m.user_id] = m));

  const handleOpenSettleModal = (fromId: string, toId: string, amt: number) => {
    setSelectedFromUser(fromId);
    setSelectedToUser(toId);
    setSelectedAmount(amt);
    setIsSettleModalOpen(true);
  };

  const handleSettlementSuccess = (data: Omit<Settlement, 'id' | 'created_at'>) => {
    onRecordSettlement(data);
    // Fire celebratory confetti!
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#4FB8A6', '#2EC4B6', '#1B4965', '#FF6B6B'],
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 1. Pairwise Personal Balances View */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-teal-500/20 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-lg text-[#1B4965] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#2EC4B6]" />
              Your Pairwise Balances
            </h3>
            <p className="text-xs text-slate-500">Collapsed single net numbers per trip member</p>
          </div>

          <button
            onClick={() => handleOpenSettleModal(currentUserId, members.find((m) => m.user_id !== currentUserId)?.user_id || '', 0)}
            className="px-3.5 py-1.5 rounded-xl bg-[#1B4965] hover:bg-[#2EC4B6] text-white text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Settle Up</span>
          </button>
        </div>

        <div className="divide-y divide-slate-100">
          {pairwiseBalances.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No other members in this group yet.</p>
          ) : (
            pairwiseBalances.map((item) => {
              const member = memberMap[item.other_user_id];
              const net = item.net_amount;

              return (
                <div key={item.other_user_id} className="py-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <img
                      src={member?.profile?.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${item.other_user_id}`}
                      alt={item.other_user_name}
                      className="w-10 h-10 rounded-full object-cover border border-teal-200"
                    />
                    <div>
                      <h4 className="font-bold text-sm text-[#1B4965]">{item.other_user_name}</h4>
                      <p className="text-xs text-slate-500">
                        {net > 0 ? (
                          <span className="text-[#1EA89C] font-semibold">Owes you {formatCurrency(net, baseCurrency)}</span>
                        ) : net < 0 ? (
                          <span className="text-[#D94A4A] font-semibold">
                            You owe {formatCurrency(Math.abs(net), baseCurrency)}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-medium">Settled up (₹0)</span>
                        )}
                      </p>
                    </div>
                  </div>

                  {net !== 0 && (
                    <button
                      onClick={() =>
                        net < 0
                          ? handleOpenSettleModal(currentUserId, item.other_user_id, Math.abs(net))
                          : handleOpenSettleModal(item.other_user_id, currentUserId, net)
                      }
                      className="px-3 py-1.5 rounded-lg border border-teal-300 text-[#1EA89C] hover:bg-[#E6F8F6] text-xs font-semibold transition-colors"
                    >
                      Settle Up
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 2. Group Debt Simplification Plan */}
      <div className="bg-gradient-to-br from-[#1B4965] to-[#0F2C3D] rounded-3xl p-5 sm:p-6 text-white shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-lg flex items-center gap-2">
              <Zap className="w-5 h-5 text-[#2EC4B6]" />
              Smart Debt Simplification
            </h3>
            <p className="text-xs text-teal-200/80">
              Graph algorithm minimizing total group payments
            </p>
          </div>
          <span className="text-[11px] bg-white/10 px-2.5 py-1 rounded-full text-teal-200 font-mono">
            {simplifiedDebts.length} payment{simplifiedDebts.length === 1 ? '' : 's'} needed
          </span>
        </div>

        {simplifiedDebts.length === 0 ? (
          <div className="py-6 text-center bg-white/5 rounded-2xl border border-white/10">
            <CheckCircle2 className="w-10 h-10 text-[#2EC4B6] mx-auto mb-2" />
            <p className="font-bold text-sm text-teal-100">Everyone is completely settled up!</p>
            <p className="text-xs text-teal-200/60 mt-1">No pending debts in this trip group.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {simplifiedDebts.map((s, idx) => (
              <div
                key={idx}
                className="bg-white/10 backdrop-blur-md rounded-2xl p-3.5 border border-white/10 flex items-center justify-between text-xs sm:text-sm"
              >
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-100">{s.from_name}</span>
                  <span className="text-teal-300 font-medium">pays</span>
                  <ArrowRight className="w-4 h-4 text-[#2EC4B6]" />
                  <span className="font-bold text-slate-100">{s.to_name}</span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-extrabold text-[#2EC4B6] text-base">
                    {formatCurrency(s.amount, baseCurrency)}
                  </span>
                  <button
                    onClick={() => handleOpenSettleModal(s.from_user, s.to_user, s.amount)}
                    className="px-2.5 py-1 rounded-lg bg-[#2EC4B6] hover:bg-[#25ab9f] text-[#0F2C3D] font-bold text-xs shadow transition-all"
                  >
                    Pay
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. Member Net Overview Grid */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-teal-500/20 shadow-sm">
        <h3 className="font-bold text-base text-[#1B4965] mb-3">Group Net Overview</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {members.map((m) => {
            const net = netBalances[m.user_id] || 0;
            return (
              <div key={m.user_id} className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-center">
                <img
                  src={m.profile?.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${m.user_id}`}
                  alt={m.profile?.full_name}
                  className="w-10 h-10 rounded-full mx-auto mb-1.5 object-cover"
                />
                <p className="font-bold text-xs text-[#1B4965] truncate">{m.profile?.full_name}</p>
                <p
                  className={`text-xs font-extrabold mt-1 ${
                    net > 0 ? 'text-[#1EA89C]' : net < 0 ? 'text-[#D94A4A]' : 'text-slate-400'
                  }`}
                >
                  {net > 0
                    ? `+${formatCurrency(net, baseCurrency)}`
                    : net < 0
                    ? formatCurrency(net, baseCurrency)
                    : '₹0'}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Settlement Modal */}
      <SettleUpModal
        isOpen={isSettleModalOpen}
        onClose={() => setIsSettleModalOpen(false)}
        members={members}
        baseCurrency={baseCurrency}
        defaultFromUser={selectedFromUser}
        defaultToUser={selectedToUser}
        defaultAmount={selectedAmount}
        onRecordSettlement={handleSettlementSuccess}
      />
    </div>
  );
};
