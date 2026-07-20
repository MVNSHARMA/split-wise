'use client';

import { useState, useEffect, useCallback, createContext, useContext } from 'react';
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

function useTripStoreController() {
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
    let authSubscription: any = null;

    async function initStore() {
      if (hasSupabase) {
        try {
          const supabase = createClient();

          // 1. Get current auth user session once on mount
          const {
            data: { session },
          } = await supabase.auth.getSession();

          let activeUserId = DEFAULT_USER.id;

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
            activeUserId = userProf.id;
            await fetchSupabaseData(userProf.id);
          } else {
            // Load local storage items if guest mode
            try {
              const savedUser = localStorage.getItem(STORAGE_KEYS.USER);
              if (savedUser) setCurrentUser(JSON.parse(savedUser));

              const savedGroups = localStorage.getItem(STORAGE_KEYS.GROUPS);
              if (savedGroups) setGroups(JSON.parse(savedGroups));

              const savedExpenses = localStorage.getItem(STORAGE_KEYS.EXPENSES);
              if (savedExpenses) setExpenses(JSON.parse(savedExpenses));

              const savedSettlements = localStorage.getItem(STORAGE_KEYS.SETTLEMENTS);
              if (savedSettlements) setSettlements(JSON.parse(savedSettlements));
            } catch (e) {}
          }

          // 2. Listen for Auth changes quietly without blanking state
          const {
            data: { subscription },
          } = supabase.auth.onAuthStateChange(async (event, session) => {
            if (event === 'SIGNED_IN' && session?.user) {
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
            } else if (event === 'SIGNED_OUT') {
              setCurrentUser(DEFAULT_USER);
            }
          });
          authSubscription = subscription;

          // 3. Setup Realtime Subscriptions
          try {
            realtimeChannel = supabase.channel(`tripsplit_channel_${Date.now()}`);
            realtimeChannel
              .on('postgres_changes', { event: '*', schema: 'public', table: 'expenses' }, () => {
                if (activeUserId) fetchSupabaseData(activeUserId);
              })
              .on('postgres_changes', { event: '*', schema: 'public', table: 'settlements' }, () => {
                if (activeUserId) fetchSupabaseData(activeUserId);
              })
              .on('postgres_changes', { event: '*', schema: 'public', table: 'group_members' }, () => {
                if (activeUserId) fetchSupabaseData(activeUserId);
              })
              .subscribe();
          } catch (rErr) {
            console.warn('Realtime subscription warning:', rErr);
          }
        } catch (err) {
          console.error('Error initializing Supabase store:', err);
        } finally {
          setIsLoaded(true);
        }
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

    return () => {
      if (authSubscription) authSubscription.unsubscribe();
      if (realtimeChannel) realtimeChannel.unsubscribe();
    };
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

      let localGroups: TripGroup[] = [];
      let localExpenses: Expense[] = [];
      let localSettlements: Settlement[] = [];
      let localActivities: ActivityLog[] = [];

      try {
        const savedGroups = localStorage.getItem(STORAGE_KEYS.GROUPS);
        if (savedGroups) localGroups = JSON.parse(savedGroups);

        const savedExpenses = localStorage.getItem(STORAGE_KEYS.EXPENSES);
        if (savedExpenses) localExpenses = JSON.parse(savedExpenses);

        const savedSettlements = localStorage.getItem(STORAGE_KEYS.SETTLEMENTS);
        if (savedSettlements) localSettlements = JSON.parse(savedSettlements);

        const savedActivities = localStorage.getItem(STORAGE_KEYS.ACTIVITIES);
        if (savedActivities) localActivities = JSON.parse(savedActivities);
      } catch (e) {}

      // Sync any guest/local groups created before login to Supabase DB
      if (localGroups.length > 0) {
        for (const lg of localGroups) {
          try {
            const inviteCode = lg.invite_code || Math.random().toString(36).substring(2, 9).toUpperCase();
            const { data: syncedGroup } = await supabase
              .from('groups')
              .insert({
                name: lg.name,
                cover_emoji: lg.cover_emoji || '🏖️',
                base_currency: lg.base_currency || 'INR',
                invite_code: inviteCode,
                created_by: userId,
                start_date: lg.start_date || null,
                end_date: lg.end_date || null,
              })
              .select()
              .single();

            if (syncedGroup) {
              await supabase.from('group_members').insert({
                group_id: syncedGroup.id,
                user_id: userId,
                role: 'admin',
              });
            }
          } catch (syncErr) {
            // Group may already be synced
          }
        }
        try {
          localStorage.removeItem(STORAGE_KEYS.GROUPS);
        } catch (e) {}
      }

      // Re-query member rows after potential sync
      const { data: updatedMemberRows } = await supabase
        .from('group_members')
        .select('group_id, role, joined_at, groups(*)')
        .eq('user_id', userId);

      const activeMemberRows = updatedMemberRows || memberRows;

      if (activeMemberRows && activeMemberRows.length > 0) {
        const groupIds = activeMemberRows.map((m: any) => m.group_id);

        // Fetch all group members with profiles
        const { data: allMembers } = await supabase
          .from('group_members')
          .select('*, profile:profiles(*)')
          .in('group_id', groupIds);

        // Fetch all group creators' profiles
        const creatorIds = activeMemberRows.map((m: any) => m.groups?.created_by).filter(Boolean);
        const { data: creatorProfiles } = await supabase
          .from('profiles')
          .select('*')
          .in('id', creatorIds);

        const groupList: TripGroup[] = activeMemberRows
          .filter((m: any) => m.groups)
          .map((m: any) => {
            const g = m.groups;
            let membersForGroup = allMembers?.filter((gm: any) => gm.group_id === g.id) || [];

            if (g.created_by && !membersForGroup.some((gm: any) => gm.user_id === g.created_by)) {
              const cProf = creatorProfiles?.find((p: any) => p.id === g.created_by);
              membersForGroup = [
                {
                  id: `gm-creator-${g.created_by}`,
                  group_id: g.id,
                  user_id: g.created_by,
                  role: 'admin',
                  joined_at: g.created_at || new Date().toISOString(),
                  profile: cProf || {
                    id: g.created_by,
                    full_name: 'Trip Creator',
                    avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${g.created_by}`,
                  },
                },
                ...membersForGroup,
              ];
            }

            return {
              ...g,
              members: membersForGroup,
            };
          });

        setGroups((prev) => {
          const merged = [...groupList];
          prev.forEach((p) => {
            if (!merged.some((m) => m.id === p.id)) {
              merged.push(p);
            }
          });
          return merged;
        });

        // Fetch Expenses & Splits for these groups
        const { data: expData } = await supabase
          .from('expenses')
          .select('*, splits:expense_splits(*)')
          .in('group_id', groupIds)
          .order('created_at', { ascending: false });

        if (expData) {
          const combinedExp = [...(expData as Expense[])];
          localExpenses.forEach((le) => {
            if (!combinedExp.some((ce) => ce.id === le.id)) {
              combinedExp.push(le);
            }
          });
          setExpenses(combinedExp);
        } else {
          setExpenses(localExpenses);
        }

        // Fetch Settlements
        const { data: setData } = await supabase
          .from('settlements')
          .select('*')
          .in('group_id', groupIds)
          .order('created_at', { ascending: false });

        if (setData) {
          const combinedSet = [...(setData as Settlement[])];
          localSettlements.forEach((ls) => {
            if (!combinedSet.some((cs) => cs.id === ls.id)) {
              combinedSet.push(ls);
            }
          });
          setSettlements(combinedSet);
        } else {
          setSettlements(localSettlements);
        }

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
        } else {
          setActivityLogs(localActivities);
        }
      } else {
        setGroups((prev) => (prev.length > 0 ? prev : localGroups));
        setExpenses(localExpenses);
        setSettlements(localSettlements);
        setActivityLogs(localActivities);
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

const isValidUuid = (id: string) => {
  return typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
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
      if (hasSupabase && isValidUuid(currentUser.id)) {
        try {
          const supabase = createClient();
          const inviteCode = Math.random().toString(36).substring(2, 9).toUpperCase();

          // 1. Ensure user profile exists in public.profiles table
          if (isValidUuid(currentUser.id)) {
            try {
              await supabase.from('profiles').upsert({
                id: currentUser.id,
                full_name: currentUser.full_name || 'Traveler',
                email: currentUser.email || 'traveler@tripsplit.app',
                avatar_url: currentUser.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser.id}`,
              });
            } catch (pErr) {
              console.warn('Profile upsert warning:', pErr);
            }
          }

          // 2. Insert group (fallback to created_by: null if FK constraint 23503 occurs)
          let groupRow: any = null;
          let gErr: any = null;

          const payload = {
            name: data.name,
            cover_emoji: data.cover_emoji || '🏖️',
            base_currency: data.base_currency || 'INR',
            invite_code: inviteCode,
            created_by: isValidUuid(currentUser.id) ? currentUser.id : null,
            start_date: data.start_date || null,
            end_date: data.end_date || null,
          };

          const res1 = await supabase.from('groups').insert(payload).select().single();
          groupRow = res1.data;
          gErr = res1.error;

          if (gErr && (gErr.code === '23503' || gErr.message?.includes('foreign key'))) {
            console.warn('Profile FK constraint hit, retrying group insert with created_by: null');
            const res2 = await supabase.from('groups').insert({ ...payload, created_by: null }).select().single();
            groupRow = res2.data;
            gErr = res2.error;
          }

          if (gErr) throw new Error(gErr.message || 'Failed to create group');

          // 3. Add creator as admin member (if logged in)
          if (isValidUuid(currentUser.id)) {
            try {
              await supabase.from('group_members').insert({
                group_id: groupRow.id,
                user_id: currentUser.id,
                role: 'admin',
              });
            } catch (mErr) {
              console.warn('Group member insert warning:', mErr);
            }

            try {
              await supabase.from('activity_logs').insert({
                group_id: groupRow.id,
                type: 'member_joined',
                actor_id: currentUser.id,
                details: { title: `created the group ${groupRow.name}` },
              });
            } catch (aErr) {
              console.warn('Activity log insert warning:', aErr);
            }
          }

          const createdGroup: TripGroup = {
            ...groupRow,
            members: [
              {
                id: `m-${Date.now()}`,
                group_id: groupRow.id,
                user_id: currentUser.id,
                role: 'admin',
                joined_at: new Date().toISOString(),
                profile: currentUser,
              },
            ],
          };

          // Update state immediately so opening group works with zero delay
          setGroups((prev) => [createdGroup, ...prev.filter((g) => g.id !== createdGroup.id)]);
          await fetchSupabaseData(currentUser.id);
          return createdGroup;
        } catch (dbErr: any) {
          console.warn('Supabase DB operation skipped or failed, using local storage fallback:', dbErr?.message || dbErr);
          if (typeof window !== 'undefined' && (dbErr?.message?.includes('row-level security') || dbErr?.code === '42501')) {
            alert('Cloud Database Notice: Your Supabase database is blocking group creation due to RLS policies. Please run the 3-line SQL query in your Supabase SQL Editor so groups can sync across devices!');
          }
        }
      }

      // Local Fallback (for guest mode or if DB schema isn't loaded yet)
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
    } finally {
      setIsLoadingAsync(false);
    }
  };

  const addMemberToGroup = async (groupId: string, memberProfile: UserProfile) => {
    setIsLoadingAsync(true);
    try {
      if (hasSupabase && isValidUuid(memberProfile.id)) {
        try {
          const supabase = createClient();

          // Ensure profile exists in profiles table
          try {
            await supabase.from('profiles').upsert({
              id: memberProfile.id,
              full_name: memberProfile.full_name || 'Traveler',
              email: memberProfile.email || '',
              avatar_url: memberProfile.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${memberProfile.id}`,
            });
          } catch (pErr) {
            console.warn('Profile upsert warning in addMemberToGroup:', pErr);
          }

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
          return;
        } catch (dbErr: any) {
          console.warn('Supabase addMemberToGroup fallback:', dbErr?.message || dbErr);
        }
      }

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
    } finally {
      setIsLoadingAsync(false);
    }
  };

  const removeMemberFromGroup = async (groupId: string, userId: string) => {
    setIsLoadingAsync(true);
    try {
      if (hasSupabase && isValidUuid(currentUser.id) && isValidUuid(userId)) {
        try {
          const supabase = createClient();
          await supabase
            .from('group_members')
            .delete()
            .eq('group_id', groupId)
            .eq('user_id', userId);
          await fetchSupabaseData(currentUser.id);
          return;
        } catch (dbErr: any) {
          console.warn('Supabase removeMemberFromGroup fallback:', dbErr?.message || dbErr);
        }
      }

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
    } finally {
      setIsLoadingAsync(false);
    }
  };

  // Expense Operations
  const addExpense = async (expenseData: Omit<Expense, 'id' | 'created_at'>) => {
    setIsLoadingAsync(true);
    try {
      if (hasSupabase && isValidUuid(currentUser.id)) {
        try {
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

          if (eErr) throw new Error(eErr.message || 'Failed to insert expense');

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
        } catch (dbErr: any) {
          console.warn('Supabase addExpense fallback:', dbErr?.message || dbErr);
        }
      }

      const newExpense: Expense = {
        ...expenseData,
        id: `exp-${Date.now()}`,
        created_at: new Date().toISOString(),
      };

      const nextExpenses = [newExpense, ...expenses];
      setExpenses(nextExpenses);
      localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(nextExpenses));
      return newExpense;
    } finally {
      setIsLoadingAsync(false);
    }
  };

  const updateExpense = async (id: string, expenseData: Partial<Expense>) => {
    setIsLoadingAsync(true);
    try {
      if (hasSupabase && isValidUuid(currentUser.id)) {
        try {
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
          return;
        } catch (dbErr: any) {
          console.warn('Supabase updateExpense fallback:', dbErr?.message || dbErr);
        }
      }

      const updatedExpenses = expenses.map((e) => (e.id === id ? { ...e, ...expenseData } : e));
      setExpenses(updatedExpenses);
      localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(updatedExpenses));
    } finally {
      setIsLoadingAsync(false);
    }
  };

  const deleteExpense = async (id: string) => {
    setIsLoadingAsync(true);
    try {
      if (hasSupabase && isValidUuid(currentUser.id)) {
        try {
          const supabase = createClient();
          await supabase.from('expenses').delete().eq('id', id);
          await fetchSupabaseData(currentUser.id);
          return;
        } catch (dbErr: any) {
          console.warn('Supabase deleteExpense fallback:', dbErr?.message || dbErr);
        }
      }

      const updatedExpenses = expenses.filter((e) => e.id !== id);
      setExpenses(updatedExpenses);
      localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(updatedExpenses));
    } finally {
      setIsLoadingAsync(false);
    }
  };

  // Settlement Operations
  const recordSettlement = async (settlementData: Omit<Settlement, 'id' | 'created_at'>) => {
    setIsLoadingAsync(true);
    try {
      if (hasSupabase && isValidUuid(currentUser.id)) {
        try {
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

          if (sErr) throw new Error(sErr.message || 'Failed to record settlement');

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
        } catch (dbErr: any) {
          console.warn('Supabase recordSettlement fallback:', dbErr?.message || dbErr);
        }
      }

      const newSettlement: Settlement = {
        ...settlementData,
        id: `set-${Date.now()}`,
        created_at: new Date().toISOString(),
      };

      const nextSettlements = [newSettlement, ...settlements];
      setSettlements(nextSettlements);
      localStorage.setItem(STORAGE_KEYS.SETTLEMENTS, JSON.stringify(nextSettlements));
      return newSettlement;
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

  const joinGroupByInviteCode = async (rawInput: string) => {
    setIsLoadingAsync(true);
    try {
      let codeClean = rawInput.trim();
      if (codeClean.includes('/invite/')) {
        codeClean = codeClean.split('/invite/').pop()?.split('?')[0]?.split('#')[0] || codeClean;
      }
      codeClean = codeClean.trim().toUpperCase();

      if (!codeClean) throw new Error('Please enter a valid invite code or link');

      // 1. Check local groups first
      let targetGroup = groups.find(
        (g) => g.invite_code.toUpperCase() === codeClean
      );

      // 2. If not found in loaded groups, query Supabase DB by invite_code
      if (!targetGroup && hasSupabase) {
        try {
          const supabase = createClient();
          console.log('[joinGroupByInviteCode] Querying Supabase for invite code:', codeClean);
          const { data: dbGroup, error: gErr } = await supabase
            .from('groups')
            .select('*')
            .ilike('invite_code', codeClean)
            .maybeSingle();

          if (dbGroup) {
            console.log('[joinGroupByInviteCode] Found group in DB:', dbGroup.name, dbGroup.id);
            targetGroup = dbGroup;
          } else {
            console.warn('[joinGroupByInviteCode] No group found in DB for code:', codeClean, 'Error:', gErr);
          }
        } catch (err) {
          console.warn('Error querying group by invite code from Supabase:', err);
        }
      }

      if (!targetGroup) {
        throw new Error('Invalid or expired trip invite code. Please check and try again.');
      }

      // 1. Add current joining user to group
      await addMemberToGroup(targetGroup.id, currentUser);

      // 2. Ensure group creator is also in group_members if created_by is set
      if (hasSupabase && targetGroup.created_by && isValidUuid(targetGroup.created_by) && targetGroup.created_by !== currentUser.id) {
        try {
          const supabase = createClient();
          await supabase.from('group_members').insert({
            group_id: targetGroup.id,
            user_id: targetGroup.created_by,
            role: 'admin',
          });
        } catch (cErr) {
          // Creator may already exist in group_members
        }
      }

      await fetchSupabaseData(currentUser.id);
      return targetGroup;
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
    joinGroupByInviteCode,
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

const TripStoreContext = createContext<ReturnType<typeof useTripStoreController> | null>(null);

export function TripStoreProvider({ children }: { children: React.ReactNode }) {
  const store = useTripStoreController();
  return <TripStoreContext.Provider value={store}>{children}</TripStoreContext.Provider>;
}

export function useTripStore() {
  const context = useContext(TripStoreContext);
  if (!context) {
    throw new Error('useTripStore must be used within a TripStoreProvider');
  }
  return context;
}
