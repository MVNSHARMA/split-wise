'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useTripStore } from '@/lib/store/useTripStore';
import { Palmtree, CheckCircle2, ArrowRight } from 'lucide-react';

export default function InvitePage() {
  const params = useParams();
  const router = useRouter();
  const inviteCode = (params.code as string)?.toUpperCase();

  const { groups, currentUser, addMemberToGroup, isLoaded } = useTripStore();
  const [joinedGroup, setJoinedGroup] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isLoaded || !inviteCode) return;

    const matchedGroup = groups.find((g) => g.invite_code.toUpperCase() === inviteCode);

    if (matchedGroup) {
      addMemberToGroup(matchedGroup.id, currentUser);
      setJoinedGroup(matchedGroup);
    } else {
      setError('Invalid or expired trip invite link.');
    }
  }, [isLoaded, inviteCode, groups, currentUser, addMemberToGroup]);

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FDF6E3]">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#2EC4B6] border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-[#FDF6E3]">
      <div className="w-full max-w-md bg-white rounded-3xl p-8 border border-teal-500/20 shadow-xl text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-[#E6F8F6] border border-teal-200 flex items-center justify-center text-4xl mx-auto shadow-inner">
          {joinedGroup?.cover_emoji || '🏖️'}
        </div>

        {joinedGroup ? (
          <>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>You're in!</span>
            </div>

            <h1 className="text-2xl font-extrabold text-[#1B4965]">{joinedGroup.name}</h1>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              You have successfully joined this trip group. Start adding and splitting vacation expenses now!
            </p>

            <Link
              href={`/groups/${joinedGroup.id}`}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#1B4965] to-[#2EC4B6] text-white text-sm font-bold shadow-md hover:shadow-lg transition-all inline-flex items-center justify-center gap-2"
            >
              <span>Go to Trip Group</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </>
        ) : (
          <>
            <h1 className="text-xl font-bold text-red-600">Invite Code Error</h1>
            <p className="text-xs text-slate-500">{error || 'Unable to join trip group.'}</p>
            <Link
              href="/"
              className="inline-block py-2.5 px-6 rounded-xl bg-[#1B4965] text-white text-xs font-bold shadow"
            >
              Go to Home Dashboard
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
