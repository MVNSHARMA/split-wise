'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Waves, Wallet, Compass, User, PlusCircle } from 'lucide-react';
import { UserProfile } from '@/types';
import { formatCurrency } from '@/lib/utils/formatters';

interface NavbarProps {
  currentUser: UserProfile;
  overallBalance: number;
  onOpenCreateGroup?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentUser, overallBalance, onOpenCreateGroup }) => {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 w-full ocean-glass border-b border-teal-500/20 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#1B4965] to-[#2EC4B6] flex items-center justify-center text-white shadow-md shadow-teal-500/20 group-hover:scale-105 transition-transform">
            <Waves className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight text-[#1B4965]">TripSplit</span>
            <span className="block text-[10px] uppercase tracking-widest text-[#2EC4B6] font-semibold">Vacation Expenses</span>
          </div>
        </Link>

        {/* Overall Net Balance summary pill */}
        <div className="hidden md:flex items-center gap-3">
          <div
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-2 border ${
              overallBalance > 0
                ? 'seaglass-badge'
                : overallBalance < 0
                ? 'coral-badge'
                : 'bg-gray-100 text-gray-700 border-gray-200'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-current"></span>
            <span>
              Overall Net:{' '}
              {overallBalance > 0
                ? `You're owed ${formatCurrency(overallBalance)}`
                : overallBalance < 0
                ? `You owe ${formatCurrency(Math.abs(overallBalance))}`
                : 'All Settled (₹0)'}
            </span>
          </div>
        </div>

        {/* Navigation Links & User Avatar */}
        <nav className="flex items-center gap-3">
          <Link
            href="/personal-wallet"
            className={`hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              pathname === '/personal-wallet'
                ? 'bg-[#E6F8F6] text-[#1EA89C]'
                : 'text-slate-600 hover:text-[#1B4965] hover:bg-slate-100/60'
            }`}
          >
            <Wallet className="w-4 h-4" />
            <span>My Trip Wallet</span>
          </Link>

          {onOpenCreateGroup && (
            <button
              onClick={onOpenCreateGroup}
              className="flex items-center gap-1.5 bg-gradient-to-r from-[#1B4965] to-[#2EC4B6] hover:from-[#153a52] hover:to-[#26a89c] text-white text-xs sm:text-sm font-medium px-3.5 py-2 rounded-xl shadow-sm hover:shadow-md transition-all active:scale-95"
            >
              <PlusCircle className="w-4 h-4" />
              <span>New Trip</span>
            </button>
          )}

          {/* User Profile Badge */}
          <Link href="/login" className="flex items-center gap-2 pl-2 border-l border-slate-200">
            <img
              src={currentUser.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
              alt={currentUser.full_name}
              className="w-8 h-8 rounded-full object-cover ring-2 ring-[#4FB8A6]/40"
            />
            <span className="hidden lg:inline text-xs font-semibold text-[#1B4965]">{currentUser.full_name.split(' ')[0]}</span>
          </Link>
        </nav>
      </div>
    </header>
  );
};
