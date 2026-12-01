"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Briefcase,
  Receipt,
  TrendingUp,
  Settings,
  LogOut,
  Sparkles,
  RefreshCw,
  ArrowLeft,
  FileSpreadsheet,
} from "lucide-react";
import { Lead, Client, Invoice, Transaction, AgencySettings } from "@/lib/db";
import OverviewTab from "@/components/admin/OverviewTab";
import LeadsTab from "@/components/admin/LeadsTab";
import ClientsTab from "@/components/admin/ClientsTab";
import InvoicesTab from "@/components/admin/InvoicesTab";
import CashFlowTab from "@/components/admin/CashFlowTab";
import SettingsTab from "@/components/admin/SettingsTab";

type AdminTab = "overview" | "leads" | "clients" | "invoices" | "cashflow" | "settings";

export default function AdminDashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [authChecked, setAuthChecked] = useState(false);
  const [loadingData, setLoadingData] = useState(true);

  // Core Management State
  const [leads, setLeads] = useState<Lead[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [cashFlowSummary, setCashFlowSummary] = useState({
    totalInflow: 0,
    totalOutflow: 0,
    netProfit: 0,
    pendingReceivables: 0,
    transactionCount: 0,
  });
  const [agencySettings, setAgencySettings] = useState<AgencySettings>({
    googleSheetsWebhookUrl: "",
    autoSyncToSheets: true,
    agencyEmail: "hello@delulogic.com",
    agencyPhone: "+91 98765 43210",
    bankDetails: "HDFC Bank | A/C: 50200088991122 | IFSC: HDFC0001234",
    upiId: "delulogic@icici",
    updatedAt: new Date().toISOString(),
  });

  // Cross-tab pre-fill state
  const [clientToCreate, setClientToCreate] = useState<Partial<Client> | null>(null);
  const [clientForInvoice, setClientForInvoice] = useState<Client | null>(null);

  // Check authentication
  const checkAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/auth");
      const data = await res.json();
      if (!data.authenticated) {
        router.push("/admin/login");
      } else {
        setAuthChecked(true);
      }
    } catch {
      router.push("/admin/login");
    }
  }, [router]);

  // Fetch all management data
  const loadDashboardData = useCallback(async () => {
    try {
      setLoadingData(true);
      const [leadsRes, clientsRes, invoicesRes, txRes, settingsRes] = await Promise.all([
        fetch("/api/admin/leads").then((r) => r.json()),
        fetch("/api/admin/clients").then((r) => r.json()),
        fetch("/api/admin/invoices").then((r) => r.json()),
        fetch("/api/admin/transactions").then((r) => r.json()),
        fetch("/api/admin/settings").then((r) => r.json()),
      ]);

      if (leadsRes.leads) setLeads(leadsRes.leads);
      if (clientsRes.clients) setClients(clientsRes.clients);
      if (invoicesRes.invoices) setInvoices(invoicesRes.invoices);
      if (txRes.transactions) setTransactions(txRes.transactions);
      if (txRes.summary) setCashFlowSummary(txRes.summary);
      if (settingsRes.settings) setAgencySettings(settingsRes.settings);
    } catch (err) {
      console.error("Dashboard data load error:", err);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (authChecked) {
      loadDashboardData();
    }
  }, [authChecked, loadDashboardData]);

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/auth", { method: "DELETE" });
      router.push("/admin/login");
    } catch {
      router.push("/admin/login");
    }
  };

  const handleSaveWebhookUrl = async (url: string) => {
    await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ googleSheetsWebhookUrl: url }),
    });
    setAgencySettings((prev) => ({ ...prev, googleSheetsWebhookUrl: url }));
  };

  // Cross-tab workflows
  const handleConvertToClientFromLead = (lead: Lead) => {
    setClientToCreate({
      name: lead.name,
      brand: lead.website ? lead.website.replace(/^https?:\/\//, "").split("/")[0] : lead.name,
      email: lead.email,
      phone: lead.phone,
      services: lead.services,
      contractValue: lead.estimatedValue || 100000,
      leadDeveloper: "Both",
      status: "active",
      progress: 10,
      notes: `Converted from lead. Budget: ${lead.budget}. Details: ${lead.details || ""}`,
    });
    setActiveTab("clients");
  };

  const handleCreateInvoiceForClient = (client: Client) => {
    setClientForInvoice(client);
    setActiveTab("invoices");
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#0c0a09] flex items-center justify-center text-xs font-mono text-[#facc15]">
        Verifying Delulogic Admin credentials...
      </div>
    );
  }

  const navTabs: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "leads", label: "Leads & Sheets", icon: Users },
    { id: "clients", label: "Ongoing Clients", icon: Briefcase },
    { id: "invoices", label: "Invoices & Quotes", icon: Receipt },
    { id: "cashflow", label: "Cash Flow", icon: TrendingUp },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#0c0a09] text-[#faf7f2] flex flex-col justify-between selection:bg-[#facc15] selection:text-[#0c0a09] pb-20 md:pb-8">
      {/* Top Sticky Navbar */}
      <header className="sticky top-0 z-40 bg-[#14110f]/90 border-b border-[#2e2620] backdrop-blur-md px-4 sm:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <a href="/" className="flex items-center gap-2 group">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#facc15] to-[#783818] p-0.5 flex items-center justify-center">
                <div className="w-full h-full bg-[#0c0a09] rounded-[6px] flex items-center justify-center font-mono font-black text-[#facc15] text-sm">
                  D
                </div>
              </div>
              <div className="flex flex-col">
                <span className="font-black text-lg tracking-tight text-[#faf7f2]">
                  delu<span className="text-[#facc15]">logic</span>
                </span>
                <span className="text-[9px] uppercase font-mono tracking-widest text-[#a8a29e] -mt-1 hidden sm:block">
                  Agency Management
                </span>
              </div>
            </a>

            <div className="hidden sm:flex items-center gap-2 pl-3 border-l border-[#2e2620] text-xs font-mono text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Admin Active</span>
            </div>
          </div>

          {/* Right Action Bar */}
          <div className="flex items-center gap-2">
            <button
              onClick={loadDashboardData}
              disabled={loadingData}
              className="p-2 rounded-xl bg-[#1c1815] border border-[#2e2620] text-[#a8a29e] hover:text-[#facc15] transition-colors"
              title="Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 ${loadingData ? "animate-spin" : ""}`} />
            </button>

            <a
              href="/"
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs font-mono text-[#a8a29e] hover:text-[#faf7f2] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>View Website</span>
            </a>

            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-950/40 border border-red-500/30 text-xs font-mono text-red-300 hover:bg-red-900/50 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area with Desktop Tab Bar */}
      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-6 w-full flex-1">
        {/* Desktop Navigation Tabs */}
        <div className="hidden md:flex items-center gap-1.5 pb-6 border-b border-[#2e2620] mb-6">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2.5 rounded-xl text-xs font-mono font-bold flex items-center gap-2 transition-all ${
                  isActive
                    ? "bg-[#facc15] text-[#0c0a09] shadow-[0_0_20px_rgba(250,204,21,0.3)]"
                    : "bg-[#14110f] border border-[#2e2620] text-[#a8a29e] hover:text-[#faf7f2] hover:border-[#facc15]/30"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content Panels */}
        {activeTab === "overview" && (
          <OverviewTab
            leads={leads}
            clients={clients}
            invoices={invoices}
            transactions={transactions}
            onNavigateTab={setActiveTab}
            onOpenAddLead={() => setActiveTab("leads")}
            onOpenAddClient={() => setActiveTab("clients")}
            onOpenCreateInvoice={() => setActiveTab("invoices")}
            onOpenSheetsModal={() => setActiveTab("leads")}
          />
        )}

        {activeTab === "leads" && (
          <LeadsTab
            leads={leads}
            onRefresh={loadDashboardData}
            onConvertToClient={handleConvertToClientFromLead}
            currentWebhookUrl={agencySettings.googleSheetsWebhookUrl}
            onSaveWebhookUrl={handleSaveWebhookUrl}
          />
        )}

        {activeTab === "clients" && (
          <ClientsTab
            clients={clients}
            onRefresh={loadDashboardData}
            onCreateInvoiceForClient={handleCreateInvoiceForClient}
            initialNewClientData={clientToCreate}
            onClearInitialClientData={() => setClientToCreate(null)}
          />
        )}

        {activeTab === "invoices" && (
          <InvoicesTab
            invoices={invoices}
            clients={clients}
            onRefresh={loadDashboardData}
            prefilledClient={clientForInvoice}
            onClearPrefilledClient={() => setClientForInvoice(null)}
          />
        )}

        {activeTab === "cashflow" && (
          <CashFlowTab
            transactions={transactions}
            summary={cashFlowSummary}
            onRefresh={loadDashboardData}
          />
        )}

        {activeTab === "settings" && (
          <SettingsTab
            settings={agencySettings}
            onRefresh={loadDashboardData}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar (Optimized for Phones / Thumb Reach) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#14110f]/95 border-t border-[#facc15]/30 backdrop-blur-xl px-2 py-2 flex items-center justify-around shadow-2xl">
        {navTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all ${
                isActive ? "text-[#facc15]" : "text-[#78716c]"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] font-mono leading-none">{tab.label.split(" ")[0]}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
