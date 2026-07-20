'use client';

import React from 'react';
import { ActivityLog, GroupMember } from '@/types';
import { formatCurrency, formatDate, formatTime } from '@/lib/utils/formatters';
import { PlusCircle, Edit, Trash2, CheckCircle2, UserPlus, History } from 'lucide-react';

interface ActivityFeedTabProps {
  activities: ActivityLog[];
  members: GroupMember[];
  baseCurrency: string;
}

export const ActivityFeedTab: React.FC<ActivityFeedTabProps> = ({ activities, members, baseCurrency }) => {
  const getActivityIcon = (type: ActivityLog['type']) => {
    switch (type) {
      case 'expense_created':
        return <PlusCircle className="w-4 h-4 text-[#2EC4B6]" />;
      case 'expense_edited':
        return <Edit className="w-4 h-4 text-amber-500" />;
      case 'expense_deleted':
        return <Trash2 className="w-4 h-4 text-red-500" />;
      case 'settlement_created':
        return <CheckCircle2 className="w-4 h-4 text-emerald-500" />;
      case 'member_joined':
        return <UserPlus className="w-4 h-4 text-[#1B4965]" />;
      default:
        return <History className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-6 border border-teal-500/20 shadow-sm animate-fade-in">
      <h3 className="font-bold text-lg text-[#1B4965] mb-4 flex items-center gap-2">
        <History className="w-5 h-5 text-[#2EC4B6]" />
        Activity Feed
      </h3>

      {activities.length === 0 ? (
        <p className="text-xs text-slate-400 py-6 text-center">No activity recorded for this trip yet.</p>
      ) : (
        <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-teal-100">
          {activities.map((act) => (
            <div key={act.id} className="relative flex items-start justify-between gap-3 text-xs sm:text-sm">
              <div className="absolute -left-6 top-0.5 w-5 h-5 rounded-full bg-white border-2 border-teal-400 flex items-center justify-center shadow-sm">
                {getActivityIcon(act.type)}
              </div>

              <div>
                <p className="text-slate-800">
                  <span className="font-bold text-[#1B4965]">{act.actor_name || 'Someone'}</span>{' '}
                  {act.type === 'expense_created' && (
                    <>
                      added <span className="font-semibold text-slate-900">"{act.details.title}"</span>
                    </>
                  )}
                  {act.type === 'expense_edited' && (
                    <>
                      edited <span className="font-semibold text-slate-900">"{act.details.title}"</span>
                    </>
                  )}
                  {act.type === 'expense_deleted' && (
                    <>
                      deleted <span className="font-semibold text-slate-900">"{act.details.title}"</span>
                    </>
                  )}
                  {act.type === 'settlement_created' && (
                    <>
                      paid <span className="font-semibold text-slate-900">{act.details.to_name}</span>{' '}
                      <span className="font-extrabold text-[#1EA89C]">
                        {formatCurrency(act.details.amount || 0, act.details.currency || baseCurrency)}
                      </span>
                    </>
                  )}
                  {act.type === 'member_joined' && <span>{act.details.title}</span>}
                </p>

                <p className="text-[11px] text-slate-400 mt-0.5">
                  {formatDate(act.created_at)} at {formatTime(act.created_at)}
                </p>
              </div>

              {act.details.amount && act.type !== 'settlement_created' && (
                <span className="font-bold text-[#1B4965] shrink-0">
                  {formatCurrency(act.details.amount, act.details.currency || baseCurrency)}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
