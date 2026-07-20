'use client';

import React from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { PersonalWalletSection } from '@/components/wallet/PersonalWalletSection';
import { useTripStore } from '@/lib/store/useTripStore';

export default function PersonalWalletPage() {
  const {
    currentUser,
    personalWallet,
    personalExpenses,
    updateStartingBudget,
    addPersonalExpense,
    deletePersonalExpense,
    calculateOverallUserBalance,
    isLoaded,
  } = useTripStore();

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FDF6E3]">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#2EC4B6] border-t-transparent"></div>
      </div>
    );
  }

  const overallBalance = calculateOverallUserBalance();

  return (
    <div className="min-h-screen">
      <Navbar currentUser={currentUser} overallBalance={overallBalance} />
      <main className="py-6">
        <PersonalWalletSection
          wallet={personalWallet}
          expenses={personalExpenses}
          onUpdateStartingBudget={updateStartingBudget}
          onAddExpense={addPersonalExpense}
          onDeleteExpense={deletePersonalExpense}
        />
      </main>
    </div>
  );
}
