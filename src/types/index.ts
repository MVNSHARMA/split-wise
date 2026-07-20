export type CategoryType = 'food' | 'stay' | 'transport' | 'activities' | 'shopping' | 'other';
export type SplitType = 'equal' | 'exact' | 'percentage' | 'shares';

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  avatar_url?: string;
  phone?: string;
}

export interface GroupMember {
  id: string;
  group_id: string;
  user_id: string;
  role: 'admin' | 'member';
  joined_at: string;
  profile?: UserProfile;
}

export interface TripGroup {
  id: string;
  name: string;
  cover_emoji: string;
  base_currency: string;
  invite_code: string;
  created_by?: string;
  start_date?: string;
  end_date?: string;
  created_at: string;
  members?: GroupMember[];
}

export interface Payer {
  user_id: string;
  amount: number;
}

export interface ExpenseSplit {
  id?: string;
  expense_id?: string;
  user_id: string;
  amount_owed: number;
  user_name?: string;
}

export interface Expense {
  id: string;
  group_id: string;
  description: string;
  category: CategoryType;
  place?: string;
  amount: number;
  currency: string;
  created_by: string;
  paid_by: Payer[];
  split_type: SplitType;
  receipt_url?: string;
  note?: string;
  created_at: string;
  splits?: ExpenseSplit[];
}

export interface Settlement {
  id: string;
  group_id: string;
  from_user: string;
  to_user: string;
  amount: number;
  payment_method?: string;
  note?: string;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  group_id: string;
  type: 'expense_created' | 'expense_edited' | 'expense_deleted' | 'settlement_created' | 'member_joined';
  actor_id: string;
  actor_name?: string;
  details: {
    title?: string;
    amount?: number;
    currency?: string;
    from_name?: string;
    to_name?: string;
    extra?: string;
  };
  created_at: string;
}

export interface PersonalWallet {
  user_id: string;
  starting_amount: number;
  currency: string;
  updated_at: string;
}

export interface PersonalExpense {
  id: string;
  user_id: string;
  description: string;
  category: CategoryType;
  amount: number;
  expense_date: string;
  created_at: string;
}

export interface PairwiseBalance {
  other_user_id: string;
  other_user_name: string;
  net_amount: number; // positive = they owe you, negative = you owe them
}

export interface SimplifiedDebt {
  from_user: string;
  from_name: string;
  to_user: string;
  to_name: string;
  amount: number;
}
