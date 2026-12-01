"use client";

import {
  Users,
  Briefcase,
  DollarSign,
  TrendingUp,
  ArrowUpRight,
  ArrowDownLeft,
  FileSpreadsheet,
  Plus,
  Clock,
  Sparkles,
  CheckCircle,
  ExternalLink,
  Receipt,
} from "lucide-react";
import { Lead, Client, Invoice, Transaction } from "@/lib/db";

interface OverviewTabProps {
  leads: Lead[];
  clients: Client[];
  invoices: Invoice[];
  transactions: Transaction[];
  onNavigateTab: (tab: "leads" | "clients" | "invoices" | "cashflow" | "settings") => void;
  onOpenAddLead: () => void;
  onOpenAddClient: () => void;
  onOpenCreateInvoice: () => void;
  onOpenSheetsModal: () => void;
}

export default function OverviewTab({
  leads,
  clients,
  invoices,
  transactions,
  onNavigateTab,
  onOpenAddLead,
  onOpenAddClient,
  onOpenCreateInvoice,
  onOpenSheetsModal,
}: OverviewTabProps) {
  const newLeadsCount = leads.filter((l) => l.status === "new").length;
  const activeClientsCount = clients.filter((c) => c.status !== "completed").length;

  const totalInflow = transactions
    .filter((t) => t.type === "inflow")
    .reduce((acc, t) => acc + t.amount, 0);

  const totalOutflow = transactions
    .filter((t) => t.type === "outflow")
    .reduce((acc, t) => acc + t.amount, 0);

  const netCashMargin = totalInflow - totalOutflow;

  const pendingInvoices = invoices.filter((inv) => inv.type === "invoice" && inv.status !== "paid");
  const pendingAmount = pendingInvoices.reduce((acc, inv) => acc + inv.total, 0);

  return (
    <div className="space-y-6">
      {/* Welcome Banner with Quick Actions */}
      <div className="rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-[#241a13] via-[#1c1815] to-[#14110f] border border-[#facc15]/30 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-radial from-[#facc15]/10 to-transparent blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0c0a09]/80 border border-[#facc15]/30 text-xs font-mono text-[#fef08a]">
              <Sparkles className="w-3.5 h-3.5 text-[#facc15]" />
              <span>COMMAND COCKPIT</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>Live System</span>
            </div>

            <h2 className="text-2xl sm:text-4xl font-black text-[#faf7f2] tracking-tight">
              Welcome back,{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#facc15] to-[#eab308]">
                Ashwin &amp; Anirudh
              </span>
            </h2>

            <p className="text-xs sm:text-sm text-[#a8a29e] max-w-xl">
              Track inbound client inquiries, manage live project milestones, issue quotations/invoices, and monitor real-time cash flow.
            </p>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenAddLead}
              className="px-4 py-2.5 rounded-xl bg-[#facc15] text-[#0c0a09] font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 hover:bg-[#fef08a] transition-all shadow-md active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Add Lead</span>
            </button>

            <button
              type="button"
              onClick={onOpenCreateInvoice}
              className="px-3.5 py-2.5 rounded-xl bg-[#1c1815] border border-[#2e2620] hover:border-[#facc15]/40 text-xs font-mono text-[#faf7f2] flex items-center gap-1.5 transition-all"
            >
              <Receipt className="w-4 h-4 text-[#facc15]" />
              <span>New Invoice</span>
            </button>

            <button
              type="button"
              onClick={onOpenSheetsModal}
              className="px-3.5 py-2.5 rounded-xl bg-[#1c1815] border border-[#2e2620] hover:border-[#facc15]/40 text-xs font-mono text-[#fef08a] flex items-center gap-1.5 transition-all"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#facc15]" />
              <span>Sync Sheets</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {/* Inquiries */}
        <div
          onClick={() => onNavigateTab("leads")}
          className="p-5 rounded-2xl bg-[#14110f] border border-[#2e2620] hover:border-[#facc15]/50 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-xs text-[#a8a29e] font-mono">
            <span>New Leads</span>
            <span className="w-2 h-2 rounded-full bg-[#facc15] animate-ping" />
          </div>
          <div className="text-3xl font-black text-[#faf7f2] mt-2 group-hover:text-[#facc15] transition-colors">
            {newLeadsCount}
            <span className="text-xs font-normal text-[#a8a29e] font-mono ml-2">/ {leads.length} total</span>
          </div>
          <div className="text-[11px] text-[#fef08a] font-mono mt-2 flex items-center gap-1">
            <span>View pipeline &rarr;</span>
          </div>
        </div>

        {/* Ongoing Clients */}
        <div
          onClick={() => onNavigateTab("clients")}
          className="p-5 rounded-2xl bg-[#14110f] border border-[#2e2620] hover:border-[#facc15]/50 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-xs text-[#a8a29e] font-mono">
            <span>Active Clients</span>
            <Users className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-black text-[#faf7f2] mt-2 group-hover:text-[#facc15] transition-colors">
            {activeClientsCount}
          </div>
          <div className="text-[11px] text-emerald-400 font-mono mt-2 flex items-center gap-1">
            <span>Manage projects &rarr;</span>
          </div>
        </div>

        {/* Net Cash Flow */}
        <div
          onClick={() => onNavigateTab("cashflow")}
          className="p-5 rounded-2xl bg-[#14110f] border border-[#2e2620] hover:border-[#facc15]/50 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-xs text-[#a8a29e] font-mono">
            <span>Net Cash Margin</span>
            <TrendingUp className="w-4 h-4 text-[#facc15]" />
          </div>
          <div className="text-3xl font-black text-[#facc15] mt-2 font-mono">
            ₹{netCashMargin.toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-[#a8a29e] font-mono mt-2">
            In: +₹{totalInflow.toLocaleString("en-IN")} &bull; Out: -₹{totalOutflow.toLocaleString("en-IN")}
          </div>
        </div>

        {/* Pending Invoices */}
        <div
          onClick={() => onNavigateTab("invoices")}
          className="p-5 rounded-2xl bg-[#14110f] border border-[#2e2620] hover:border-[#facc15]/50 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-xs text-[#a8a29e] font-mono">
            <span>Unpaid Invoices</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-black text-amber-400 mt-2 font-mono">
            ₹{pendingAmount.toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-[#a8a29e] font-mono mt-2">
            {pendingInvoices.length} pending payment
          </div>
        </div>
      </div>

      {/* Two Column Grid: Recent Inquiries + Active Projects */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Inquiries List */}
        <div className="p-6 rounded-3xl bg-[#14110f] border border-[#2e2620] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#faf7f2] flex items-center gap-2">
              <span>Recent Inquiries</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-[#1c1815] text-[#facc15] font-mono font-bold">
                {leads.slice(0, 4).length}
              </span>
            </h3>
            <button
              onClick={() => onNavigateTab("leads")}
              className="text-xs text-[#facc15] hover:underline font-mono"
            >
              View all &rarr;
            </button>
          </div>

          <div className="space-y-2.5">
            {leads.slice(0, 4).map((lead) => (
              <div
                key={lead._id}
                className="p-3.5 rounded-2xl bg-[#1c1815] border border-[#2e2620] hover:border-[#facc15]/30 transition-all flex items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[#faf7f2]">{lead.name}</span>
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-[#241a13] text-[#fef08a] border border-[#facc15]/20">
                      {lead.status.replace("_", " ")}
                    </span>
                  </div>
                  <div className="text-xs text-[#a8a29e] mt-0.5">
                    {lead.services.slice(0, 2).join(", ")} &bull; Budget: {lead.budget}
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs font-mono font-bold text-[#facc15]">
                    ₹{(lead.estimatedValue || 0).toLocaleString("en-IN")}
                  </div>
                  <div className="text-[10px] text-[#78716c] font-mono">
                    {new Date(lead.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Ongoing Projects Watchlist */}
        <div className="p-6 rounded-3xl bg-[#14110f] border border-[#2e2620] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#faf7f2] flex items-center gap-2">
              <span>Ongoing Client Projects</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-[#1c1815] text-emerald-400 font-mono font-bold">
                {clients.length}
              </span>
            </h3>
            <button
              onClick={() => onNavigateTab("clients")}
              className="text-xs text-[#facc15] hover:underline font-mono"
            >
              View all &rarr;
            </button>
          </div>

          <div className="space-y-3">
            {clients.slice(0, 4).map((client) => (
              <div
                key={client._id}
                className="p-3.5 rounded-2xl bg-[#1c1815] border border-[#2e2620] space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-[#faf7f2]">{client.brand}</span>
                  <span className="text-[10px] font-mono text-[#fef08a] bg-[#241a13] px-2 py-0.5 rounded-full border border-[#facc15]/20">
                    Lead: {client.leadDeveloper}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-mono text-[#a8a29e]">
                    <span>{client.status.replace("_", " ")}</span>
                    <span className="text-[#facc15] font-bold">{client.progress}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[#14110f] overflow-hidden">
                    <div
                      className="h-full bg-[#facc15] rounded-full"
                      style={{ width: `${client.progress}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
