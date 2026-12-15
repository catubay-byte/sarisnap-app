import React, { useMemo, useState } from 'react';
import {
  Building2,
  Calendar,
  Download,
  FileSpreadsheet,
  Pencil,
  Printer,
  ReceiptText,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  BirTaxRegime,
  EXPENSE_CATEGORIES,
  getBusinessCategoryLabel,
  StoreTransaction,
} from '../types/sukipay';

type ReportPeriodMode = 'monthly' | 'quarter' | 'annual' | 'all';
type QuarterNumber = 1 | 2 | 3 | 4;

const MONTH_NAMES_TL = [
  'Enero',
  'Pebrero',
  'Marso',
  'Abril',
  'Mayo',
  'Hunyo',
  'Hulyo',
  'Agosto',
  'Setyembre',
  'Oktubre',
  'Nobyembre',
  'Disyembre',
];

const QUARTER_LABELS: Record<QuarterNumber, string> = {
  1: 'Q1 (Ene – Mar)',
  2: 'Q2 (Abr – Hun)',
  3: 'Q3 (Hul – Set)',
  4: 'Q4 (Okt – Dis)',
};

const TX_TYPE_LABELS: Record<StoreTransaction['txType'], string> = {
  pos_sale: 'Benta (POS)',
  eload: 'E-Load',
  bill_pay: 'Bills Payment',
  qr_cashin: 'QR Cash-In',
  utang_bayad: 'Bayad sa Utang',
};

function formatPeso(amount: number): string {
  return `₱${amount.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function csvCell(value: string | number): string {
  const str = String(value ?? '');
  return `"${str.replace(/"/g, '""')}"`;
}

function getLocalMonthKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function getCurrentQuarter(date = new Date()): QuarterNumber {
  const month = date.getMonth();
  return (Math.floor(month / 3) + 1) as QuarterNumber;
}

export const BirSalesReportPanel: React.FC = () => {
  const { transactions, expenses, profile, requestOpenSubscriptionModal, showToast } = useStore();

  const now = new Date();
  const [periodMode, setPeriodMode] = useState<ReportPeriodMode>('monthly');
  const [selectedMonth, setSelectedMonth] = useState<string>(() => getLocalMonthKey(now));
  const [selectedQuarter, setSelectedQuarter] = useState<QuarterNumber>(() =>
    getCurrentQuarter(now)
  );
  const [selectedYear, setSelectedYear] = useState<number>(() => now.getFullYear());

  const availableYears = useMemo(() => {
    const years = new Set<number>([now.getFullYear()]);
    for (const tx of transactions) {
      years.add(new Date(tx.createdAtMs).getFullYear());
    }
    for (const exp of expenses) {
      years.add(new Date(exp.createdAtMs).getFullYear());
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [transactions, expenses, now]);

  const { rangeStartMs, rangeEndMs, periodLabel, periodSlug } = useMemo(() => {
    if (periodMode === 'monthly') {
      const [yStr, mStr] = selectedMonth.split('-');
      const year = Number(yStr) || now.getFullYear();
      const monthIdx = Math.max(0, Math.min(11, (Number(mStr) || 1) - 1));
      const start = new Date(year, monthIdx, 1, 0, 0, 0, 0).getTime();
      const end = new Date(year, monthIdx + 1, 0, 23, 59, 59, 999).getTime();
      return {
        rangeStartMs: start,
        rangeEndMs: end,
        periodLabel: `${MONTH_NAMES_TL[monthIdx]} ${year}`,
        periodSlug: `${year}-${String(monthIdx + 1).padStart(2, '0')}`,
      };
    }

    if (periodMode === 'quarter') {
      const startMonth = (selectedQuarter - 1) * 3;
      const start = new Date(selectedYear, startMonth, 1, 0, 0, 0, 0).getTime();
      const end = new Date(selectedYear, startMonth + 3, 0, 23, 59, 59, 999).getTime();
      return {
        rangeStartMs: start,
        rangeEndMs: end,
        periodLabel: `Q${selectedQuarter} ${selectedYear} (${QUARTER_LABELS[selectedQuarter].replace(/^Q\d\s*/, '')})`,
        periodSlug: `Q${selectedQuarter}-${selectedYear}`,
      };
    }

    if (periodMode === 'annual') {
      const start = new Date(selectedYear, 0, 1, 0, 0, 0, 0).getTime();
      const end = new Date(selectedYear, 11, 31, 23, 59, 59, 999).getTime();
      return {
        rangeStartMs: start,
        rangeEndMs: end,
        periodLabel: `Buong Taon ${selectedYear}`,
        periodSlug: `taon-${selectedYear}`,
      };
    }

    return {
      rangeStartMs: 0,
      rangeEndMs: Number.MAX_SAFE_INTEGER,
      periodLabel: 'Lahat ng Naitalang Petsa',
      periodSlug: 'lahat',
    };
  }, [periodMode, selectedMonth, selectedQuarter, selectedYear, now]);

  const periodTransactions = useMemo(
    () =>
      transactions
        .filter((t) => t.createdAtMs >= rangeStartMs && t.createdAtMs <= rangeEndMs)
        .sort((a, b) => b.createdAtMs - a.createdAtMs),
    [transactions, rangeStartMs, rangeEndMs]
  );

  const periodExpenses = useMemo(
    () =>
      expenses
        .filter((e) => e.createdAtMs >= rangeStartMs && e.createdAtMs <= rangeEndMs)
        .sort((a, b) => b.createdAtMs - a.createdAtMs),
    [expenses, rangeStartMs, rangeEndMs]
  );

  const taxRegime: BirTaxRegime = profile.birTaxRegime || 'Non-VAT (3% Percentage Tax)';

  const summary = useMemo(() => {
    const salesTransactions = periodTransactions.filter((t) => t.txType !== 'utang_bayad');
    const utangCollectionTxs = periodTransactions.filter((t) => t.txType === 'utang_bayad');

    const grossSales = salesTransactions.reduce((sum, t) => sum + t.totalAmount, 0);
    const cashSales = salesTransactions
      .filter((t) => t.paymentMethod === 'cash')
      .reduce((sum, t) => sum + t.totalAmount, 0);
    const gcashSales = salesTransactions
      .filter((t) => t.paymentMethod === 'gcash')
      .reduce((sum, t) => sum + t.totalAmount, 0);
    const mayaSales = salesTransactions
      .filter((t) => t.paymentMethod === 'maya')
      .reduce((sum, t) => sum + t.totalAmount, 0);
    const utangSales = salesTransactions
      .filter((t) => t.paymentMethod === 'utang')
      .reduce((sum, t) => sum + t.totalAmount, 0);

    const utangCollections = utangCollectionTxs.reduce((sum, t) => sum + t.totalAmount, 0);
    const totalCashAndDigitalCollected = cashSales + gcashSales + mayaSales + utangCollections;
    const totalCommissions = periodTransactions.reduce((sum, t) => sum + t.commissionEarned, 0);
    const totalExpenses = periodExpenses.reduce((sum, e) => sum + e.amount, 0);
    const netIncomeBeforeTax = grossSales - totalExpenses;

    const expenseByCategory = EXPENSE_CATEGORIES.map((category) => {
      const items = periodExpenses.filter((e) => e.category === category);
      const total = items.reduce((sum, e) => sum + e.amount, 0);
      return { category, count: items.length, total };
    })
      .filter((row) => row.total > 0)
      .sort((a, b) => b.total - a.total);

    // BIR computation per regime
    let birForm = 'BIR Form 2551Q (Quarterly Percentage Tax)';
    let vatableSales = 0;
    let outputVat = 0;
    let taxableBase = grossSales;
    let estimatedTax = 0;
    let taxNote = '3% ng Gross Sales / Receipts para sa Non-VAT taxpayer.';

    if (taxRegime === 'VAT Registered (12%)') {
      birForm = 'BIR Form 2550M / 2550Q (12% Value-Added Tax)';
      vatableSales = grossSales / 1.12;
      outputVat = grossSales - vatableSales;
      taxableBase = vatableSales;
      estimatedTax = outputVat;
      taxNote =
        'Ang Gross Sales ay VAT-inclusive (Sales ÷ 1.12 = VATable Sales; 12% ang Output VAT, wala pang bawas na Input VAT).';
    } else if (taxRegime === 'Non-VAT (8% Income Tax)') {
      birForm = 'BIR Form 1701Q / 1701A (8% Income Tax Rate)';
      if (periodMode === 'annual' || periodMode === 'all') {
        taxableBase = Math.max(0, grossSales - 250000);
        estimatedTax = taxableBase * 0.08;
        taxNote =
          'May ₱250,000 taunang exemption sa ilalim ng TRAIN Law; 8% lang sa sobra sa ₱250,000.';
      } else {
        taxableBase = grossSales;
        estimatedTax = grossSales * 0.08;
        taxNote =
          'Gabay na 8% sa Gross Sales ng napiling buwan/quarter (tandaan: sa opisyal na 1701Q/1701A filing, may ₱250,000 cumulative annual exemption).';
      }
    } else if (taxRegime === 'BMBE / Exempt') {
      birForm = 'BMBE Certificate (R.A. 9178 — Income Tax Exempt)';
      taxableBase = grossSales;
      estimatedTax = 0;
      taxNote =
        'Exempt sa Income Tax ang mga rehistradong Barangay Micro Business Enterprise (BMBE); panatilihin pa rin ang sales at expense books.';
    } else {
      birForm = 'BIR Form 2551Q (3% Percentage Tax)';
      taxableBase = grossSales;
      estimatedTax = grossSales * 0.03;
      taxNote = 'Kuwenta ng 3% Percentage Tax base sa Gross Sales (hiwalay ang bayad sa utang).';
    }

    return {
      salesCount: salesTransactions.length,
      utangCollectionCount: utangCollectionTxs.length,
      grossSales,
      cashSales,
      gcashSales,
      mayaSales,
      utangSales,
      utangCollections,
      totalCashAndDigitalCollected,
      totalCommissions,
      totalExpenses,
      netIncomeBeforeTax,
      expenseByCategory,
      birForm,
      vatableSales,
      outputVat,
      taxableBase,
      estimatedTax,
      taxNote,
    };
  }, [periodTransactions, periodExpenses, taxRegime, periodMode]);

  const handleExportBirCsv = () => {
    const businessTypeLabel = profile.businessType || 'Sari-Sari Store';
    const lines: string[] = [];
    const pushRow = (cols: Array<string | number>) => {
      lines.push(cols.map(csvCell).join(','));
    };

    pushRow(['SARISNAP BIR SALES & EXPENSE REPORT']);
    pushRow(['Pangalan ng Negosyo', profile.storeName]);
    pushRow(['Uri ng Negosyo', businessTypeLabel]);
    pushRow(['May-ari / Taxpayer', profile.ownerName]);
    pushRow(['Address / Barangay', profile.barangay || '-']);
    pushRow(['BIR TIN', profile.tin || 'Hindi pa nakalagay']);
    pushRow(['BIR Tax Classification', taxRegime]);
    pushRow(['Sakop na Petsa (Period)', periodLabel]);
    pushRow(['Na-export noong', new Date().toLocaleString('en-PH')]);
    pushRow([]);

    pushRow(['BUOD PARA SA BIR / BOOKKEEPER', 'Halaga (PHP)']);
    pushRow(['Kabuuang Benta (Gross Sales - hindi kasama ang Utang Collection)', summary.grossSales.toFixed(2)]);
    pushRow(['  - Cash Sales', summary.cashSales.toFixed(2)]);
    pushRow(['  - GCash Sales', summary.gcashSales.toFixed(2)]);
    pushRow(['  - Maya Sales', summary.mayaSales.toFixed(2)]);
    pushRow(['  - Credit / Utang Sales', summary.utangSales.toFixed(2)]);
    pushRow(['Koleksyon sa Utang (Utang Bayad - hiwalay upang hindi ma-double count)', summary.utangCollections.toFixed(2)]);
    pushRow(['Kabuuang Pumasok na Pera (Cash/GCash/Maya + Utang Bayad)', summary.totalCashAndDigitalCollected.toFixed(2)]);
    pushRow(['Komisyon (E-Load / Bills / QR Cash-In)', summary.totalCommissions.toFixed(2)]);
    pushRow(['Kabuuang Gastos ng Negosyo', summary.totalExpenses.toFixed(2)]);
    pushRow(['Netong Kita Bago ang Buwis (Gross Sales - Expenses)', summary.netIncomeBeforeTax.toFixed(2)]);
    pushRow(['Kaugnay na BIR Form', summary.birForm]);
    if (taxRegime === 'VAT Registered (12%)') {
      pushRow(['VATable Sales (Net of 12% VAT)', summary.vatableSales.toFixed(2)]);
      pushRow(['12% Output VAT (Estimated)', summary.outputVat.toFixed(2)]);
    } else {
      pushRow(['Taxable Base', summary.taxableBase.toFixed(2)]);
      pushRow(['Tantiyang Buwis (Estimated Tax)', summary.estimatedTax.toFixed(2)]);
    }
    pushRow([]);

    pushRow(['BUOD NG GASTOS AYON SA KATEGORYA', 'Bilang', 'Halaga (PHP)']);
    if (summary.expenseByCategory.length === 0) {
      pushRow(['Walang naitalang gastos sa napiling petsa', 0, '0.00']);
    } else {
      for (const row of summary.expenseByCategory) {
        pushRow([row.category, row.count, row.total.toFixed(2)]);
      }
    }
    pushRow([]);

    pushRow([
      'BIR SALES & RECEIPTS JOURNAL',
      'Oras',
      'Reference / OR#',
      'Uri ng Transaksyon',
      'Pamagat / Deskripsyon',
      'Suki / Customer',
      'Paraan ng Bayad',
      'Kasama sa Gross Sales?',
      'Halaga (PHP)',
      'Komisyon (PHP)',
    ]);
    for (const tx of periodTransactions) {
      const dt = new Date(tx.createdAtMs);
      const isSale = tx.txType !== 'utang_bayad';
      pushRow([
        dt.toISOString().slice(0, 10),
        dt.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' }),
        tx.referenceNo,
        TX_TYPE_LABELS[tx.txType],
        tx.title,
        tx.customerName || 'Walk-in',
        tx.paymentMethod.toUpperCase(),
        isSale ? 'OO' : 'HINDI (Koleksyon ng Utang)',
        tx.totalAmount.toFixed(2),
        tx.commissionEarned.toFixed(2),
      ]);
    }
    pushRow([]);

    pushRow(['LISTAHAN NG MGA GASTOS (EXPENSE JOURNAL)', 'Kategorya', 'Bayad', 'Halaga (PHP)', 'Tala']);
    for (const exp of periodExpenses) {
      pushRow([
        new Date(exp.createdAtMs).toISOString().slice(0, 10),
        exp.category,
        exp.paymentMethod.toUpperCase(),
        exp.amount.toFixed(2),
        `${exp.title}${exp.note ? ` — ${exp.note}` : ''}`,
      ]);
    }

    const csvContent = `\uFEFF${lines.join('\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sarisnap-bir-sales-report-${periodSlug}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(`Na-download ang BIR Sales Report (${periodLabel})!`);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-4">
      {/* Taxpayer & Business Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
              <FileSpreadsheet className="w-4 h-4" />
              <span>BIR Tax-Ready Sales &amp; Expense Report</span>
            </div>
            <h3 className="text-lg font-bold text-slate-900">{profile.storeName}</h3>
            <p className="text-xs text-slate-600">
              <strong>{profile.businessType || 'Sari-Sari Store'}</strong> (
              {getBusinessCategoryLabel(profile.businessType)}) · May-ari: {profile.ownerName}
              {profile.barangay ? ` · ${profile.barangay}` : ''}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs">
              <span className="font-mono text-slate-700">
                <strong>TIN:</strong>{' '}
                {profile.tin ? (
                  profile.tin
                ) : (
                  <button
                    type="button"
                    onClick={requestOpenSubscriptionModal}
                    className="underline text-amber-700 hover:text-amber-900 print:hidden"
                  >
                    Ilagay ang TIN
                  </button>
                )}
              </span>
              <span className="text-slate-700">
                <strong>Tax Type:</strong> {taxRegime}
              </span>
              <span className="text-slate-700">
                <strong>Period:</strong> {periodLabel}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden shrink-0">
            <button
              type="button"
              onClick={requestOpenSubscriptionModal}
              className="min-h-[42px] px-3 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 inline-flex items-center gap-1.5"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>I-edit ang TIN / Negosyo</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="min-h-[42px] px-3.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 inline-flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>I-print ang Ulat</span>
            </button>
            <button
              type="button"
              onClick={handleExportBirCsv}
              className="min-h-[42px] px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 inline-flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>I-download ang BIR CSV</span>
            </button>
          </div>
        </div>

        {/* Period Filters */}
        <div className="pt-3 border-t border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3 print:hidden">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'monthly', label: 'Buwanan' },
                { id: 'quarter', label: 'BIR Quarter (Q1–Q4)' },
                { id: 'annual', label: 'Taunan' },
                { id: 'all', label: 'Lahat' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPeriodMode(opt.id)}
                className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold transition-colors ${
                  periodMode === opt.id
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {periodMode === 'monthly' && (
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                <Calendar className="w-4 h-4 text-slate-500" />
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="min-h-[38px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-mono"
                />
              </label>
            )}

            {periodMode === 'quarter' && (
              <>
                <select
                  aria-label="Piliin ang BIR Quarter"
                  value={selectedQuarter}
                  onChange={(e) => setSelectedQuarter(Number(e.target.value) as QuarterNumber)}
                  className="min-h-[38px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold"
                >
                  {([1, 2, 3, 4] as QuarterNumber[]).map((q) => (
                    <option key={q} value={q}>
                      {QUARTER_LABELS[q]}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Piliin ang Taon"
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="min-h-[38px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-mono font-semibold"
                >
                  {availableYears.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </>
            )}

            {periodMode === 'annual' && (
              <select
                aria-label="Piliin ang Taon"
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="min-h-[38px] rounded-xl border border-slate-300 bg-white px-3 text-xs font-mono font-semibold"
              >
                {availableYears.map((yr) => (
                  <option key={yr} value={yr}>
                    Taon {yr}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      </div>

      {/* Primary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Kabuuang Benta (Gross Sales)</p>
          <p className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
            {formatPeso(summary.grossSales)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
            {summary.salesCount} transaksyon ng benta
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Kabuuang Gastos (Expenses)</p>
          <p className="mt-1 font-mono text-xl font-bold text-rose-700 tabular-nums">
            {formatPeso(summary.totalExpenses)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
            {periodExpenses.length} naitalang gastos
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Netong Kita Bago ang Buwis</p>
          <p
            className={`mt-1 font-mono text-xl font-bold tabular-nums ${
              summary.netIncomeBeforeTax >= 0 ? 'text-emerald-700' : 'text-rose-700'
            }`}
          >
            {formatPeso(summary.netIncomeBeforeTax)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Gross Sales minus Gastos</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs text-slate-500">Tantiyang Buwis (BIR Guide)</p>
          <p className="mt-1 font-mono text-xl font-bold text-blue-700 tabular-nums">
            {formatPeso(summary.estimatedTax)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 truncate">{summary.birForm}</p>
        </div>
      </div>

      {/* BIR Tax Computation Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-emerald-700" />
            <h4 className="text-sm font-bold text-slate-900">
              Komputasyon para sa BIR ({summary.birForm})
            </h4>
          </div>
          <span className="text-xs font-mono font-semibold text-slate-600">{taxRegime}</span>
        </div>

        {taxRegime === 'VAT Registered (12%)' ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono tabular-nums">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <p className="text-xs text-slate-500 font-sans">Gross Sales (VAT-Inclusive)</p>
              <p className="mt-1 text-base font-bold text-slate-900">
                {formatPeso(summary.grossSales)}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <p className="text-xs text-slate-500 font-sans">VATable Sales (÷ 1.12)</p>
              <p className="mt-1 text-base font-bold text-slate-900">
                {formatPeso(summary.vatableSales)}
              </p>
            </div>
            <div className="rounded-xl bg-blue-50 border border-blue-200 p-3">
              <p className="text-xs text-blue-800 font-sans">12% Output VAT (Estimated)</p>
              <p className="mt-1 text-base font-bold text-blue-900">
                {formatPeso(summary.outputVat)}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono tabular-nums">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <p className="text-xs text-slate-500 font-sans">Gross Sales ({periodLabel})</p>
              <p className="mt-1 text-base font-bold text-slate-900">
                {formatPeso(summary.grossSales)}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <p className="text-xs text-slate-500 font-sans">Taxable Base</p>
              <p className="mt-1 text-base font-bold text-slate-900">
                {formatPeso(summary.taxableBase)}
              </p>
            </div>
            <div className="rounded-xl bg-blue-50 border border-blue-200 p-3">
              <p className="text-xs text-blue-800 font-sans">Tantiyang Buwis</p>
              <p className="mt-1 text-base font-bold text-blue-900">
                {formatPeso(summary.estimatedTax)}
              </p>
            </div>
          </div>
        )}

        <p className="text-xs text-slate-600 leading-relaxed">
          {summary.taxNote} Gabay lamang ito para sa bookkeeper o CPA; tiyaking tugma sa inyong
          opisyal na BIR Sales Invoice / Receipt books bago mag-file sa eBIRForms.
        </p>
      </div>

      {/* Payment Breakdown + Utang Collections Separation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <h4 className="text-sm font-bold text-slate-900">
            Hati ng Benta at Koleksyon ({periodLabel})
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 font-mono tabular-nums">
            <div className="rounded-xl bg-slate-50 p-3 border border-slate-100">
              <p className="text-xs text-slate-500 font-sans">Cash Sales</p>
              <p className="mt-1 text-sm font-bold text-slate-900">
                {formatPeso(summary.cashSales)}
              </p>
            </div>
            <div className="rounded-xl bg-blue-50/60 p-3 border border-blue-100">
              <p className="text-xs text-blue-700 font-sans">GCash Sales</p>
              <p className="mt-1 text-sm font-bold text-blue-800">
                {formatPeso(summary.gcashSales)}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50/60 p-3 border border-emerald-100">
              <p className="text-xs text-emerald-700 font-sans">Maya Sales</p>
              <p className="mt-1 text-sm font-bold text-emerald-800">
                {formatPeso(summary.mayaSales)}
              </p>
            </div>
            <div className="rounded-xl bg-amber-50/60 p-3 border border-amber-100">
              <p className="text-xs text-amber-800 font-sans">Benta sa Utang</p>
              <p className="mt-1 text-sm font-bold text-amber-900">
                {formatPeso(summary.utangSales)}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 border border-slate-200">
              <p className="text-xs text-slate-600 font-sans">Bayad sa Utang*</p>
              <p className="mt-1 text-sm font-bold text-slate-900">
                {formatPeso(summary.utangCollections)}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 border border-slate-200">
              <p className="text-xs text-slate-600 font-sans">Komisyon (Load/Bills)</p>
              <p className="mt-1 text-sm font-bold text-blue-700">
                {formatPeso(summary.totalCommissions)}
              </p>
            </div>
          </div>
          <p className="text-[11px] text-slate-500">
            *Hiwalay ang <strong>Bayad sa Utang</strong> ({summary.utangCollectionCount} bayad) sa
            Gross Sales para hindi ma-double count ang mga credit sale sa libro ng BIR. Kabuuang
            pumasok na pera (Cash + E-Wallet + Koleksyon):{' '}
            <strong className="font-mono text-slate-800">
              {formatPeso(summary.totalCashAndDigitalCollected)}
            </strong>
            .
          </p>
        </div>

        {/* Expense Breakdown by Category */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-slate-900">Gastos ayon sa Kategorya</h4>
            <span className="font-mono text-xs font-bold text-rose-700 tabular-nums">
              {formatPeso(summary.totalExpenses)}
            </span>
          </div>
          {summary.expenseByCategory.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">
              Walang naitalang gastos sa sakop na petsang ito.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {summary.expenseByCategory.map((row) => (
                <div key={row.category} className="py-2 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-slate-800">{row.category}</span>
                    <span className="text-slate-400 ml-1.5">({row.count})</span>
                  </div>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                    {formatPeso(row.total)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Itemized BIR Sales & Cash Receipts Journal */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ReceiptText className="w-4 h-4 text-emerald-700" />
            <h4 className="text-sm font-bold text-slate-900">
              Talaan ng Benta at Resibo (BIR Sales Journal)
            </h4>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            {periodTransactions.length} transaksyon sa {periodLabel}
          </span>
        </div>

        {periodTransactions.length === 0 ? (
          <p className="text-xs text-slate-500 py-8 text-center">
            Walang naitalang transaksyon sa napiling petsa.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-2.5 px-4 font-semibold">Petsa</th>
                  <th className="py-2.5 px-3 font-semibold">Reference / OR#</th>
                  <th className="py-2.5 px-3 font-semibold">Uri</th>
                  <th className="py-2.5 px-3 font-semibold">Detalye / Suki</th>
                  <th className="py-2.5 px-3 font-semibold">Bayad</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Halaga</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {periodTransactions.slice(0, 100).map((tx) => {
                  const dateLabel = new Date(tx.createdAtMs).toLocaleDateString('en-PH', {
                    year: 'numeric',
                    month: 'short',
                    day: '2-digit',
                  });
                  const isCollection = tx.txType === 'utang_bayad';
                  return (
                    <tr key={tx.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 font-mono text-slate-600 whitespace-nowrap">
                        {dateLabel}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap">
                        {tx.referenceNo}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            isCollection ? 'text-amber-800' : 'text-slate-800'
                          }`}
                        >
                          {TX_TYPE_LABELS[tx.txType]}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 max-w-[260px]">
                        <p className="font-medium text-slate-900 truncate">{tx.title}</p>
                        {tx.customerName && (
                          <p className="text-[11px] text-slate-500 truncate">{tx.customerName}</p>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono uppercase text-slate-600 whitespace-nowrap">
                        {tx.paymentMethod}
                      </td>
                      <td className="py-2.5 px-4 font-mono font-bold text-slate-900 text-right tabular-nums whitespace-nowrap">
                        {formatPeso(tx.totalAmount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {periodTransactions.length > 100 && (
              <p className="px-5 py-3 text-[11px] text-slate-500 border-t border-slate-100">
                Ipinapakita ang pinakabagong 100 sa {periodTransactions.length} transaksyon.
                I-download ang BIR CSV para sa kumpletong listahan.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
