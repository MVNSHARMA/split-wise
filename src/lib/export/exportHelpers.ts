import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { TripGroup, Expense, Settlement, GroupMember } from '@/types';
import { formatCurrency, formatDate, CATEGORY_CONFIG } from '@/lib/utils/formatters';
import { calculateMemberNetBalances, calculateSimplifiedDebts } from '@/lib/utils/debtSimplifier';

export function exportGroupToCSV(group: TripGroup, expenses: Expense[], settlements: Settlement[]) {
  const currency = group.base_currency || 'INR';
  const memberMap: Record<string, string> = {};
  group.members?.forEach((m) => {
    memberMap[m.user_id] = m.profile?.full_name || 'Member';
  });

  let csvContent = `TripSplit Expense Summary - ${group.name}\n`;
  csvContent += `Base Currency: ${currency}\n`;
  csvContent += `Generated Date: ${new Date().toLocaleDateString()}\n\n`;

  // Expenses Table
  csvContent += `EXPENSES\n`;
  csvContent += `Date,Description,Category,Place,Paid By,Split Type,Amount (${currency}),Note\n`;

  expenses.forEach((e) => {
    const paidByStr = e.paid_by
      .map((p) => `${memberMap[p.user_id] || 'User'} (${formatCurrency(p.amount, currency)})`)
      .join('; ');
    const desc = `"${e.description.replace(/"/g, '""')}"`;
    const place = `"${(e.place || '').replace(/"/g, '""')}"`;
    const note = `"${(e.note || '').replace(/"/g, '""')}"`;
    csvContent += `${formatDate(e.created_at)},${desc},${CATEGORY_CONFIG[e.category]?.label || e.category},${place},"${paidByStr}",${e.split_type},${e.amount},${note}\n`;
  });

  // Settlements Table
  csvContent += `\nSETTLEMENTS & PAYMENTS\n`;
  csvContent += `Date,From Member,To Member,Payment Method,Amount (${currency}),Note\n`;
  settlements.forEach((s) => {
    csvContent += `${formatDate(s.created_at)},"${memberMap[s.from_user] || s.from_user}","${memberMap[s.to_user] || s.to_user}",${s.payment_method || 'Cash'},${s.amount},"${(s.note || '').replace(/"/g, '""')}"\n`;
  });

  // Download trigger
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${group.name.replace(/[^a-zA-Z0-9]/g, '_')}_expenses.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function exportGroupToPDF(group: TripGroup, expenses: Expense[], settlements: Settlement[]) {
  const doc = new jsPDF();
  const currency = group.base_currency || 'INR';
  const members = group.members || [];
  const memberMap: Record<string, string> = {};
  members.forEach((m) => {
    memberMap[m.user_id] = m.profile?.full_name || 'Member';
  });

  // Ocean Deep Blue Header background banner
  doc.setFillColor(27, 73, 101); // #1B4965
  doc.rect(0, 0, 210, 35, 'F');

  // Title
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text(`TripSplit - ${group.name}`, 14, 18);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Exported on ${new Date().toLocaleDateString()} | Currency: ${currency}`, 14, 27);

  let startY = 45;

  // 1. Group Net Settlement Summary
  doc.setTextColor(15, 44, 61);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('1. Group Balances & Net Settlement', 14, startY);
  startY += 6;

  const netBalances = calculateMemberNetBalances(members, expenses, settlements);
  const balanceRows = Object.entries(netBalances).map(([userId, bal]) => [
    memberMap[userId] || 'Member',
    bal > 0 ? `+${formatCurrency(bal, currency)} (Owed)` : bal < 0 ? `${formatCurrency(bal, currency)} (Owes)` : 'Settled (₹0)',
  ]);

  autoTable(doc, {
    startY: startY,
    head: [['Member', 'Net Status']],
    body: balanceRows,
    headStyles: { fillColor: [46, 196, 182], textColor: [255, 255, 255], fontStyle: 'bold' },
    margin: { left: 14, right: 14 },
    theme: 'grid',
  });

  startY = (doc as any).lastAutoTable.finalY + 12;

  // 2. Simplified Debt Settlement Plan
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('2. Minimum Settlement Payments', 14, startY);
  startY += 6;

  const simplified = calculateSimplifiedDebts(members, expenses, settlements);
  const simplifiedRows = simplified.length
    ? simplified.map((s) => [s.from_name, s.to_name, formatCurrency(s.amount, currency)])
    : [['All settled!', 'No pending payments', '-']];

  autoTable(doc, {
    startY: startY,
    head: [['Payer (Who owes)', 'Recipient (Pay to)', 'Amount']],
    body: simplifiedRows,
    headStyles: { fillColor: [79, 184, 166], textColor: [255, 255, 255], fontStyle: 'bold' },
    margin: { left: 14, right: 14 },
    theme: 'grid',
  });

  startY = (doc as any).lastAutoTable.finalY + 12;

  // 3. Itemized Expenses
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('3. Detailed Expenses List', 14, startY);
  startY += 6;

  const expenseRows = expenses.map((e) => {
    const paidByStr = e.paid_by.map((p) => memberMap[p.user_id] || 'User').join(', ');
    return [
      formatDate(e.created_at),
      e.description,
      CATEGORY_CONFIG[e.category]?.label || e.category,
      paidByStr,
      formatCurrency(e.amount, currency),
    ];
  });

  autoTable(doc, {
    startY: startY,
    head: [['Date', 'Description', 'Category', 'Paid By', 'Amount']],
    body: expenseRows,
    headStyles: { fillColor: [27, 73, 101], textColor: [255, 255, 255], fontStyle: 'bold' },
    margin: { left: 14, right: 14 },
    theme: 'striped',
  });

  // Download PDF file
  doc.save(`${group.name.replace(/[^a-zA-Z0-9]/g, '_')}_trip_report.pdf`);
}
