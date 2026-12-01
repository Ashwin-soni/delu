"use client";

import { useState } from "react";
import {
  TrendingUp,
  TrendingDown,
  Plus,
  DollarSign,
  ArrowUpRight,
  ArrowDownLeft,
  Calendar,
  Trash2,
  Filter,
  CreditCard,
  Building,
  Sparkles,
  Clock,
} from "lucide-react";
import { Transaction } from "@/lib/db";

interface CashFlowTabProps {
  transactions: Transaction[];
  summary: {
    totalInflow: number;
    totalOutflow: number;
    netProfit: number;
    pendingReceivables: number;
    transactionCount: number;
  };
  onRefresh: () => Promise<void>;
}

export default function CashFlowTab({ transactions, summary, onRefresh }: CashFlowTabProps) {
  const [filterType, setFilterType] = useState<"all" | "inflow" | "outflow">("all");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Form State
  const [formType, setFormType] = useState<"inflow" | "outflow">("inflow");
  const [amount, setAmount] = useState<number>(25000);
  const [currency, setCurrency] = useState<"USD" | "INR">("INR");
  const [category, setCategory] = useState("Client Project Payment");
  const [title, setTitle] = useState("");
  const [clientOrVendor, setClientOrVendor] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [paymentMethod, setPaymentMethod] = useState<Transaction["paymentMethod"]>("Bank Wire");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const inflowCategories = [
    "Client Project Payment",
    "Monthly Retainer",
    "Ad Management Fee",
    "Advance Deposit",
    "Consulting & Strategy",
    "Other Inflow",
  ];

  const outflowCategories = [
    "Ad Spend Budget",
    "Hosting & Cloud (Vercel/AWS)",
    "Software Licenses (Cursor/Figma/Adobe)",
    "Freelancer / Contractor",
    "Domains & SSL",
    "Hardware & Equipment",
    "Marketing & Growth Tools",
    "Operational Expense",
  ];

  const handleCreateTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: formType,
          amount: Number(amount),
          currency,
          category,
          title,
          clientOrVendor,
          date,
          paymentMethod,
          notes,
        }),
      });

      if (res.ok) {
        setIsAddModalOpen(false);
        setTitle("");
        setClientOrVendor("");
        setNotes("");
        await onRefresh();
      }
    } catch (err) {
      console.error("Create transaction error:", err);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    if (!confirm("Are you sure you want to delete this cash flow entry?")) return;
    try {
      await fetch(`/api/admin/transactions?id=${id}`, { method: "DELETE" });
      await onRefresh();
    } catch (err) {
      console.error("Delete transaction error:", err);
    }
  };

  const filteredTransactions = transactions.filter((t) => {
    if (filterType === "all") return true;
    return t.type === filterType;
  });

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Total Inflow */}
        <div className="p-4 rounded-2xl bg-[#14110f] border border-[#2e2620]">
          <div className="flex items-center gap-1.5 text-xs text-[#a8a29e] font-mono">
            <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
            <span>Total Inflow (Revenue)</span>
          </div>
          <div className="text-2xl font-black text-emerald-400 mt-1">
            +₹{summary.totalInflow.toLocaleString("en-IN")}
          </div>
        </div>

        {/* Total Outflow */}
        <div className="p-4 rounded-2xl bg-[#14110f] border border-[#2e2620]">
          <div className="flex items-center gap-1.5 text-xs text-[#a8a29e] font-mono">
            <ArrowDownLeft className="w-3.5 h-3.5 text-red-400" />
            <span>Total Outflow (Expenses)</span>
          </div>
          <div className="text-2xl font-black text-red-400 mt-1">
            -₹{summary.totalOutflow.toLocaleString("en-IN")}
          </div>
        </div>

        {/* Net Profit */}
        <div className="p-4 rounded-2xl bg-[#14110f] border border-[#2e2620]">
          <div className="flex items-center gap-1.5 text-xs text-[#a8a29e] font-mono">
            <TrendingUp className="w-3.5 h-3.5 text-[#facc15]" />
            <span>Net Cash Margin</span>
          </div>
          <div className={`text-2xl font-black mt-1 ${summary.netProfit >= 0 ? "text-[#facc15]" : "text-red-400"}`}>
            ₹{summary.netProfit.toLocaleString("en-IN")}
          </div>
        </div>

        {/* Pending Receivables */}
        <div className="p-4 rounded-2xl bg-[#14110f] border border-[#2e2620]">
          <div className="flex items-center gap-1.5 text-xs text-[#a8a29e] font-mono">
            <Clock className="w-3.5 h-3.5 text-amber-300" />
            <span>Pending Receivables</span>
          </div>
          <div className="text-2xl font-black text-[#faf7f2] mt-1">
            ₹{summary.pendingReceivables.toLocaleString("en-IN")}
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-mono">
          <button
            onClick={() => setFilterType("all")}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              filterType === "all"
                ? "bg-[#facc15] text-[#0c0a09] font-bold shadow"
                : "bg-[#14110f] border border-[#2e2620] text-[#a8a29e] hover:text-[#faf7f2]"
            }`}
          >
            All Activity ({transactions.length})
          </button>
          <button
            onClick={() => setFilterType("inflow")}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              filterType === "inflow"
                ? "bg-emerald-500 text-black font-bold shadow"
                : "bg-[#14110f] border border-[#2e2620] text-emerald-400 hover:text-emerald-300"
            }`}
          >
            Incoming Revenue (+{transactions.filter((t) => t.type === "inflow").length})
          </button>
          <button
            onClick={() => setFilterType("outflow")}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              filterType === "outflow"
                ? "bg-red-500 text-white font-bold shadow"
                : "bg-[#14110f] border border-[#2e2620] text-red-400 hover:text-red-300"
            }`}
          >
            Outgoing Expenses (-{transactions.filter((t) => t.type === "outflow").length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-[#facc15] text-[#0c0a09] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-[#fef08a] transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Record Money Flow</span>
        </button>
      </div>

      {/* Transactions List */}
      <div className="space-y-3">
        {filteredTransactions.length === 0 ? (
          <div className="p-12 text-center rounded-3xl bg-[#14110f] border border-[#2e2620]">
            <p className="text-sm text-[#a8a29e]">No transactions recorded yet.</p>
          </div>
        ) : (
          filteredTransactions.map((tx) => (
            <div
              key={tx._id}
              className="p-5 rounded-2xl bg-[#14110f] border border-[#2e2620] hover:border-[#facc15]/30 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                    tx.type === "inflow"
                      ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                      : "bg-red-500/10 border-red-500/30 text-red-400"
                  }`}
                >
                  {tx.type === "inflow" ? (
                    <ArrowUpRight className="w-5 h-5" />
                  ) : (
                    <ArrowDownLeft className="w-5 h-5" />
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-bold text-[#faf7f2]">{tx.title}</h4>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#1c1815] text-[#a8a29e] border border-[#2e2620]">
                      {tx.category}
                    </span>
                    <span className="text-[10px] font-mono text-[#fef08a]">
                      via {tx.paymentMethod}
                    </span>
                  </div>

                  <p className="text-xs text-[#a8a29e]">
                    Entity: <span className="text-[#faf7f2] font-semibold">{tx.clientOrVendor}</span> &bull; {tx.date}
                    {tx.referenceInvoiceId && (
                      <span className="ml-2 text-[#facc15] font-mono">Ref: {tx.referenceInvoiceId}</span>
                    )}
                  </p>

                  {tx.notes && <p className="text-xs text-[#78716c] italic">{tx.notes}</p>}
                </div>
              </div>

              {/* Amount and delete */}
              <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#2e2620]">
                <div
                  className={`text-lg font-black font-mono ${
                    tx.type === "inflow" ? "text-emerald-400" : "text-red-400"
                  }`}
                >
                  {tx.type === "inflow" ? "+" : "-"}
                  {tx.currency === "INR" ? "₹" : "$"}
                  {tx.amount.toLocaleString()}
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteTransaction(tx._id)}
                  className="p-1.5 text-[#78716c] hover:text-red-400 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add Transaction Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-lg rounded-3xl bg-[#14110f] border border-[#facc15]/30 p-6 sm:p-8 shadow-2xl my-8">
            <div className="flex items-center justify-between pb-4 border-b border-[#2e2620]">
              <h3 className="text-xl font-bold text-[#faf7f2]">Record Money Flow</h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-2 text-[#a8a29e] hover:text-[#faf7f2]"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateTransaction} className="mt-5 space-y-4">
              {/* Type Switcher */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFormType("inflow");
                    setCategory(inflowCategories[0]);
                  }}
                  className={`py-2 rounded-xl text-xs font-mono font-bold flex items-center justify-center gap-1.5 transition-all ${
                    formType === "inflow"
                      ? "bg-emerald-500 text-black shadow"
                      : "bg-[#1c1815] text-[#a8a29e] border border-[#2e2620]"
                  }`}
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  <span>Incoming (Revenue)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFormType("outflow");
                    setCategory(outflowCategories[0]);
                  }}
                  className={`py-2 rounded-xl text-xs font-mono font-bold flex items-center justify-center gap-1.5 transition-all ${
                    formType === "outflow"
                      ? "bg-red-500 text-white shadow"
                      : "bg-[#1c1815] text-[#a8a29e] border border-[#2e2620]"
                  }`}
                >
                  <ArrowDownLeft className="w-3.5 h-3.5" />
                  <span>Outgoing (Expense)</span>
                </button>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                  Title / Description *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    formType === "inflow"
                      ? "e.g. Zenith Gear - Milestone 2 Disbursement"
                      : "e.g. Cursor Pro + Figma Annual Subscription"
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2] focus:outline-none focus:border-[#facc15]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    Amount *
                  </label>
                  <input
                    type="number"
                    required
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2] focus:outline-none focus:border-[#facc15]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    Currency
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as "USD" | "INR")}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2]"
                  >
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2]"
                  >
                    {(formType === "inflow" ? inflowCategories : outflowCategories).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    {formType === "inflow" ? "Client Name" : "Vendor / Payee"}
                  </label>
                  <input
                    type="text"
                    value={clientOrVendor}
                    onChange={(e) => setClientOrVendor(e.target.value)}
                    placeholder={formType === "inflow" ? "Zenith Gear Co." : "Vercel / AWS"}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2] focus:outline-none focus:border-[#facc15]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    Payment Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as Transaction["paymentMethod"])}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2]"
                  >
                    <option value="Bank Wire">Bank Wire</option>
                    <option value="UPI">UPI</option>
                    <option value="Stripe">Stripe</option>
                    <option value="PayPal">PayPal</option>
                    <option value="Card">Credit/Debit Card</option>
                    <option value="Cash">Cash</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                  Notes
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Additional transaction context..."
                  className="w-full px-3.5 py-2 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2]"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-full bg-[#1c1815] text-xs font-mono text-[#a8a29e]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2 rounded-full bg-[#facc15] text-[#0c0a09] font-bold text-xs uppercase"
                >
                  {saving ? "Recording..." : "Record Entry"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
