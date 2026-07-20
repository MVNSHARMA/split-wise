'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  UserProfile,
  TripGroup,
  Expense,
  Settlement,
  ActivityLog,
  PersonalWallet,
  PersonalExpense,
  GroupMember,
  ExpenseSplit,
  Payer,
} from '@/types';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { calculateMemberNetBalances } from '@/lib/utils/debtSimplifier';

const STORAGE_KEYS = {
  USER: 'tripsplit_user',
  GROUPS: 'tripsplit_groups',
  EXPENSES: 'tripsplit_expenses',
  SETTLEMENTS: 'tripsplit_settlements',
  ACTIVITIES: 'tripsplit_activities',
  WALLET: 'tripsplit_wallet',
  PERSONAL_EXPENSES: 'tripsplit_personal_expenses',
};

const DEFAULT_USER: UserProfile = {
  id: 'guest-user-001',
  full_name: 'Guest Traveler',
  email: 'guest@tripsplit.app',
  avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
};

const DEFAULT_WALLET: PersonalWallet = {
  user_id: 'guest-user-001',
  starting_amount: 0,
  currency: 'INR',
  updated_at: new Date().toISOString(),
};

export function useTripStore() {
  const [currentUser, setCurrentUser] = useState<UserProfile>(DEFAULT_USER);
  const [groups, setGroups] = useState<TripGroup[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [personalWallet, setPersonalWallet] = useState<PersonalWallet>(DEFAULT_WALLET);
  const [personalExpenses, setPersonalExpenses] = useState<PersonalExpense[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isLoadingAsync, setIsLoadingAsync] = useState(false);

  const hasSupabase = isSupabaseConfigured();

  // Load User Auth Session and DB Data
  useEffect(() => {
    let realtimeChannel: any = null;

    async function initStore() {
      if (hasSupabase) {
        const supabase = createClient();

        // 1. Get current auth user
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (session?.user) {
          const u = session.user;
          const userProf: UserProfile = {
            id: u.id,
            full_name: u.user_metadata?.full_name || u.email?.split('@')[0] || 'Traveler',
            email: u.email || '',
            avatar_url: u.user_metadata?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.id}`,
            phone: u.phone,
          };
          setCurrentUser(userProf);

          // Fetch user's DB Data
          await fetchSupabaseData(userProf.id);
        }

        // Listen for Auth changes
        const {
          data: { subscription: authListener },
        } = supabase.auth.onAuthStateChange(async (event, session) => {
          if (session?.user) {
            const u = session.user;
            const userProf: UserProfile = {
              id: u.id,
              full_name: u.user_metadata?.full_name || u.email?.split('@')[0] || 'Traveler',
              email: u.email || '',
              avatar_url: u.user_metadata?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.id}`,
              phone: u.phone,
            };
            setCurrentUser(userProf);
            await fetchSupabaseData(userProf.id);
          } else {
            setCurrentUser(DEFAULT_USER);
            setGroups([]);
            setExpenses([]);
            setSettlements([]);
            setActivityLogs([]);
          }
        });

        // Setup Realtime Subscriptions
        realtimeChannel = supabase
          .channel('tripsplit_realtime')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'expenses' }, () => {
            if (currentUser.id) fetchSupabaseData(currentUser.id);
          })
          .on('postgres_changes', { event: '*', schema: 'public', table: 'settlements' }, () => {
            if (currentUser.id) fetchSupabaseData(currentUser.id);
          })
          .on('postgres_changes', { event: '*', schema: 'public', table: 'group_members' }, () => {
            if (currentUser.id) fetchSupabaseData(currentUser.id);
          })
          .subscribe();

        setIsLoaded(true);

        return () => {
          authListener.unsubscribe();
          if (realtimeChannel) supabase.removeChannel(realtimeChannel);
        };
      } else {
        // LocalStorage fallback mode
        try {
          const savedUser = localStorage.getItem(STORAGE_KEYS.USER);
          if (savedUser) setCurrentUser(JSON.parse(savedUser));

          const savedGroups = localStorage.getItem(STORAGE_KEYS.GROUPS);
          if (savedGroups) setGroups(JSON.parse(savedGroups));

          const savedExpenses = localStorage.getItem(STORAGE_KEYS.EXPENSES);
          if (savedExpenses) setExpenses(JSON.parse(savedExpenses));

          const savedSettlements = localStorage.getItem(STORAGE_KEYS.SETTLEMENTS);
          if (savedSettlements) setSettlements(JSON.parse(savedSettlements));

          const savedActivities = localStorage.getItem(STORAGE_KEYS.ACTIVITIES);
          if (savedActivities) setActivityLogs(JSON.parse(savedActivities));

          const savedWallet = localStorage.getItem(STORAGE_KEYS.WALLET);
          if (savedWallet) setPersonalWallet(JSON.parse(savedWallet));

          const savedPersonalExp = localStorage.getItem(STORAGE_KEYS.PERSONAL_EXPENSES);
          if (savedPersonalExp) setPersonalExpenses(JSON.parse(savedPersonalExp));
        } catch (e) {
          console.error('Error loading local storage', e);
        } finally {
          setIsLoaded(true);
        }
      }
    }

    initStore();
  }, [hasSupabase]);

  // Fetch Supabase Data
  const fetchSupabaseData = async (userId: string) => {
    if (!hasSupabase) return;
    try {
      const supabase = createClient();

      // Fetch Groups where user is a member
      const { data: memberRows } = await supabase
        .from('group_members')
        .select('group_id, role, joined_at, groups(*)')
        .eq('user_id', userId);

      if (memberRows && memberRows.length > 0) {
        const groupIds = memberRows.map((m: any) => m.group_id);

        // Fetch all group members with profiles
        const { data: allMembers } = await supabase
          .from('group_members')
          .select('*, profile:profiles(*)')
          .in('group_id', groupIds);

        const groupList: TripGroup[] = memberRows
          .filter((m: any) => m.groups)
          .map((m: any) => ({
            ...m.groups,
            members: allMembers?.filter((gm: any) => gm.group_id === m.group_id) || [],
          }));

        setGroups(groupList);

        // Fetch Expenses & Splits for these groups
        const { data: expData } = await supabase
          .from('expenses')
          .select('*, splits:expense_splits(*)')
          .in('group_id', groupIds)
          .order('created_at', { ascending: false });

        if (expData) setExpenses(expData as Expense[]);

        // Fetch Settlements
        const { data: setData } = await supabase
          .from('settlements')
          .select('*')
          .in('group_id', groupIds)
          .order('created_at', { ascending: false });

        if (setData) setSettlements(setData as Settlement[]);

        // Fetch Activity Logs
        const { data: actData } = await supabase
          .from('activity_logs')
          .select('*, actor:profiles(*)')
          .in('group_id', groupIds)
          .order('created_at', { ascending: false });

        if (actData) {
          const formattedActs: ActivityLog[] = actData.map((a: any) => ({
            ...a,
            actor_name: a.actor?.full_name || 'Member',
          }));
          setActivityLogs(formattedActs);
        }
      } else {
        setGroups([]);
        setExpenses([]);
        setSettlements([]);
        setActivityLogs([]);
      }

      // Fetch Personal Wallet & Expenses
      const { data: walletData } = await supabase
        .from('personal_wallet')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (walletData) setPersonalWallet(walletData as PersonalWallet);

      const { data: pExpData } = await supabase
        .from('personal_expenses')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (pExpData) setPersonalExpenses(pExpData as PersonalExpense[]);
    } catch (err) {
      console.error('Error fetching Supabase data:', err);
    }
  };

  // Group Management
  const createGroup = async (data: {
    name: string;
    cover_emoji: string;
    base_currency: string;
    start_date?: string;
    end_date?: string;
  }) => {
    setIsLoadingAsync(true);
    try {
      if (hasSupabase) {
        const supabase = createClient();
        const inviteCode = Math.random().toString(36).substring(2, 9).toUpperCase();

        const { data: groupRow, error: gErr } = await supabase
          .from('groups')
          .insert({
            name: data.name,
            cover_emoji: data.cover_emoji || '🏖️',
            base_currency: data.base_currency || 'INR',
            invite_code: inviteCode,
            created_by: currentUser.id,
            start_date: data.start_date || null,
            end_date: data.end_date || null,
          })
          .select()
          .single();

        if (gErr) throw gErr;

        // Add creator as admin
        await supabase.from('group_members').insert({
          group_id: groupRow.id,
          user_id: currentUser.id,
          role: 'admin',
        });

        // Log Activity
        await supabase.from('activity_logs').insert({
          group_id: groupRow.id,
          type: 'member_joined',
          actor_id: currentUser.id,
          details: { title: `created the group ${groupRow.name}` },
        });

        await fetchSupabaseData(currentUser.id);
        return groupRow;
      } else {
        // Local Fallback
        const newGroup: TripGroup = {
          id: `group-${Date.now()}`,
          name: data.name,
          cover_emoji: data.cover_emoji || '🏖️',
          base_currency: data.base_currency || 'INR',
          invite_code: Math.random().toString(36).substring(2, 9).toUpperCase(),
          created_by: currentUser.id,
          start_date: data.start_date,
          end_date: data.end_date,
          created_at: new Date().toISOString(),
          members: [
            {
              id: `m-${Date.now()}`,
              group_id: `group-${Date.now()}`,
              user_id: currentUser.id,
              role: 'admin',
              joined_at: new Date().toISOString(),
              profile: currentUser,
            },
          ],
        };

        const nextGroups = [newGroup, ...groups];
        setGroups(nextGroups);
        localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(nextGroups));
        return newGroup;
      }
    } finally {
      setIsLoadingAsync(false);
    }
  };

  const addMemberToGroup = async (groupId: string, memberProfile: UserProfile) => {
    setIsLoadingAsync(true);
    try {
      if (hasSupabase) {
        const supabase = createClient();
        await supabase.from('group_members').insert({
          group_id: groupId,
          user_id: memberProfile.id,
          role: 'member',
        });

        await supabase.from('activity_logs').insert({
          group_id: groupId,
          type: 'member_joined',
          actor_id: memberProfile.id,
          details: { title: `${memberProfile.full_name} joined the trip` },
        });

        await fetchSupabaseData(currentUser.id);
      } else {
        const group = groups.find((g) => g.id === groupId);
        if (!group) return;

        const newMember: GroupMember = {
          id: `m-${Date.now()}`,
          group_id: groupId,
          user_id: memberProfile.id,
          role: 'member',
          joined_at: new Date().toISOString(),
          profile: memberProfile,
        };

        const updatedGroups = groups.map((g) => {
          if (g.id === groupId) {
            return { ...g, members: [...(g.members || []), newMember] };
          }
          return g;
        });

        setGroups(updatedGroups);
        localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(updatedGroups));
      }
    } finally {
      setIsLoadingAsync(false);
    }
  };

  const removeMemberFromGroup = async (groupId: string, userId: string) => {
    setIsLoadingAsync(true);
    try {
      if (hasSupabase) {
        const supabase = createClient();
        await supabase
          .from('group_members')
          .delete()
          .eq('group_id', groupId)
          .eq('user_id', userId);
        await fetchSupabaseData(currentUser.id);
      } else {
        const updatedGroups = groups.map((g) => {
          if (g.id === groupId) {
            return {
              ...g,
              members: (g.members || []).filter((m) => m.user_id !== userId),
            };
          }
          return g;
        });
        setGroups(updatedGroups);
        localStorage.setItem(STORAGE_KEYS.GROUPS, JSON.stringify(updatedGroups));
      }
    } finally {
      setIsLoadingAsync(false);
    }
  };

  // Expense Operations
  const addExpense = async (expenseData: Omit<Expense, 'id' | 'created_at'>) => {
    setIsLoadingAsync(true);
    try {
      if (hasSupabase) {
        const supabase = createClient();

        const { data: expRow, error: eErr } = await supabase
          .from('expenses')
          .insert({
            group_id: expenseData.group_id,
            description: expenseData.description,
            category: expenseData.category,
            place: expenseData.place || null,
            amount: expenseData.amount,
            currency: expenseData.currency,
            created_by: currentUser.id,
            paid_by: expenseData.paid_by,
            split_type: expenseData.split_type,
            receipt_url: expenseData.receipt_url || null,
            note: expenseData.note || null,
          })
          .select()
          .single();

        if (eErr) throw eErr;

        // Insert Splits
        if (expenseData.splits && expenseData.splits.length > 0) {
          const splitRows = expenseData.splits.map((s) => ({
            expense_id: expRow.id,
            user_id: s.user_id,
            amount_owed: s.amount_owed,
          }));
          await supabase.from('expense_splits').insert(splitRows);
        }

        // Log Activity
        await supabase.from('activity_logs').insert({
          group_id: expenseData.group_id,
          type: 'expense_created',
          actor_id: currentUser.id,
          details: {
            title: expenseData.description,
            amount: expenseData.amount,
            currency: expenseData.currency,
          },
        });

        await fetchSupabaseData(currentUser.id);
        return expRow;
      } else {
        const newExpense: Expense = {
          ...expenseData,
          id: `exp-${Date.now()}`,
          created_at: new Date().toISOString(),
        };

        const nextExpenses = [newExpense, ...expenses];
        setExpenses(nextExpenses);
        localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(nextExpenses));
        return newExpense;
      }
    } finally {
      setIsLoadingAsync(false);
    }
  };

  const updateExpense = async (id: string, expenseData: Partial<Expense>) => {
    setIsLoadingAsync(true);
    try {
      if (hasSupabase) {
        const supabase = createClient();
        await supabase
          .from('expenses')
          .update({
            description: expenseData.description,
            category: expenseData.category,
            place: expenseData.place,
            amount: expenseData.amount,
            currency: expenseData.currency,
            paid_by: expenseData.paid_by,
            split_type: expenseData.split_type,
            note: expenseData.note,
          })
          .eq('id', id);

        if (expenseData.splits) {
          await supabase.from('expense_splits').delete().eq('expense_id', id);
          const splitRows = expenseData.splits.map((s) => ({
            expense_id: id,
            user_id: s.user_id,
            amount_owed: s.amount_owed,
          }));
          await supabase.from('expense_splits').insert(splitRows);
        }

        await fetchSupabaseData(currentUser.id);
      } else {
        const updatedExpenses = expenses.map((e) => (e.id === id ? { ...e, ...expenseData } : e));
        setExpenses(updatedExpenses);
        localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(updatedExpenses));
      }
    } finally {
      setIsLoadingAsync(false);
    }
  };

  const deleteExpense = async (id: string) => {
    setIsLoadingAsync(true);
    try {
      if (hasSupabase) {
        const supabase = createClient();
        await supabase.from('expenses').delete().eq('id', id);
        await fetchSupabaseData(currentUser.id);
      } else {
        const updatedExpenses = expenses.filter((e) => e.id !== id);
        setExpenses(updatedExpenses);
        localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(updatedExpenses));
      }
    } finally {
      setIsLoadingAsync(false);
    }
  };

  // Settlement Operations
  const recordSettlement = async (settlementData: Omit<Settlement, 'id' | 'created_at'>) => {
    setIsLoadingAsync(true);
    try {
      if (hasSupabase) {
        const supabase = createClient();
        const { data: setRow, error: sErr } = await supabase
          .from('settlements')
          .insert({
            group_id: settlementData.group_id,
            from_user: settlementData.from_user,
            to_user: settlementData.to_user,
            amount: settlementData.amount,
            payment_method: settlementData.payment_method || 'UPI / Cash',
            note: settlementData.note || null,
          })
          .select()
          .single();

        if (sErr) throw sErr;

        // Log Activity
        await supabase.from('activity_logs').insert({
          group_id: settlementData.group_id,
          type: 'settlement_created',
          actor_id: currentUser.id,
          details: {
            from_name: 'Payer',
            to_name: 'Recipient',
            amount: settlementData.amount,
            currency: 'INR',
          },
        });

        await fetchSupabaseData(currentUser.id);
        return setRow;
      } else {
        const newSettlement: Settlement = {
          ...settlementData,
          id: `set-${Date.now()}`,
          created_at: new Date().toISOString(),
        };

        const nextSettlements = [newSettlement, ...settlements];
        setSettlements(nextSettlements);
        localStorage.setItem(STORAGE_KEYS.SETTLEMENTS, JSON.stringify(nextSettlements));
        return newSettlement;
      }
    } finally {
      setIsLoadingAsync(false);
    }
  };

  // Personal Trip Wallet
  const updateStartingBudget = async (amount: number, currency: string = 'INR') => {
    setIsLoadingAsync(true);
    try {
      if (hasSupabase) {
        const supabase = createClient();
        await supabase.from('personal_wallet').upsert({
          user_id: currentUser.id,
          starting_amount: amount,
          currency,
          updated_at: new Date().toISOString(),
        });
        await fetchSupabaseData(currentUser.id);
      } else {
        const newWallet = {
          user_id: currentUser.id,
          starting_amount: amount,
          currency,
          updated_at: new Date().toISOString(),
        };
        setPersonalWallet(newWallet);
        localStorage.setItem(STORAGE_KEYS.WALLET, JSON.stringify(newWallet));
      }
    } finally {
      setIsLoadingAsync(false);
    }
  };

  const addPersonalExpense = async (data: Omit<PersonalExpense, 'id' | 'created_at' | 'user_id'>) => {
    setIsLoadingAsync(true);
    try {
      if (hasSupabase) {
        const supabase = createClient();
        await supabase.from('personal_expenses').insert({
          user_id: currentUser.id,
          description: data.description,
          category: data.category,
          amount: data.amount,
          expense_date: data.expense_date,
        });
        await fetchSupabaseData(currentUser.id);
      } else {
        const newExp: PersonalExpense = {
          ...data,
          id: `pexp-${Date.now()}`,
          user_id: currentUser.id,
          created_at: new Date().toISOString(),
        };
        const nextPExp = [newExp, ...personalExpenses];
        setPersonalExpenses(nextPExp);
        localStorage.setItem(STORAGE_KEYS.PERSONAL_EXPENSES, JSON.stringify(nextPExp));
      }
    } finally {
      setIsLoadingAsync(false);
    }
  };

  const deletePersonalExpense = async (id: string) => {
    setIsLoadingAsync(true);
    try {
      if (hasSupabase) {
        const supabase = createClient();
        await supabase.from('personal_expenses').delete().eq('id', id);
        await fetchSupabaseData(currentUser.id);
      } else {
        const nextPExp = personalExpenses.filter((p) => p.id !== id);
        setPersonalExpenses(nextPExp);
        localStorage.setItem(STORAGE_KEYS.PERSONAL_EXPENSES, JSON.stringify(nextPExp));
      }
    } finally {
      setIsLoadingAsync(false);
    }
  };

  const calculateOverallUserBalance = () => {
    let totalNet = 0;
    groups.forEach((group) => {
      const groupExpenses = expenses.filter((e) => e.group_id === group.id);
      const groupSettlements = settlements.filter((s) => s.group_id === group.id);
      const members = group.members || [];

      const netMap = calculateMemberNetBalances(members, groupExpenses, groupSettlements);
      totalNet += netMap[currentUser.id] || 0;
    });

    return Math.round(totalNet * 100) / 100;
  };

  return {
    currentUser,
    setCurrentUser,
    groups,
    expenses,
    settlements,
    activityLogs,
    personalWallet,
    personalExpenses,
    isLoaded,
    isLoadingAsync,
    createGroup,
    addMemberToGroup,
    removeMemberFromGroup,
    addExpense,
    updateExpense,
    deleteExpense,
    recordSettlement,
    updateStartingBudget,
    addPersonalExpense,
    deletePersonalExpense,
    calculateOverallUserBalance,
  };
}
