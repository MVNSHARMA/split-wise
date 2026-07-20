'use client';

import React from 'react';
import Link from 'next/link';
import { Calendar, Users, ChevronRight } from 'lucide-react';
import { TripGroup } from '@/types';
import { formatCurrency, formatDate } from '@/lib/utils/formatters';

interface GroupCardProps {
  group: TripGroup;
  userNetBalance: number; // positive = owed, negative = owes
}

export const GroupCard: React.FC<GroupCardProps> = ({ group, userNetBalance }) => {
  const currency = group.base_currency || 'INR';
  const members = group.members || [];

  return (
    <Link
      href={`/groups/${group.id}`}
      className="group relative block bg-white rounded-2xl p-5 border border-teal-500/20 shadow-sm hover:shadow-xl hover:border-teal-500/40 transition-all duration-300 transform hover:-translate-y-1"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3.5">
          {/* Emoji Cover badge */}
          <div className="w-14 h-14 rounded-2xl bg-[#E6F8F6] border border-teal-200/50 flex items-center justify-center text-3xl shadow-inner group-hover:scale-110 transition-transform">
            {group.cover_emoji || '🏖️'}
          </div>

          <div>
            <h3 className="font-bold text-lg text-[#1B4965] group-hover:text-[#2EC4B6] transition-colors leading-tight">
              {group.name}
            </h3>
            {group.start_date && (
              <p className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
                <Calendar className="w-3.5 h-3.5 text-[#4FB8A6]" />
                <span>
                  {formatDate(group.start_date)} {group.end_date ? `- ${formatDate(group.end_date)}` : ''}
                </span>
              </p>
            )}
          </div>
        </div>

        <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-[#1EA89C] group-hover:text-white transition-colors">
          <ChevronRight className="w-5 h-5" />
        </div>
      </div>

      {/* Member Avatars Stack */}
      <div className="mt-5 flex items-center justify-between pt-4 border-t border-slate-100">
        <div className="flex items-center gap-2">
          <div className="flex -space-x-2">
            {members.slice(0, 4).map((m, idx) => (
              <img
                key={m.id || idx}
                src={m.profile?.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${m.user_id}`}
                alt={m.profile?.full_name || 'Member'}
                className="w-7 h-7 rounded-full object-cover ring-2 ring-white"
                title={m.profile?.full_name}
              />
            ))}
          </div>
          {members.length > 4 && (
            <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
              +{members.length - 4}
            </span>
          )}
          <span className="text-xs text-slate-500 ml-1 flex items-center gap-1">
            <Users className="w-3 h-3 text-slate-400" />
            {members.length} {members.length === 1 ? 'member' : 'members'}
          </span>
        </div>

        {/* Quick Net Balance Pill */}
        <div className="text-right">
          {userNetBalance > 0 ? (
            <div className="seaglass-badge px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1">
              <span>You're owed</span>
              <span>{formatCurrency(userNetBalance, currency)}</span>
            </div>
          ) : userNetBalance < 0 ? (
            <div className="coral-badge px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1">
              <span>You owe</span>
              <span>{formatCurrency(Math.abs(userNetBalance), currency)}</span>
            </div>
          ) : (
            <div className="bg-slate-100 text-slate-600 px-3 py-1 rounded-full text-xs font-medium inline-block">
              Settled
            </div>
          )}
        </div>
      </div>
    </Link>
  );
};
