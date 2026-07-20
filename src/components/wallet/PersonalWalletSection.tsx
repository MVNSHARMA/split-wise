'use client';

import React, { useState } from 'react';
import { Wallet, Plus, Trash2, Edit2, Calendar, Tag, AlertCircle, CheckCircle } from 'lucide-react';
import { PersonalWallet, PersonalExpense, CategoryType } from '@/types';
import { CATEGORY_CONFIG, formatCurrency, formatDate, CURRENCY_SYMBOLS } from '@/lib/utils/formatters';

interface PersonalWalletSectionProps {
  wallet: PersonalWallet;
  expenses: PersonalExpense[];
  onUpdateStartingBudget: (amount: number, currency: string) => void;
  onAddExpense: (expense: Omit<PersonalExpense, 'id' | 'created_at' | 'user_id'>) => void;
  onDeleteExpense: (id: string) => void;
}

export const PersonalWalletSection: React.FC<PersonalWalletSectionProps> = ({
  wallet,
  expenses,
  onUpdateStartingBudget,
  onAddExpense,
  onDeleteExpense,
}) => {
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [startingAmountInput, setStartingAmountInput] = useState(wallet.starting_amount.toString());
  const [walletCurrency, setWalletCurrency] = useState(wallet.currency || 'INR');

  // Add Personal Expense Form State
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<CategoryType>('shopping');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const totalSpent = expenses.reduce((acc, curr) => acc + Number(curr.amount || 0), 0);
  const remainingBalance = wallet.starting_amount - totalSpent;
  const percentSpent = wallet.starting_amount > 0 ? Math.min(100, Math.round((totalSpent / wallet.starting_amount) * 100)) : 0;

  const handleSaveBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(startingAmountInput) || 0;
    onUpdateStartingBudget(val, walletCurrency);
    setIsEditingBudget(false);
  };

  const handleAddPersonalExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(amount) || 0;
    if (!description.trim() || val <= 0) return;

    onAddExpense({
      description: description.trim(),
      category,
      amount: val,
      expense_date: date,
    });

    setDescription('');
    setAmount('');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6 animate-fade-in">
      {/* Header Banner */}
      <div className="ocean-gradient-card rounded-3xl p-6 border border-teal-500/20 shadow-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Wallet className="w-7 h-7 text-[#2EC4B6]" />
              <h1 className="text-2xl font-extrabold text-[#1B4965]">My Trip Wallet</h1>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Personal expense tracker for your cash & card budget (not split with anyone)
            </p>
          </div>

          {!isEditingBudget ? (
            <button
              onClick={() => setIsEditingBudget(true)}
              className="px-4 py-2 rounded-xl bg-white border border-teal-200 text-[#1B4965] hover:bg-[#E6F8F6] text-xs font-bold shadow-sm transition-all flex items-center gap-1.5"
            >
              <Edit2 className="w-4 h-4 text-[#2EC4B6]" />
              <span>Edit Starting Budget</span>
            </button>
          ) : (
            <form onSubmit={handleSaveBudget} className="flex items-center gap-2 bg-white p-2 rounded-2xl border border-teal-300 shadow-sm">
              <input
                type="number"
                value={startingAmountInput}
                onChange={(e) => setStartingAmountInput(e.target.value)}
                className="w-28 px-3 py-1 rounded-xl border border-slate-200 text-xs font-bold text-[#1B4965]"
                placeholder="Starting Cash"
              />
              <select
                value={walletCurrency}
                onChange={(e) => setWalletCurrency(e.target.value)}
                className="px-2 py-1 rounded-xl border border-slate-200 text-xs font-bold bg-white"
              >
                {Object.keys(CURRENCY_SYMBOLS).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <button
                type="submit"
                className="px-3 py-1 rounded-xl bg-[#2EC4B6] text-white text-xs font-bold shadow hover:bg-[#26a89c]"
              >
                Save
              </button>
            </form>
          )}
        </div>

        {/* Budget Progress Indicator */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-6 border-t border-teal-500/15">
          <div className="bg-white/80 p-4 rounded-2xl border border-teal-100">
            <span className="text-[11px] uppercase font-bold text-slate-400">Starting Trip Pool</span>
            <p className="text-xl font-extrabold text-[#1B4965] mt-0.5">
              {formatCurrency(wallet.starting_amount, wallet.currency)}
            </p>
          </div>

          <div className="bg-white/80 p-4 rounded-2xl border border-teal-100">
            <span className="text-[11px] uppercase font-bold text-slate-400">Total Personal Spent</span>
            <p className="text-xl font-extrabold text-[#D94A4A] mt-0.5">
              {formatCurrency(totalSpent, wallet.currency)}
            </p>
          </div>

          <div className="bg-white/80 p-4 rounded-2xl border border-teal-100">
            <span className="text-[11px] uppercase font-bold text-slate-400">Remaining Cash Balance</span>
            <p
              className={`text-xl font-extrabold mt-0.5 ${
                remainingBalance >= 0 ? 'text-[#1EA89C]' : 'text-red-600'
              }`}
            >
              {formatCurrency(remainingBalance, wallet.currency)}
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4">
          <div className="flex justify-between text-xs text-slate-500 font-semibold mb-1">
            <span>Budget Utilized: {percentSpent}%</span>
            <span>
              {remainingBalance >= 0
                ? `${formatCurrency(remainingBalance, wallet.currency)} left`
                : `Over budget by ${formatCurrency(Math.abs(remainingBalance), wallet.currency)}!`}
            </span>
          </div>
          <div className="w-full h-3 bg-slate-200/70 rounded-full overflow-hidden p-0.5">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                percentSpent > 90 ? 'bg-red-500' : percentSpent > 70 ? 'bg-amber-500' : 'bg-[#2EC4B6]'
              }`}
              style={{ width: `${percentSpent}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Add Personal Expense Card */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-teal-500/20 shadow-sm">
        <h3 className="font-bold text-base text-[#1B4965] mb-4 flex items-center gap-2">
          <Plus className="w-5 h-5 text-[#2EC4B6]" />
          Log Personal Item
        </h3>

        <form onSubmit={handleAddPersonalExpense} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <input
              type="text"
              required
              placeholder="e.g. Souvenirs for family, Beach hat, Airport espresso"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:ring-2 focus:ring-[#2EC4B6] focus:outline-none"
            />
          </div>

          <div>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CategoryType)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white"
            >
              {(Object.keys(CATEGORY_CONFIG) as CategoryType[]).map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_CONFIG[cat].icon} {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <input
              type="number"
              step="0.01"
              required
              placeholder="Amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-[#1B4965] focus:ring-2 focus:ring-[#2EC4B6] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-3">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#1B4965] to-[#2EC4B6] text-white text-xs font-bold shadow hover:shadow-md transition-all"
          >
            Add Personal Item
          </button>
        </form>
      </div>

      {/* Personal Expenses Log List */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-teal-500/20 shadow-sm">
        <h3 className="font-bold text-base text-[#1B4965] mb-4">Personal Expenses Log</h3>

        {expenses.length === 0 ? (
          <p className="text-xs text-slate-400 py-6 text-center">No personal items logged yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {expenses.map((exp) => {
              const conf = CATEGORY_CONFIG[exp.category] || CATEGORY_CONFIG.other;
              return (
                <div key={exp.id} className="py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-xl">
                      {conf.icon}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-[#1B4965]">{exp.description}</h4>
                      <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                        <Calendar className="w-3 h-3 text-[#4FB8A6]" />
                        {formatDate(exp.expense_date)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-extrabold text-sm text-[#1B4965]">
                      {formatCurrency(exp.amount, wallet.currency)}
                    </span>
                    <button
                      onClick={() => onDeleteExpense(exp.id)}
                      className="p-1 text-slate-300 hover:text-red-500 transition-colors"
                      title="Delete entry"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
