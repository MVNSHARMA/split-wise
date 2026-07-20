# TripSplit 🏖️ — Ocean Vacation Trip Expense Splitter

**TripSplit** is a full-stack, mobile-first trip expense-splitting web application designed for group vacations, weekend getaways, and travel buddies. Built with **Next.js 14 App Router**, **TypeScript**, **Tailwind CSS**, and **Supabase** (Auth, Database, RLS, & Realtime).

---

## 🌟 Production Features & Architecture

1. **Beach & Ocean Visual Aesthetic**:
   - Palette: Deep Ocean Blue (`#1B4965`), Sea-Glass Green (`#4FB8A6`), Aqua Teal (`#2EC4B6`), Sandy Cream (`#FDF6E3`), and Soft Sunset Coral (`#FF6B6B`).
   - Wave dividers, glassmorphism cards, micro-animations, and phone-first layout.

2. **Secure Supabase Auth & Session Persistence**:
   - **Email/Password Sign-Up**: Requires email verification before users can log in.
   - **Google OAuth**: One-click Google sign-in (`supabase.auth.signInWithOAuth`).
   - **Password Reset Flow**: Triggers password reset emails and redirects to `/auth/reset-password`.
   - **Session Persistence**: Managed via `@supabase/ssr` cookies and JWT tokens. Passwords are never handled in client code.

3. **Database Persistence & Real-Time Sync**:
   - Full persistence across all devices tied to `auth.uid()`.
   - **Supabase Realtime**: Live updates for expenses, settlements, and activity logs across all group members.

4. **Strict Row Level Security (RLS)**:
   - Security definer functions and RLS policies enforced on all 9 tables (`profiles`, `groups`, `group_members`, `expenses`, `expense_splits`, `settlements`, `activity_logs`, `personal_wallet`, `personal_expenses`).
   - Users can only read or write data for trip groups they are members of.

5. **Group Trips & Debt Simplification**:
   - Create trips, invite members via shareable link or code (`/invite/[code]`).
   - Split Modes: **Equal**, **Exact Amounts**, **Percentages**, and **Shares** with a live recalculation preview.
   - **Smart Debt Solver**: Minimum Cash Flow graph algorithm minimizing group payments, complete with settlement confetti.

6. **"My Trip Wallet" & Spend Insights**:
   - Individual cash budget tracker with visual progress ring/bar.
   - Spend by Category Donut Chart, Spend by Person Bar Chart, Daily Timeline, and PDF/CSV Exporter.

---

## 🚀 Step-by-Step Production Setup & Deployment Guide

### STEP 1: Set Up Your Production Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project.
2. Navigate to **Project Settings → API** and copy:
   - **Project URL**
   - **Anon / Public Key**
3. In your Supabase Dashboard, open **SQL Editor**:
   - Copy the entire contents of [`supabase/schema.sql`](file:///Users/sharma/Library/Mobile%20Documents/com~apple~CloudDocs/Desktop/untitled%20folder/all%20projects%20combined%20/spilt-up-app/supabase/schema.sql) and execute it.
   - This creates all 9 database tables, triggers, indexes, and Row Level Security (RLS) policies.

4. Enable Auth Providers in **Authentication → Providers**:
   - **Email**: Ensure "Enable Email provider" and "Confirm email" are enabled.
   - **Google** (Optional): Provide Google Client ID & Client Secret from Google Cloud Console.

---

### STEP 2: Deploy App to Vercel

1. Push your repository to GitHub / GitLab / Bitbucket.
2. Go to [vercel.com/new](https://vercel.com/new) and import your repository.
3. In **Environment Variables**, add:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-supabase-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
4. Click **Deploy**. Vercel will build and deploy your app, providing a live domain (e.g. `https://tripsplit.vercel.app`).

---

### STEP 3: Update Supabase Site URL & Redirect URLs

To ensure email verification links, OAuth callbacks, and password reset emails redirect properly to your live domain:

1. In Supabase Dashboard, go to **Authentication → URL Configuration**.
2. Set **Site URL** to your live Vercel domain:
   ```text
   https://tripsplit.vercel.app
   ```
3. Add the following to **Redirect URLs**:
   ```text
   https://tripsplit.vercel.app/auth/callback
   https://tripsplit.vercel.app/auth/reset-password
   http://localhost:3000/auth/callback
   http://localhost:3000/auth/reset-password
   ```
4. Click **Save**.

---

### STEP 4: Confirm Multi-User Accessibility

Your deployed website is now live and publicly accessible:
- Any user can sign up, receive their email verification link, log in securely, and create or join trip groups.
- All expenses, debt simplification calculations, and personal trip wallet entries sync persistently to Supabase DB in real time.

---

## 💻 Local Development

```bash
# Install dependencies
npm install

# Create .env.local
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# Start Next.js development server
npm run dev
```

App runs locally at [http://localhost:3000](http://localhost:3000).
