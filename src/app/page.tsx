'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { GroupCard } from '@/components/groups/GroupCard';
import { CreateGroupModal } from '@/components/groups/CreateGroupModal';
import { useTripStore } from '@/lib/store/useTripStore';
import { calculateMemberNetBalances } from '@/lib/utils/debtSimplifier';
import { formatCurrency } from '@/lib/utils/formatters';
import { Compass, PlusCircle, Wallet, Palmtree, ArrowRight, KeyRound, Sparkles } from 'lucide-react';

export default function HomePage() {
  const {
    currentUser,
    groups,
    expenses,
    settlements,
    createGroup,
    addMemberToGroup,
    calculateOverallUserBalance,
    isLoaded,
    isLoadingAsync,
  } = useTripStore();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinError, setJoinError] = useState('');

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FDF6E3]">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#2EC4B6] border-t-transparent"></div>
      </div>
    );
  }

  const overallBalance = calculateOverallUserBalance();

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinError('');
    if (!joinCodeInput.trim()) return;

    const matchedGroup = groups.find(
      (g) => g.invite_code.toUpperCase() === joinCodeInput.trim().toUpperCase()
    );

    if (matchedGroup) {
      await addMemberToGroup(matchedGroup.id, currentUser);
      setJoinCodeInput('');
    } else {
      setJoinError('Invalid trip invite code. Please check and try again.');
    }
  };

  return (
    <div className="min-h-screen">
      <Navbar
        currentUser={currentUser}
        overallBalance={overallBalance}
        onOpenCreateGroup={() => setIsCreateModalOpen(true)}
      />

      <main className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        {/* Ocean Vacation Hero Banner */}
        <div className="ocean-gradient-header rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 -mr-10 -mt-10 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>

          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-teal-100 text-xs font-medium mb-3 backdrop-blur-md">
                <Palmtree className="w-3.5 h-3.5 text-[#2EC4B6]" />
                <span>Vacation Expense Splitter</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                Welcome, {currentUser.full_name.split(' ')[0]}! 🏖️
              </h1>
              <p className="text-teal-100/80 text-xs sm:text-sm mt-1 max-w-lg">
                Track shared beach villas, speedboat rides, and dinners with your trip buddies effortlessly.
              </p>
            </div>

            {/* Overall Net Balance Display */}
            <div className="bg-white/10 backdrop-blur-md p-5 rounded-2xl border border-white/20 shrink-0 w-full md:w-auto">
              <span className="text-xs uppercase tracking-widest text-teal-200 font-bold">
                Overall Net Balance
              </span>
              <p className="text-2xl sm:text-3xl font-extrabold mt-1">
                {overallBalance > 0
                  ? `+${formatCurrency(overallBalance)}`
                  : overallBalance < 0
                  ? formatCurrency(overallBalance)
                  : 'All Settled (₹0)'}
              </p>
              <p className="text-[11px] text-teal-100/70 mt-1">
                {overallBalance > 0
                  ? "You are owed money across your trips"
                  : overallBalance < 0
                  ? "You have pending balances to pay back"
                  : "All trip balances zeroed out"}
              </p>
            </div>
          </div>
        </div>

        {/* Quick Action Shortcuts */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center justify-between p-4 bg-white rounded-2xl border border-teal-500/20 shadow-sm hover:shadow-md hover:border-[#2EC4B6] transition-all text-left group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#E6F8F6] flex items-center justify-center text-[#1EA89C] group-hover:scale-105 transition-transform">
                <PlusCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-[#1B4965]">Start a New Trip</h3>
                <p className="text-xs text-slate-400">Create group & invite friends</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#1EA89C] transition-colors" />
          </button>

          <Link
            href="/personal-wallet"
            className="flex items-center justify-between p-4 bg-white rounded-2xl border border-teal-500/20 shadow-sm hover:shadow-md hover:border-[#2EC4B6] transition-all text-left group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 group-hover:scale-105 transition-transform">
                <Wallet className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-[#1B4965]">My Trip Wallet</h3>
                <p className="text-xs text-slate-400">Track personal solo cash budget</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-amber-600 transition-colors" />
          </Link>

          {/* Join trip with code inline form */}
          <form
            onSubmit={handleJoinByCode}
            className="p-4 bg-white rounded-2xl border border-teal-500/20 shadow-sm flex flex-col justify-center"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#2EC4B6]" />
                <span className="font-bold text-xs text-[#1B4965]">Join Trip with Code</span>
              </div>
              <button
                type="submit"
                disabled={isLoadingAsync}
                className="text-xs bg-[#1B4965] text-white px-3 py-1 rounded-lg font-semibold hover:bg-[#2EC4B6] transition-colors flex items-center gap-1"
              >
                {isLoadingAsync ? 'Joining...' : 'Join'}
              </button>
            </div>
            <input
              type="text"
              placeholder="Enter code e.g. GOABACH"
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value)}
              className="mt-2 w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs uppercase font-mono text-slate-800"
            />
            {joinError && <span className="text-[10px] text-red-500 mt-1">{joinError}</span>}
          </form>
        </div>

        {/* Trips List Section */}
        <div>
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-xl font-extrabold text-[#1B4965] flex items-center gap-2">
                <Compass className="w-6 h-6 text-[#2EC4B6]" />
                Your Trip Groups
              </h2>
              <p className="text-xs text-slate-500">Active vacation groups you belong to</p>
            </div>

            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="text-xs font-bold text-[#1EA89C] hover:underline flex items-center gap-1"
            >
              + Create Trip
            </button>
          </div>

          {groups.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-teal-500/15 shadow-sm space-y-3">
              <div className="w-16 h-16 rounded-3xl bg-[#E6F8F6] border border-teal-200 flex items-center justify-center text-3xl mx-auto shadow-inner">
                🏝️
              </div>
              <h3 className="font-bold text-lg text-[#1B4965]">No Trip Groups Yet</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Start your first trip group for your upcoming getaway or enter an invite code to join your friends!
              </p>
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#1B4965] to-[#2EC4B6] text-white text-xs font-bold shadow-md hover:shadow-lg transition-all"
              >
                + Create Your First Trip Group
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {groups.map((group) => {
                const groupExpenses = expenses.filter((e) => e.group_id === group.id);
                const groupSettlements = settlements.filter((s) => s.group_id === group.id);
                const members = group.members || [];
                const netMap = calculateMemberNetBalances(members, groupExpenses, groupSettlements);
                const userNet = netMap[currentUser.id] || 0;

                return <GroupCard key={group.id} group={group} userNetBalance={userNet} />;
              })}
            </div>
          )}
        </div>
      </main>

      {/* Create Group Modal */}
      <CreateGroupModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        isLoading={isLoadingAsync}
        onCreateGroup={createGroup}
      />
    </div>
  );
}
