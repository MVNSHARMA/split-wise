'use client';

import React, { useState, useEffect } from 'react';
import { X, Plus, Image as ImageIcon, Check, DollarSign, MapPin, Tag, Users, FileText, Layers } from 'lucide-react';
import { Expense, GroupMember, CategoryType, SplitType, Payer } from '@/types';
import { CATEGORY_CONFIG, CURRENCY_SYMBOLS, formatCurrency } from '@/lib/utils/formatters';
import { calculateSplits } from '@/lib/utils/splitCalculator';

interface AddExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  members: GroupMember[];
  baseCurrency: string;
  currentUserId: string;
  editingExpense?: Expense | null;
  isLoading?: boolean;
  onSaveExpense: (expenseData: Omit<Expense, 'id' | 'created_at'>) => void;
}

export const AddExpenseModal: React.FC<AddExpenseModalProps> = ({
  isOpen,
  onClose,
  members,
  baseCurrency,
  currentUserId,
  editingExpense,
  isLoading = false,
  onSaveExpense,
}) => {
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<CategoryType>('food');
  const [place, setPlace] = useState('');
  const [amount, setAmount] = useState<string>('');
  const [currency, setCurrency] = useState(baseCurrency);

  const [isMultiplePayers, setIsMultiplePayers] = useState(false);
  const [singlePayerId, setSinglePayerId] = useState(currentUserId);
  const [payerAmounts, setPayerAmounts] = useState<Record<string, number>>({});

  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [splitType, setSplitType] = useState<SplitType>('equal');
  const [customSplitInputs, setCustomSplitInputs] = useState<Record<string, number>>({});

  const [receiptUrl, setReceiptUrl] = useState<string>('');
  const [note, setNote] = useState('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  useEffect(() => {
    if (editingExpense) {
      setDescription(editingExpense.description);
      setCategory(editingExpense.category);
      setPlace(editingExpense.place || '');
      setAmount(editingExpense.amount.toString());
      setCurrency(editingExpense.currency);

      if (editingExpense.paid_by.length > 1) {
        setIsMultiplePayers(true);
        const pMap: Record<string, number> = {};
        editingExpense.paid_by.forEach((p) => (pMap[p.user_id] = p.amount));
        setPayerAmounts(pMap);
      } else {
        setIsMultiplePayers(false);
        setSinglePayerId(editingExpense.paid_by[0]?.user_id || currentUserId);
      }

      const splitUserIds = editingExpense.splits?.map((s) => s.user_id) || members.map((m) => m.user_id);
      setSelectedMemberIds(splitUserIds);
      setSplitType(editingExpense.split_type);

      const splitInputsMap: Record<string, number> = {};
      editingExpense.splits?.forEach((s) => {
        splitInputsMap[s.user_id] = s.amount_owed;
      });
      setCustomSplitInputs(splitInputsMap);
      setReceiptUrl(editingExpense.receipt_url || '');
      setNote(editingExpense.note || '');
    } else {
      setDescription('');
      setCategory('food');
      setPlace('');
      setAmount('');
      setCurrency(baseCurrency);
      setIsMultiplePayers(false);
      setSinglePayerId(currentUserId);
      const allIds = members.map((m) => m.user_id);
      setSelectedMemberIds(allIds);
      setSplitType('equal');
      setCustomSplitInputs({});
      setReceiptUrl('');
      setNote('');
      setErrorMsg('');
    }
  }, [editingExpense, isOpen, members, baseCurrency, currentUserId]);

  if (!isOpen) return null;

  const numericAmount = parseFloat(amount) || 0;
  const splitResult = calculateSplits(numericAmount, splitType, selectedMemberIds, customSplitInputs);

  const toggleMemberSelection = (userId: string) => {
    if (selectedMemberIds.includes(userId)) {
      if (selectedMemberIds.length === 1) return;
      setSelectedMemberIds(selectedMemberIds.filter((id) => id !== userId));
    } else {
      setSelectedMemberIds([...selectedMemberIds, userId]);
    }
  };

  const handleReceiptUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setReceiptUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!description.trim()) {
      setErrorMsg('Please enter what the payment is for.');
      return;
    }

    if (numericAmount <= 0) {
      setErrorMsg('Please enter a valid expense amount greater than 0.');
      return;
    }

    let paidBy: Payer[] = [];
    if (isMultiplePayers) {
      const sumPaid = Object.values(payerAmounts).reduce((acc, v) => acc + (Number(v) || 0), 0);
      if (Math.abs(sumPaid - numericAmount) > 0.05) {
        setErrorMsg(`Payer amounts sum to ${sumPaid}, which doesn't match total expense amount ${numericAmount}.`);
        return;
      }
      paidBy = Object.entries(payerAmounts)
        .filter(([_, amt]) => Number(amt) > 0)
        .map(([uId, amt]) => ({ user_id: uId, amount: Number(amt) }));
    } else {
      paidBy = [{ user_id: singlePayerId, amount: numericAmount }];
    }

    if (!splitResult.isValid) {
      setErrorMsg(splitResult.errorMessage || 'Invalid split allocation.');
      return;
    }

    onSaveExpense({
      group_id: members[0]?.group_id || '',
      description: description.trim(),
      category,
      place: place.trim() || undefined,
      amount: numericAmount,
      currency,
      created_by: currentUserId,
      paid_by: paidBy,
      split_type: splitType,
      receipt_url: receiptUrl || undefined,
      note: note.trim() || undefined,
      splits: splitResult.splits,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/65 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-teal-500/20 overflow-hidden my-6">
        <div className="ocean-gradient-header px-6 py-4 text-white flex items-center justify-between">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Plus className="w-5 h-5 text-[#2EC4B6]" />
            {editingExpense ? 'Edit Expense' : 'Add New Expense'}
          </h2>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-white/20 text-white/80 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {errorMsg && (
            <div className="coral-badge p-3 rounded-xl text-xs font-semibold flex items-center gap-2">
              <span>⚠️ {errorMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#1B4965] mb-1">
              1. Description (What is this payment for?) *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Seafood Dinner at Shack, Jet Ski Rental, Villa Stay"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#2EC4B6] text-slate-800 font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#1B4965] mb-2 flex items-center gap-1">
              <Tag className="w-3.5 h-3.5 text-[#2EC4B6]" />
              2. Category *
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {(Object.keys(CATEGORY_CONFIG) as CategoryType[]).map((cat) => {
                const conf = CATEGORY_CONFIG[cat];
                const isSelected = category === cat;
                return (
                  <button
                    type="button"
                    key={cat}
                    onClick={() => setCategory(cat)}
                    className={`flex flex-col items-center justify-center p-2 rounded-xl border text-center transition-all ${
                      isSelected
                        ? 'bg-[#E6F8F6] border-[#2EC4B6] ring-2 ring-[#2EC4B6]/30 text-[#1EA89C] font-bold scale-105'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    <span className="text-xl">{conf.icon}</span>
                    <span className="text-[10px] mt-1 truncate max-w-full">{cat}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#1B4965] mb-1 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#4FB8A6]" />
              3. Place Spent (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Britto Shack Baga Beach, Candolim Rental"
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#2EC4B6] text-slate-800 text-sm font-medium"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#1B4965] mb-1 flex items-center gap-1">
                <DollarSign className="w-3.5 h-3.5 text-[#2EC4B6]" />
                4. Amount *
              </label>
              <input
                type="number"
                step="0.01"
                required
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#2EC4B6] text-lg font-bold text-[#1B4965]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#1B4965] mb-1">
                5. Currency
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#2EC4B6] text-sm font-bold text-slate-800 bg-white"
              >
                {Object.keys(CURRENCY_SYMBOLS).map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-[#1B4965]">
                6. Who Paid? *
              </label>
              <button
                type="button"
                onClick={() => setIsMultiplePayers(!isMultiplePayers)}
                className="text-xs text-[#2EC4B6] hover:underline font-semibold"
              >
                {isMultiplePayers ? 'Single Payer Mode' : '+ Multiple Payers'}
              </button>
            </div>

            {!isMultiplePayers ? (
              <select
                value={singlePayerId}
                onChange={(e) => setSinglePayerId(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#2EC4B6] text-sm font-medium text-slate-800 bg-white"
              >
                {members.map((m) => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.profile?.full_name || (m.user_id === currentUserId ? 'You (Creator)' : 'Member')}{' '}
                    {m.user_id === currentUserId ? '(You)' : ''}
                  </option>
                ))}
              </select>
            ) : (
              <div className="space-y-2 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <p className="text-[11px] text-slate-500 mb-2">Enter amount paid by each person:</p>
                {members.map((m) => (
                  <div key={m.user_id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-700">{m.profile?.full_name || (m.user_id === currentUserId ? 'You (Creator)' : 'Member')}:</span>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="0"
                      value={payerAmounts[m.user_id] || ''}
                      onChange={(e) =>
                        setPayerAmounts({ ...payerAmounts, [m.user_id]: parseFloat(e.target.value) || 0 })
                      }
                      className="w-28 px-2.5 py-1 rounded-lg border border-slate-200 font-semibold text-right"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold uppercase tracking-wider text-[#1B4965] flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-[#4FB8A6]" />
                Split Expense Among *
              </label>
              <button
                type="button"
                onClick={() =>
                  setSelectedMemberIds(
                    selectedMemberIds.length === members.length ? [currentUserId] : members.map((m) => m.user_id)
                  )
                }
                className="text-xs text-[#2EC4B6] hover:underline font-semibold"
              >
                {selectedMemberIds.length === members.length ? 'Deselect All' : 'Select All'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 mb-3">
              {members.map((m) => {
                const isChecked = selectedMemberIds.includes(m.user_id);
                return (
                  <button
                    type="button"
                    key={m.user_id}
                    onClick={() => toggleMemberSelection(m.user_id)}
                    className={`flex items-center gap-2 p-2 rounded-xl border text-left text-xs transition-all ${
                      isChecked
                        ? 'bg-[#E6F8F6] border-[#2EC4B6] text-[#1EA89C] font-semibold'
                        : 'border-slate-200 text-slate-500 opacity-65'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded flex items-center justify-center border ${
                        isChecked ? 'bg-[#2EC4B6] border-[#2EC4B6] text-white' : 'border-slate-300'
                      }`}
                    >
                      {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>
                    <span className="truncate">{m.profile?.full_name || (m.user_id === currentUserId ? 'You (Creator)' : 'Member')}</span>
                  </button>
                );
              })}
            </div>

            <label className="block text-xs font-bold uppercase tracking-wider text-[#1B4965] mb-1.5 flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-[#2EC4B6]" />
              Split Mode
            </label>
            <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-100 rounded-xl mb-3">
              {(['equal', 'exact', 'percentage', 'shares'] as SplitType[]).map((type) => (
                <button
                  type="button"
                  key={type}
                  onClick={() => setSplitType(type)}
                  className={`py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${
                    splitType === type
                      ? 'bg-white text-[#1B4965] shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>

            {splitType !== 'equal' && (
              <div className="space-y-2 p-3 bg-slate-50 rounded-xl border border-slate-200 mb-3">
                <p className="text-[11px] text-slate-500">
                  {splitType === 'exact'
                    ? 'Enter exact amount per person:'
                    : splitType === 'percentage'
                    ? 'Enter percentage per person (total = 100%):'
                    : 'Enter share multiplier per person:'}
                </p>
                {selectedMemberIds.map((mId) => {
                  const member = members.find((m) => m.user_id === mId);
                  return (
                    <div key={mId} className="flex items-center justify-between text-xs">
                      <span className="text-slate-700 font-medium">{member?.profile?.full_name || (mId === currentUserId ? 'You (Creator)' : 'Member')}:</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          step="any"
                          placeholder={splitType === 'shares' ? '1' : '0'}
                          value={customSplitInputs[mId] ?? ''}
                          onChange={(e) =>
                            setCustomSplitInputs({
                              ...customSplitInputs,
                              [mId]: parseFloat(e.target.value) || 0,
                            })
                          }
                          className="w-24 px-2 py-1 rounded-lg border border-slate-200 font-semibold text-right"
                        />
                        <span className="text-slate-400 font-bold">
                          {splitType === 'percentage' ? '%' : splitType === 'exact' ? currency : 'share(s)'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {numericAmount > 0 && splitResult.splits.length > 0 && (
              <div className="p-3 rounded-2xl bg-teal-50/80 border border-teal-200 text-xs">
                <p className="font-bold text-[#1B4965] mb-1.5 flex items-center gap-1">
                  <span>⚡ Live Split Preview:</span>
                </p>
                <div className="space-y-1">
                  {splitResult.splits.map((s) => {
                    const member = members.find((m) => m.user_id === s.user_id);
                    return (
                      <div key={s.user_id} className="flex items-center justify-between text-slate-700">
                        <span>{member?.profile?.full_name || 'Member'}:</span>
                        <span className="font-bold text-[#1EA89C]">
                          {formatCurrency(s.amount_owed, currency)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#1B4965] mb-1 flex items-center gap-1">
              <ImageIcon className="w-3.5 h-3.5 text-[#4FB8A6]" />
              Attach Receipt Photo (Optional)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={handleReceiptUpload}
              className="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#E6F8F6] file:text-[#1EA89C] hover:file:bg-[#d0f3ef]"
            />
            {receiptUrl && (
              <div className="mt-2 relative w-20 h-20 rounded-xl overflow-hidden border border-teal-300">
                <img src={receiptUrl} alt="Receipt preview" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setReceiptUrl('')}
                  className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#1B4965] mb-1 flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-[#2EC4B6]" />
              Note / Comment (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Great sunset night, parasailing addon included"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#2EC4B6] text-xs font-medium text-slate-700"
            />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="w-1/2 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="w-1/2 py-2.5 rounded-xl bg-gradient-to-r from-[#1B4965] to-[#2EC4B6] text-white font-semibold shadow-md hover:shadow-lg transition-all flex items-center justify-center"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : editingExpense ? (
                'Update Expense'
              ) : (
                'Save Expense'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
