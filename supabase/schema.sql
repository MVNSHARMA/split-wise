-- =========================================================
-- TripSplit - Complete Database Schema & RLS Policies
-- Production Supabase Setup Script
-- =========================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ---------------------------------------------------------
-- 1. PROFILES TABLE
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  avatar_url TEXT,
  phone TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Trigger to create profile automatically on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', SPLIT_PART(NEW.email, '@', 1)),
    NEW.email,
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    avatar_url = COALESCE(EXCLUDED.avatar_url, public.profiles.avatar_url);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- ---------------------------------------------------------
-- 2. GROUPS TABLE (TRIPS)
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  cover_emoji TEXT DEFAULT '🏖️',
  base_currency TEXT NOT NULL DEFAULT 'INR',
  invite_code TEXT UNIQUE NOT NULL DEFAULT SUBSTRING(MD5(RANDOM()::TEXT), 1, 8),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  start_date DATE,
  end_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);


-- ---------------------------------------------------------
-- 3. GROUP MEMBERS TABLE
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.group_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'member')) DEFAULT 'member',
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(group_id, user_id)
);


-- ---------------------------------------------------------
-- 4. EXPENSES TABLE
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('food', 'stay', 'transport', 'activities', 'shopping', 'other')),
  place TEXT,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  paid_by JSONB NOT NULL, -- Array of {user_id: string, amount: number}
  split_type TEXT NOT NULL CHECK (split_type IN ('equal', 'exact', 'percentage', 'shares')) DEFAULT 'equal',
  receipt_url TEXT,
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);


-- ---------------------------------------------------------
-- 5. EXPENSE SPLITS TABLE
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.expense_splits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_id UUID NOT NULL REFERENCES public.expenses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount_owed NUMERIC(12, 2) NOT NULL CHECK (amount_owed >= 0),
  UNIQUE(expense_id, user_id)
);


-- ---------------------------------------------------------
-- 6. SETTLEMENTS TABLE
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.settlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  from_user UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  to_user UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  payment_method TEXT DEFAULT 'UPI / Cash',
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);


-- ---------------------------------------------------------
-- 7. ACTIVITY LOGS TABLE
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('expense_created', 'expense_edited', 'expense_deleted', 'settlement_created', 'member_joined')),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  details JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);


-- ---------------------------------------------------------
-- 8. PERSONAL WALLET & PERSONAL EXPENSES TABLES
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.personal_wallet (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  starting_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'INR',
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.personal_expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('food', 'stay', 'transport', 'activities', 'shopping', 'other')),
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  expense_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);


-- =========================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =========================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expense_splits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.personal_wallet ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.personal_expenses ENABLE ROW LEVEL SECURITY;

-- Security Definer helper: Check if user is member of group
CREATE OR REPLACE FUNCTION public.is_group_member(_group_id UUID, _user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.group_members
    WHERE group_id = _group_id AND user_id = _user_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 1. Profiles Policies
DROP POLICY IF EXISTS "Profiles readable by authenticated users" ON public.profiles;
CREATE POLICY "Profiles readable by authenticated users" ON public.profiles
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id);

-- 2. Groups Policies
DROP POLICY IF EXISTS "Groups viewable by members" ON public.groups;
CREATE POLICY "Groups viewable by members" ON public.groups
  FOR SELECT TO authenticated
  USING (public.is_group_member(id, auth.uid()));

DROP POLICY IF EXISTS "Users can create groups" ON public.groups;
CREATE POLICY "Users can create groups" ON public.groups
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "Admins can update group" ON public.groups;
CREATE POLICY "Admins can update group" ON public.groups
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.group_members
    WHERE group_id = public.groups.id AND user_id = auth.uid() AND role = 'admin'
  ));

-- 3. Group Members Policies
DROP POLICY IF EXISTS "Members viewable by fellow group members" ON public.group_members;
CREATE POLICY "Members viewable by fellow group members" ON public.group_members
  FOR SELECT TO authenticated
  USING (public.is_group_member(group_id, auth.uid()));

DROP POLICY IF EXISTS "Users can join or admins can add members" ON public.group_members;
CREATE POLICY "Users can join or admins can add members" ON public.group_members
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() OR public.is_group_member(group_id, auth.uid()));

DROP POLICY IF EXISTS "Admins can remove members or self leave" ON public.group_members;
CREATE POLICY "Admins can remove members or self leave" ON public.group_members
  FOR DELETE TO authenticated
  USING (user_id = auth.uid() OR EXISTS (
    SELECT 1 FROM public.group_members
    WHERE group_id = public.group_members.group_id AND user_id = auth.uid() AND role = 'admin'
  ));

-- 4. Expenses Policies
DROP POLICY IF EXISTS "Expenses viewable by group members" ON public.expenses;
CREATE POLICY "Expenses viewable by group members" ON public.expenses
  FOR SELECT TO authenticated
  USING (public.is_group_member(group_id, auth.uid()));

DROP POLICY IF EXISTS "Group members can insert expenses" ON public.expenses;
CREATE POLICY "Group members can insert expenses" ON public.expenses
  FOR INSERT TO authenticated
  WITH CHECK (public.is_group_member(group_id, auth.uid()));

DROP POLICY IF EXISTS "Creator or Group Admin can update expenses" ON public.expenses;
CREATE POLICY "Creator or Group Admin can update expenses" ON public.expenses
  FOR UPDATE TO authenticated
  USING (
    created_by = auth.uid() OR EXISTS (
      SELECT 1 FROM public.group_members
      WHERE group_id = public.expenses.group_id AND user_id = auth.uid() AND role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Creator or Group Admin can delete expenses" ON public.expenses;
CREATE POLICY "Creator or Group Admin can delete expenses" ON public.expenses
  FOR DELETE TO authenticated
  USING (
    created_by = auth.uid() OR EXISTS (
      SELECT 1 FROM public.group_members
      WHERE group_id = public.expenses.group_id AND user_id = auth.uid() AND role = 'admin'
    )
  );

-- 5. Expense Splits Policies
DROP POLICY IF EXISTS "Expense splits viewable by group members" ON public.expense_splits;
CREATE POLICY "Expense splits viewable by group members" ON public.expense_splits
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.expenses e
    WHERE e.id = expense_id AND public.is_group_member(e.group_id, auth.uid())
  ));

DROP POLICY IF EXISTS "Group members can manage splits" ON public.expense_splits;
CREATE POLICY "Group members can manage splits" ON public.expense_splits
  FOR ALL TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.expenses e
    WHERE e.id = expense_id AND public.is_group_member(e.group_id, auth.uid())
  ));

-- 6. Settlements Policies
DROP POLICY IF EXISTS "Settlements viewable by group members" ON public.settlements;
CREATE POLICY "Settlements viewable by group members" ON public.settlements
  FOR SELECT TO authenticated
  USING (public.is_group_member(group_id, auth.uid()));

DROP POLICY IF EXISTS "Group members can create settlements" ON public.settlements;
CREATE POLICY "Group members can create settlements" ON public.settlements
  FOR INSERT TO authenticated
  WITH CHECK (public.is_group_member(group_id, auth.uid()));

-- 7. Activity Logs Policies
DROP POLICY IF EXISTS "Activity logs viewable by group members" ON public.activity_logs;
CREATE POLICY "Activity logs viewable by group members" ON public.activity_logs
  FOR SELECT TO authenticated
  USING (public.is_group_member(group_id, auth.uid()));

DROP POLICY IF EXISTS "Group members can create activity logs" ON public.activity_logs;
CREATE POLICY "Activity logs can be inserted" ON public.activity_logs
  FOR INSERT TO authenticated
  WITH CHECK (public.is_group_member(group_id, auth.uid()));

-- 8. Personal Wallet Policies
DROP POLICY IF EXISTS "Personal wallet owner access" ON public.personal_wallet;
CREATE POLICY "Personal wallet owner access" ON public.personal_wallet
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 9. Personal Expenses Policies
DROP POLICY IF EXISTS "Personal expenses owner access" ON public.personal_expenses;
CREATE POLICY "Personal expenses owner access" ON public.personal_expenses
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);


-- Enable Realtime Subscriptions
ALTER PUBLICATION supabase_realtime ADD TABLE public.expenses;
ALTER PUBLICATION supabase_realtime ADD TABLE public.settlements;
ALTER PUBLICATION supabase_realtime ADD TABLE public.group_members;
ALTER PUBLICATION supabase_realtime ADD TABLE public.activity_logs;
