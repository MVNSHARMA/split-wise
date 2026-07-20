'use client';

import React from 'react';
import { Trash2, Edit3, MapPin, Receipt, FileText } from 'lucide-react';
import { Expense, GroupMember, UserProfile } from '@/types';
import { formatCurrency, formatDate, CATEGORY_CONFIG } from '@/lib/utils/formatters';

interface ExpenseItemProps {
  expense: Expense;
  members: GroupMember[];
  currentUserId: string;
  isAdmin: boolean;
  onEdit?: (expense: Expense) => void;
  onDelete?: (expenseId: string) => void;
}

export const ExpenseItem: React.FC<ExpenseItemProps> = ({
  expense,
  members,
  currentUserId,
  isAdmin,
  onEdit,
  onDelete,
}) => {
  const categoryConfig = CATEGORY_CONFIG[expense.category] || CATEGORY_CONFIG.other;

  // Map user ID to name
  const memberNameMap: Record<string, string> = {};
  members.forEach((m) => {
    memberNameMap[m.user_id] = m.profile?.full_name || 'Member';
  });

  const isCreator = expense.created_by === currentUserId;
  const canModify = isCreator || isAdmin;

  // Formatted paid_by string
  const paidByText = expense.paid_by
    .map((p) => `${memberNameMap[p.user_id] || 'User'} (${formatCurrency(p.amount, expense.currency)})`)
    .join(', ');

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-5 border border-teal-500/15 shadow-sm hover:shadow-md transition-all">
      <div className="flex items-start justify-between gap-3">
        {/* Category Icon & Main Info */}
        <div className="flex items-start gap-3.5">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 border ${categoryConfig.bgClass}`}
          >
            {categoryConfig.icon}
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-bold text-base text-[#1B4965]">{expense.description}</h4>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                {expense.split_type} split
              </span>
            </div>

            <p className="text-xs text-slate-500 mt-1">
              Paid by <span className="font-semibold text-slate-700">{paidByText}</span>
            </p>

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 mt-2">
              {expense.place && (
                <span className="flex items-center gap-1 text-slate-500">
                  <MapPin className="w-3 h-3 text-[#4FB8A6]" />
                  {expense.place}
                </span>
              )}
              <span>{formatDate(expense.created_at)}</span>
              {expense.receipt_url && (
                <span className="flex items-center gap-1 text-[#2EC4B6] font-medium">
                  <Receipt className="w-3 h-3" />
                  Receipt attached
                </span>
              )}
            </div>

            {expense.note && (
              <p className="text-xs italic text-slate-500 mt-2 bg-slate-50 p-2 rounded-lg border border-slate-100 flex items-center gap-1">
                <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                "{expense.note}"
              </p>
            )}
          </div>
        </div>

        {/* Amount & Actions */}
        <div className="text-right shrink-0">
          <span className="text-lg font-extrabold text-[#1B4965]">
            {formatCurrency(expense.amount, expense.currency)}
          </span>

          {canModify && (
            <div className="flex items-center justify-end gap-1.5 mt-2">
              {onEdit && (
                <button
                  onClick={() => onEdit(expense)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-[#1EA89C] hover:bg-slate-100 transition-colors"
                  title="Edit expense"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              )}
              {onDelete && (
                <button
                  onClick={() => onDelete(expense.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                  title="Delete expense"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
