'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Plus,
  UserPlus,
  Download,
  Calendar,
  Users,
  Search,
  Filter,
  FileSpreadsheet,
  FileText,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { ExpenseItem } from '@/components/expenses/ExpenseItem';
import { AddExpenseModal } from '@/components/expenses/AddExpenseModal';
import { InviteMemberModal } from '@/components/groups/InviteMemberModal';
import { BalancesTab } from '@/components/balances/BalancesTab';
import { ActivityFeedTab } from '@/components/activity/ActivityFeedTab';
import { InsightsTab } from '@/components/insights/InsightsTab';
import { useTripStore } from '@/lib/store/useTripStore';
import { Expense, CategoryType } from '@/types';
import { formatDate, CATEGORY_CONFIG, formatCurrency } from '@/lib/utils/formatters';
import { calculateMemberNetBalances } from '@/lib/utils/debtSimplifier';
import { exportGroupToCSV, exportGroupToPDF } from '@/lib/export/exportHelpers';

export default function GroupDetailPage() {
  const params = useParams();
  const router = useRouter();
  const groupId = params.id as string;

  const {
    currentUser,
    groups,
    expenses,
    settlements,
    activityLogs,
    addExpense,
    updateExpense,
    deleteExpense,
    recordSettlement,
    addMemberToGroup,
    removeMemberFromGroup,
    calculateOverallUserBalance,
    isLoaded,
    isLoadingAsync,
  } = useTripStore();

  const [activeTab, setActiveTab] = useState<'expenses' | 'balances' | 'feed' | 'insights'>('expenses');
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');

  const [fetchedGroup, setFetchedGroup] = useState<any>(null);
  const [isFetchingDb, setIsFetchingDb] = useState(false);

  const group = groups.find((g) => g.id === groupId) || fetchedGroup;

  React.useEffect(() => {
    if (!isLoaded || group || isFetchingDb) return;

    async function fetchMissingGroup() {
      setIsFetchingDb(true);
      try {
        const { createClient, isSupabaseConfigured } = await import('@/lib/supabase/client');
        if (isSupabaseConfigured()) {
          const supabase = createClient();
          const { data, error } = await supabase
            .from('groups')
            .select('*, members:group_members(*, profile:profiles(*))')
            .eq('id', groupId)
            .single();

          if (data && !error) {
            setFetchedGroup(data);
          }
        }
      } catch (err) {
        console.warn('Error fetching missing group:', err);
      } finally {
        setIsFetchingDb(false);
      }
    }

    fetchMissingGroup();
  }, [isLoaded, groupId, group, isFetchingDb]);

  if (!isLoaded || (isFetchingDb && !group)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FDF6E3]">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#2EC4B6] border-t-transparent"></div>
      </div>
    );
  }

  if (!group) {
    return (
      <div className="min-h-screen max-w-4xl mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-bold text-[#1B4965]">Trip Group Not Found</h2>
        <p className="text-xs text-slate-500 mt-2 mb-6">The requested trip group does not exist or has been removed.</p>
        <Link href="/" className="px-5 py-2.5 rounded-xl bg-[#1B4965] text-white text-xs font-bold shadow">
          Back to My Trips
        </Link>
      </div>
    );
  }

  const groupExpenses = expenses.filter((e) => e.group_id === group.id);
  const groupSettlements = settlements.filter((s) => s.group_id === group.id);
  const groupActivities = activityLogs.filter((a) => a.group_id === group.id);
  const rawMembers = group.members || [];
  const membersList = [...rawMembers];

  // 1. Ensure current user is in members list
  if (currentUser.id && !membersList.some((m) => m.user_id === currentUser.id)) {
    membersList.push({
      id: `m-current-${currentUser.id}`,
      group_id: group.id,
      user_id: currentUser.id,
      role: 'member',
      joined_at: new Date().toISOString(),
      profile: currentUser,
    });
  }

  // 2. Ensure group creator (group.created_by) is ALWAYS in members list
  if (group.created_by && !membersList.some((m) => m.user_id === group.created_by)) {
    membersList.unshift({
      id: `m-creator-${group.created_by}`,
      group_id: group.id,
      user_id: group.created_by,
      role: 'admin',
      joined_at: group.created_at || new Date().toISOString(),
      profile: {
        id: group.created_by,
        full_name: 'Trip Creator',
        email: '',
        avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${group.created_by}`,
      },
    });
  }

  const members = membersList.map((m) => ({
    ...m,
    profile: {
      id: m.user_id,
      full_name: m.profile?.full_name || (m.user_id === currentUser.id ? currentUser.full_name : m.user_id === group.created_by ? 'Trip Creator' : 'Trip Member'),
      email: m.profile?.email || (m.user_id === currentUser.id ? currentUser.email : ''),
      avatar_url: m.profile?.avatar_url || (m.user_id === currentUser.id ? currentUser.avatar_url : `https://api.dicebear.com/7.x/bottts/svg?seed=${m.user_id}`),
    },
  }));

  const isAdmin = group.created_by === currentUser.id || members.find((m) => m.user_id === currentUser.id)?.role === 'admin';

  const groupNetMap = calculateMemberNetBalances(members, groupExpenses, groupSettlements);
  const currentUserGroupNet = groupNetMap[currentUser.id] || 0;
  const overallBalance = calculateOverallUserBalance();

  const filteredExpenses = groupExpenses.filter((e) => {
    const matchesSearch =
      e.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (e.place && e.place.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = selectedCategoryFilter === 'all' || e.category === selectedCategoryFilter;
    return matchesSearch && matchesCategory;
  });

  const handleOpenEdit = (expense: Expense) => {
    setEditingExpense(expense);
    setIsAddExpenseOpen(true);
  };

  const handleSaveExpense = async (data: Omit<Expense, 'id' | 'created_at'>) => {
    if (editingExpense) {
      await updateExpense(editingExpense.id, data);
      setEditingExpense(null);
    } else {
      await addExpense(data);
    }
  };

  return (
    <div className="min-h-screen">
      <Navbar currentUser={currentUser} overallBalance={overallBalance} />

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#1B4965] mb-3 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All Trips</span>
          </Link>

          <div className="ocean-gradient-header rounded-3xl p-6 sm:p-8 text-white shadow-xl">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center text-4xl shadow-inner shrink-0">
                  {group.cover_emoji || '🏖️'}
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl sm:text-3xl font-extrabold">{group.name}</h1>
                    <span className="text-xs uppercase tracking-wider font-extrabold px-2.5 py-0.5 rounded-full bg-white/20 text-teal-100 backdrop-blur-md">
                      {group.base_currency}
                    </span>
                  </div>

                  {group.start_date && (
                    <p className="flex items-center gap-1.5 text-xs text-teal-100/80 mt-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#2EC4B6]" />
                      <span>
                        {formatDate(group.start_date)} {group.end_date ? `to ${formatDate(group.end_date)}` : ''}
                      </span>
                    </p>
                  )}

                  <div className="flex items-center gap-2 mt-3">
                    <div className="flex -space-x-2">
                      {members.map((m) => (
                        <img
                          key={m.id}
                          src={m.profile?.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${m.user_id}`}
                          alt={m.profile?.full_name}
                          className="w-7 h-7 rounded-full object-cover ring-2 ring-white/50"
                          title={m.profile?.full_name}
                        />
                      ))}
                    </div>
                    <span className="text-xs text-teal-100/90 font-medium ml-1">
                      {members.length} member{members.length === 1 ? '' : 's'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
                <button
                  onClick={() => {
                    setEditingExpense(null);
                    setIsAddExpenseOpen(true);
                  }}
                  className="flex-1 lg:flex-initial px-4 py-2.5 rounded-xl bg-white text-[#1B4965] hover:bg-[#E6F8F6] text-xs sm:text-sm font-extrabold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4 text-[#2EC4B6]" />
                  <span>Add Expense</span>
                </button>

                <button
                  onClick={() => setIsInviteOpen(true)}
                  className="px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-semibold backdrop-blur-md transition-all flex items-center justify-center gap-1.5 border border-white/20"
                >
                  <UserPlus className="w-4 h-4 text-[#2EC4B6]" />
                  <span>Invite</span>
                </button>

                <div className="relative">
                  <button
                    onClick={() => setIsExportMenuOpen(!isExportMenuOpen)}
                    className="px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-semibold backdrop-blur-md transition-all flex items-center justify-center gap-1.5 border border-white/20"
                  >
                    <Download className="w-4 h-4 text-[#2EC4B6]" />
                    <span>Export</span>
                  </button>

                  {isExportMenuOpen && (
                    <div className="absolute right-0 mt-2 w-44 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-30 animate-fade-in text-slate-800">
                      <button
                        onClick={() => {
                          exportGroupToPDF(group, groupExpenses, groupSettlements);
                          setIsExportMenuOpen(false);
                        }}
                        className="w-full px-4 py-2 text-left text-xs font-semibold hover:bg-slate-50 flex items-center gap-2 text-slate-700"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#1B4965]" />
                        <span>Export PDF Report</span>
                      </button>
                      <button
                        onClick={() => {
                          exportGroupToCSV(group, groupExpenses, groupSettlements);
                          setIsExportMenuOpen(false);
                        }}
                        className="w-full px-4 py-2 text-left text-xs font-semibold hover:bg-slate-50 flex items-center gap-2 text-slate-700"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5 text-[#2EC4B6]" />
                        <span>Export CSV File</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-teal-200">Your Trip Net:</span>
                <span className="font-extrabold text-white text-sm">
                  {currentUserGroupNet > 0
                    ? `You're owed ${formatCurrency(currentUserGroupNet, group.base_currency)}`
                    : currentUserGroupNet < 0
                    ? `You owe ${formatCurrency(Math.abs(currentUserGroupNet), group.base_currency)}`
                    : 'Settled (₹0)'}
                </span>
              </div>
              <span className="text-teal-200/80">Trip Code: <strong className="text-white font-mono">{group.invite_code}</strong></span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 p-1.5 bg-white rounded-2xl border border-teal-500/20 shadow-sm overflow-x-auto">
          <button
            onClick={() => setActiveTab('expenses')}
            className={`flex-1 min-w-[100px] py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              activeTab === 'expenses'
                ? 'bg-gradient-to-r from-[#1B4965] to-[#2EC4B6] text-white shadow-sm'
                : 'text-slate-500 hover:text-[#1B4965]'
            }`}
          >
            📋 Expenses ({groupExpenses.length})
          </button>
          <button
            onClick={() => setActiveTab('balances')}
            className={`flex-1 min-w-[100px] py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              activeTab === 'balances'
                ? 'bg-gradient-to-r from-[#1B4965] to-[#2EC4B6] text-white shadow-sm'
                : 'text-slate-500 hover:text-[#1B4965]'
            }`}
          >
            ⚖️ Balances & Debt Solver
          </button>
          <button
            onClick={() => setActiveTab('feed')}
            className={`flex-1 min-w-[100px] py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              activeTab === 'feed'
                ? 'bg-gradient-to-r from-[#1B4965] to-[#2EC4B6] text-white shadow-sm'
                : 'text-slate-500 hover:text-[#1B4965]'
            }`}
          >
            📜 Activity Feed
          </button>
          <button
            onClick={() => setActiveTab('insights')}
            className={`flex-1 min-w-[100px] py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all ${
              activeTab === 'insights'
                ? 'bg-gradient-to-r from-[#1B4965] to-[#2EC4B6] text-white shadow-sm'
                : 'text-slate-500 hover:text-[#1B4965]'
            }`}
          >
            📊 Spend Insights
          </button>
        </div>

        {activeTab === 'expenses' && (
          <div className="space-y-4 animate-fade-in">
            <div className="bg-white rounded-2xl p-3 sm:p-4 border border-teal-500/15 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search description or place..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2EC4B6]"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto">
                <Filter className="w-4 h-4 text-[#2EC4B6] shrink-0" />
                <button
                  onClick={() => setSelectedCategoryFilter('all')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                    selectedCategoryFilter === 'all'
                      ? 'bg-[#1B4965] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  All Categories
                </button>
                {(Object.keys(CATEGORY_CONFIG) as CategoryType[]).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategoryFilter(cat)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                      selectedCategoryFilter === cat
                        ? 'bg-[#2EC4B6] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {CATEGORY_CONFIG[cat].icon} {cat}
                  </button>
                ))}
              </div>
            </div>

            {filteredExpenses.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 text-center border border-teal-500/15">
                <p className="font-bold text-base text-[#1B4965]">No expenses found</p>
                <p className="text-xs text-slate-400 mt-1 mb-4">
                  {groupExpenses.length === 0
                    ? 'No expenses logged for this trip yet.'
                    : 'No expenses match your search filter.'}
                </p>
                <button
                  onClick={() => {
                    setEditingExpense(null);
                    setIsAddExpenseOpen(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#1B4965] text-white text-xs font-bold shadow"
                >
                  + Add First Expense
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredExpenses.map((expense) => (
                  <ExpenseItem
                    key={expense.id}
                    expense={expense}
                    members={members}
                    currentUserId={currentUser.id}
                    isAdmin={isAdmin}
                    onEdit={handleOpenEdit}
                    onDelete={deleteExpense}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'balances' && (
          <BalancesTab
            members={members}
            expenses={groupExpenses}
            settlements={groupSettlements}
            currentUserId={currentUser.id}
            baseCurrency={group.base_currency}
            onRecordSettlement={recordSettlement}
          />
        )}

        {activeTab === 'feed' && (
          <ActivityFeedTab
            activities={groupActivities}
            members={members}
            baseCurrency={group.base_currency}
          />
        )}

        {activeTab === 'insights' && (
          <InsightsTab
            expenses={groupExpenses}
            members={members}
            baseCurrency={group.base_currency}
          />
        )}
      </main>

      <AddExpenseModal
        isOpen={isAddExpenseOpen}
        onClose={() => {
          setIsAddExpenseOpen(false);
          setEditingExpense(null);
        }}
        members={members}
        baseCurrency={group.base_currency}
        currentUserId={currentUser.id}
        editingExpense={editingExpense}
        isLoading={isLoadingAsync}
        onSaveExpense={handleSaveExpense}
      />

      <InviteMemberModal
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        group={group}
        onAddMember={addMemberToGroup}
      />
    </div>
  );
}
