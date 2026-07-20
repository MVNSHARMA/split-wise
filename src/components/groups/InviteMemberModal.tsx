'use client';

import React, { useState } from 'react';
import { X, UserPlus, Copy, Check, Mail, Share2 } from 'lucide-react';
import { TripGroup, UserProfile } from '@/types';

interface InviteMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  group: TripGroup;
  onAddMember: (groupId: string, memberProfile: UserProfile) => void;
}

export const InviteMemberModal: React.FC<InviteMemberModalProps> = ({
  isOpen,
  onClose,
  group,
  onAddMember,
}) => {
  const [emailOrName, setEmailOrName] = useState('');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const inviteLink = typeof window !== 'undefined' ? `${window.location.origin}/invite/${group.invite_code}` : '';

  const handleCopy = () => {
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleAddDirect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailOrName.trim()) return;

    const isEmail = emailOrName.includes('@');
    const name = isEmail ? emailOrName.split('@')[0] : emailOrName;

    const newProfile: UserProfile = {
      id: `user-${Date.now()}`,
      full_name: name.charAt(0).toUpperCase() + name.slice(1),
      email: isEmail ? emailOrName.toLowerCase() : `${name.toLowerCase()}@trip.app`,
      avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${name}`,
    };

    onAddMember(group.id, newProfile);
    setEmailOrName('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-teal-500/20 overflow-hidden">
        {/* Header */}
        <div className="ocean-gradient-header px-6 py-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserPlus className="w-6 h-6 text-[#2EC4B6]" />
            <h2 className="text-xl font-bold">Invite Trip Members</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-white/20 text-white/80 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Shareable Invite Code Link */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#1B4965] mb-2 flex items-center gap-1.5">
              <Share2 className="w-4 h-4 text-[#2EC4B6]" />
              Shareable Trip Invite Link
            </label>
            <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 border border-slate-200">
              <input
                type="text"
                readOnly
                value={inviteLink}
                className="w-full bg-transparent text-xs text-slate-700 font-mono focus:outline-none px-2"
              />
              <button
                onClick={handleCopy}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  copied
                    ? 'bg-emerald-500 text-white'
                    : 'bg-[#1B4965] text-white hover:bg-[#2EC4B6]'
                }`}
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy'}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-500 mt-1.5">
              Trip Invite Code: <span className="font-bold text-[#1B4965]">{group.invite_code}</span>
            </p>
          </div>

          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-slate-200"></div>
            <span className="flex-shrink mx-4 text-xs font-semibold text-slate-400 uppercase">OR ADD BY NAME/EMAIL</span>
            <div className="flex-grow border-t border-slate-200"></div>
          </div>

          {/* Add member directly form */}
          <form onSubmit={handleAddDirect} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#1B4965] mb-1.5 flex items-center gap-1">
                <Mail className="w-3.5 h-3.5 text-[#4FB8A6]" />
                Member Name or Email
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Rohan Das or rohan@gmail.com"
                value={emailOrName}
                onChange={(e) => setEmailOrName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#2EC4B6] text-slate-800 font-medium"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#1B4965] to-[#2EC4B6] text-white font-semibold shadow-md hover:shadow-lg transition-all"
            >
              Add Member to Trip
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
