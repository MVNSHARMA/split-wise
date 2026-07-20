'use client';

import React from 'react';
import {
  PieChart as RePieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';
import { PieChart, BarChart3, TrendingUp } from 'lucide-react';
import { Expense, GroupMember, CategoryType } from '@/types';
import { CATEGORY_CONFIG, formatCurrency, formatDate } from '@/lib/utils/formatters';

interface InsightsTabProps {
  expenses: Expense[];
  members: GroupMember[];
  baseCurrency: string;
}

export const InsightsTab: React.FC<InsightsTabProps> = ({ expenses, members, baseCurrency }) => {
  // 1. Spend by Category
  const categoryTotals: Record<CategoryType, number> = {
    food: 0,
    stay: 0,
    transport: 0,
    activities: 0,
    shopping: 0,
    other: 0,
  };

  expenses.forEach((e) => {
    if (categoryTotals[e.category] !== undefined) {
      categoryTotals[e.category] += Number(e.amount || 0);
    }
  });

  const categoryData = Object.entries(categoryTotals)
    .filter(([_, val]) => val > 0)
    .map(([cat, val]) => ({
      name: CATEGORY_CONFIG[cat as CategoryType]?.label || cat,
      value: val,
      color: CATEGORY_CONFIG[cat as CategoryType]?.hex || '#4FB8A6',
      icon: CATEGORY_CONFIG[cat as CategoryType]?.icon || '📦',
    }));

  // 2. Spend by Person (Who paid total)
  const memberNameMap: Record<string, string> = {};
  members.forEach((m) => (memberNameMap[m.user_id] = m.profile?.full_name || 'Member'));

  const personTotals: Record<string, number> = {};
  members.forEach((m) => (personTotals[m.user_id] = 0));

  expenses.forEach((e) => {
    e.paid_by.forEach((p) => {
      if (personTotals[p.user_id] !== undefined) {
        personTotals[p.user_id] += Number(p.amount || 0);
      }
    });
  });

  const personData = Object.entries(personTotals).map(([uId, val]) => ({
    name: memberNameMap[uId]?.split(' ')[0] || 'Member',
    amount: val,
  }));

  // 3. Spend Over Time (Timeline)
  const timelineMap: Record<string, number> = {};
  expenses.forEach((e) => {
    const day = e.created_at.split('T')[0];
    timelineMap[day] = (timelineMap[day] || 0) + Number(e.amount || 0);
  });

  const timelineData = Object.entries(timelineMap)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([day, val]) => ({
      date: formatDate(day),
      amount: val,
    }));

  const totalTripSpend = expenses.reduce((acc, e) => acc + Number(e.amount || 0), 0);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Banner Summary */}
      <div className="bg-gradient-to-r from-[#1B4965] via-[#2EC4B6] to-[#4FB8A6] rounded-3xl p-6 text-white shadow-xl">
        <p className="text-xs uppercase tracking-widest font-semibold text-teal-100">Total Group Trip Spend</p>
        <h2 className="text-3xl font-extrabold mt-1">{formatCurrency(totalTripSpend, baseCurrency)}</h2>
        <p className="text-xs text-teal-100/80 mt-2">
          Across {expenses.length} expense{expenses.length === 1 ? '' : 's'} logged
        </p>
      </div>

      {expenses.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 text-center text-slate-400 border border-slate-200">
          <PieChart className="w-10 h-10 mx-auto mb-2 text-slate-300" />
          <p className="text-sm font-semibold">No expenses added yet</p>
          <p className="text-xs mt-1">Add your first expense to generate visual insights charts!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* 1. Spend by Category Donut */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-teal-500/20 shadow-sm">
            <h3 className="font-bold text-base text-[#1B4965] mb-4 flex items-center gap-2">
              <PieChart className="w-5 h-5 text-[#2EC4B6]" />
              Spend by Category
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <RePieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={85}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: any) => formatCurrency(Number(value), baseCurrency)} />
                </RePieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-2">
              {categoryData.map((cat) => (
                <div key={cat.name} className="flex items-center gap-2 text-xs">
                  <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: cat.color }}></span>
                  <span className="truncate text-slate-600">
                    {cat.icon} {cat.name}: <strong className="text-slate-800">{formatCurrency(cat.value, baseCurrency)}</strong>
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Spend by Person Bar Chart */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-teal-500/20 shadow-sm">
            <h3 className="font-bold text-base text-[#1B4965] mb-4 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#4FB8A6]" />
              Spend by Person (Paid Total)
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={personData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(value: any) => formatCurrency(Number(value), baseCurrency)} />
                  <Bar dataKey="amount" fill="#2EC4B6" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 3. Spend Timeline Line/Bar */}
          <div className="md:col-span-2 bg-white rounded-3xl p-5 sm:p-6 border border-teal-500/20 shadow-sm">
            <h3 className="font-bold text-base text-[#1B4965] mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[#1B4965]" />
              Daily Spend Timeline
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={timelineData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(value: any) => formatCurrency(Number(value), baseCurrency)} />
                  <Bar dataKey="amount" fill="#1B4965" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
