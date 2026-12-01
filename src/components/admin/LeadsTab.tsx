"use client";

import { useState } from "react";
import {
  Search,
  Plus,
  FileSpreadsheet,
  Mail,
  Phone,
  Globe,
  TrendingUp,
  DollarSign,
  UserCheck,
  Trash2,
  ExternalLink,
  MessageSquare,
  Sparkles,
  CheckCircle,
  Clock,
} from "lucide-react";
import { Lead } from "@/lib/db";
import GoogleSheetsModal from "./GoogleSheetsModal";

interface LeadsTabProps {
  leads: Lead[];
  onRefresh: () => Promise<void>;
  onConvertToClient: (lead: Lead) => void;
  currentWebhookUrl: string;
  onSaveWebhookUrl: (url: string) => Promise<void>;
}

export default function LeadsTab({
  leads,
  onRefresh,
  onConvertToClient,
  currentWebhookUrl,
  onSaveWebhookUrl,
}: LeadsTabProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSheetsModalOpen, setIsSheetsModalOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  // New lead form state
  const [newLead, setNewLead] = useState({
    name: "",
    email: "",
    phone: "",
    website: "",
    services: ["Web Development"],
    budget: "₹50k - ₹1.5 Lakh",
    details: "",
    status: "new" as Lead["status"],
    estimatedValue: 75000,
    source: "manual",
    notes: "",
  });
  const [creatingLead, setCreatingLead] = useState(false);

  const availableServices = [
    "Web Development",
    "Meta Ads (IG & FB)",
    "Google Ads (Search & PMax)",
    "Social Media Strategy",
    "Full Growth Suite (Web + Ads)",
  ];

  const filteredLeads = leads.filter((l) => {
    const matchesSearch =
      l.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (l.website && l.website.toLowerCase().includes(searchTerm.toLowerCase())) ||
      l.services.some((s) => s.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStatus = statusFilter === "all" || l.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleStatusChange = async (id: string, newStatus: Lead["status"]) => {
    try {
      await fetch("/api/admin/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: newStatus }),
      });
      await onRefresh();
    } catch (err) {
      console.error("Status update error:", err);
    }
  };

  const handleDeleteLead = async (id: string) => {
    if (!confirm("Are you sure you want to delete this lead?")) return;
    try {
      await fetch(`/api/admin/leads?id=${id}`, { method: "DELETE" });
      await onRefresh();
    } catch (err) {
      console.error("Delete lead error:", err);
    }
  };

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingLead(true);
    try {
      const res = await fetch("/api/admin/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newLead),
      });
      if (res.ok) {
        setIsAddModalOpen(false);
        setNewLead({
          name: "",
          email: "",
          phone: "",
          website: "",
          services: ["Web Development"],
          budget: "₹50k - ₹1.5 Lakh",
          details: "",
          status: "new",
          estimatedValue: 75000,
          source: "manual",
          notes: "",
        });
        await onRefresh();
      }
    } catch (err) {
      console.error("Create lead error:", err);
    } finally {
      setCreatingLead(false);
    }
  };

  const handleSyncToSheets = async () => {
    setSyncing(true);
    setSyncMessage(null);
    try {
      const res = await fetch("/api/admin/leads/sync-sheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ webhookUrl: currentWebhookUrl }),
      });
      const data = await res.json();
      setSyncMessage(data.message || "Synced to Google Sheets!");
      setTimeout(() => setSyncMessage(null), 4000);
      await onRefresh();
    } catch {
      setSyncMessage("Sync error occurred.");
    } finally {
      setSyncing(false);
    }
  };

  const toggleService = (svc: string) => {
    if (newLead.services.includes(svc)) {
      if (newLead.services.length > 1) {
        setNewLead({ ...newLead, services: newLead.services.filter((s) => s !== svc) });
      }
    } else {
      setNewLead({ ...newLead, services: [...newLead.services, svc] });
    }
  };

  const totalPipeline = leads
    .filter((l) => l.status !== "lost")
    .reduce((acc, l) => acc + (l.estimatedValue || 0), 0);

  const getStatusBadgeClass = (status: Lead["status"]) => {
    switch (status) {
      case "new":
        return "bg-amber-500/15 text-[#facc15] border-amber-500/30";
      case "contacted":
        return "bg-blue-500/15 text-blue-400 border-blue-500/30";
      case "in_discussion":
        return "bg-purple-500/15 text-purple-400 border-purple-500/30";
      case "proposal_sent":
        return "bg-yellow-500/15 text-yellow-300 border-yellow-500/30";
      case "won":
        return "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
      case "lost":
        return "bg-zinc-800 text-zinc-400 border-zinc-700";
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Quick Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-[#14110f] border border-[#2e2620]">
          <div className="text-xs text-[#a8a29e] font-mono">Total Inquiries</div>
          <div className="text-2xl font-black text-[#faf7f2] mt-0.5">{leads.length}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[#14110f] border border-[#2e2620]">
          <div className="text-xs text-[#a8a29e] font-mono">Uncontacted Leads</div>
          <div className="text-2xl font-black text-[#facc15] mt-0.5">
            {leads.filter((l) => l.status === "new").length}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[#14110f] border border-[#2e2620]">
          <div className="text-xs text-[#a8a29e] font-mono">Won Deals</div>
          <div className="text-2xl font-black text-emerald-400 mt-0.5">
            {leads.filter((l) => l.status === "won").length}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[#14110f] border border-[#2e2620]">
          <div className="text-xs text-[#a8a29e] font-mono">Est. Pipeline</div>
          <div className="text-2xl font-black text-[#faf7f2] mt-0.5">
            ₹{totalPipeline.toLocaleString("en-IN")}
          </div>
        </div>
      </div>

      {/* Action Header & Search */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#a8a29e]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search leads by name, email, brand, service..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#14110f] border border-[#2e2620] text-xs text-[#faf7f2] placeholder-[#78716c] focus:outline-none focus:border-[#facc15] transition-colors"
          />
        </div>

        {/* Buttons */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsSheetsModalOpen(true)}
            className="px-3.5 py-2.5 rounded-xl bg-[#1c1815] border border-[#2e2620] hover:border-[#facc15]/40 text-xs font-mono text-[#fef08a] flex items-center gap-1.5 transition-all"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#facc15]" />
            <span>Google Sheets</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-[#facc15] text-[#0c0a09] font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 hover:bg-[#fef08a] transition-all shadow-md active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Add Lead</span>
          </button>
        </div>
      </div>

      {/* Sync feedback notice */}
      {syncMessage && (
        <div className="p-3 rounded-xl bg-[#241a13] border border-[#facc15]/40 text-[#fef08a] text-xs font-mono text-center">
          {syncMessage}
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-mono">
        {[
          { label: "All Leads", value: "all", count: leads.length },
          { label: "New", value: "new", count: leads.filter((l) => l.status === "new").length },
          { label: "Contacted", value: "contacted", count: leads.filter((l) => l.status === "contacted").length },
          { label: "In Discussion", value: "in_discussion", count: leads.filter((l) => l.status === "in_discussion").length },
          { label: "Proposal Sent", value: "proposal_sent", count: leads.filter((l) => l.status === "proposal_sent").length },
          { label: "Won", value: "won", count: leads.filter((l) => l.status === "won").length },
          { label: "Lost", value: "lost", count: leads.filter((l) => l.status === "lost").length },
        ].map((tab) => (
          <button
            key={tab.value}
            onClick={() => setStatusFilter(tab.value)}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all flex items-center gap-1.5 ${
              statusFilter === tab.value
                ? "bg-[#facc15] text-[#0c0a09] font-bold shadow"
                : "bg-[#14110f] border border-[#2e2620] text-[#a8a29e] hover:text-[#faf7f2]"
            }`}
          >
            <span>{tab.label}</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${statusFilter === tab.value ? "bg-[#0c0a09]/20" : "bg-[#1c1815]"}`}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Leads List / Cards */}
      <div className="space-y-3">
        {filteredLeads.length === 0 ? (
          <div className="p-12 text-center rounded-3xl bg-[#14110f] border border-[#2e2620] space-y-2">
            <p className="text-sm text-[#a8a29e]">No leads found matching your criteria.</p>
            <button
              onClick={() => {
                setSearchTerm("");
                setStatusFilter("all");
              }}
              className="text-xs text-[#facc15] hover:underline font-mono"
            >
              Reset filters
            </button>
          </div>
        ) : (
          filteredLeads.map((lead) => (
            <div
              key={lead._id}
              className="p-5 rounded-2xl bg-[#14110f] border border-[#2e2620] hover:border-[#facc15]/30 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              {/* Left Column: Client Info */}
              <div className="space-y-2 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-base font-bold text-[#faf7f2]">{lead.name}</h4>
                  <span
                    className={`text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded-full border ${getStatusBadgeClass(
                      lead.status
                    )}`}
                  >
                    {lead.status.replace("_", " ")}
                  </span>
                  {lead.syncedToSheets && (
                    <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                      Sheets Synced
                    </span>
                  )}
                  <span className="text-[11px] font-mono text-[#a8a29e]">
                    &bull; {new Date(lead.createdAt).toLocaleDateString()}
                  </span>
                </div>

                {/* Contact details */}
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#a8a29e]">
                  <a
                    href={`mailto:${lead.email}`}
                    className="flex items-center gap-1 hover:text-[#facc15] transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>{lead.email}</span>
                  </a>
                  {lead.phone && (
                    <a
                      href={`tel:${lead.phone}`}
                      className="flex items-center gap-1 hover:text-[#facc15] transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{lead.phone}</span>
                    </a>
                  )}
                  {lead.website && (
                    <a
                      href={lead.website.startsWith("http") ? lead.website : `https://${lead.website}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 hover:text-[#facc15] transition-colors"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span className="truncate max-w-[150px]">{lead.website.replace(/^https?:\/\//, "")}</span>
                    </a>
                  )}
                </div>

                {/* Services & details */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {lead.services.map((svc) => (
                    <span
                      key={svc}
                      className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[#1c1815] text-[#fef08a] border border-[#2e2620]"
                    >
                      {svc}
                    </span>
                  ))}
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[#241a13] text-[#facc15] font-bold border border-[#facc15]/20">
                    Budget: {lead.budget}
                  </span>
                </div>

                {lead.details && (
                  <p className="text-xs text-[#a8a29e] italic line-clamp-2 pt-0.5">
                    &ldquo;{lead.details}&rdquo;
                  </p>
                )}
              </div>

              {/* Right Column: Actions & Status selector */}
              <div className="flex flex-row md:flex-col items-center md:items-end justify-between md:justify-center gap-2 pt-3 md:pt-0 border-t md:border-t-0 border-[#2e2620]">
                {/* Pipeline selector */}
                <select
                  value={lead.status}
                  onChange={(e) => handleStatusChange(lead._id, e.target.value as Lead["status"])}
                  className="px-3 py-1.5 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs font-mono text-[#faf7f2] focus:outline-none focus:border-[#facc15]"
                >
                  <option value="new">Status: New</option>
                  <option value="contacted">Status: Contacted</option>
                  <option value="in_discussion">Status: In Discussion</option>
                  <option value="proposal_sent">Status: Proposal Sent</option>
                  <option value="won">Status: Won (Converted)</option>
                  <option value="lost">Status: Lost</option>
                </select>

                <div className="flex items-center gap-2">
                  {lead.status !== "won" && (
                    <button
                      type="button"
                      onClick={() => onConvertToClient(lead)}
                      className="px-3 py-1.5 rounded-xl bg-[#241a13] hover:bg-[#facc15] hover:text-[#0c0a09] border border-[#facc15]/30 text-xs font-mono text-[#fef08a] font-bold flex items-center gap-1 transition-all"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Convert to Client</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDeleteLead(lead._id)}
                    className="p-1.5 rounded-xl text-[#a8a29e] hover:text-red-400 hover:bg-[#1c1815] transition-colors"
                    title="Delete lead"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add Lead Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-lg rounded-3xl bg-[#14110f] border border-[#facc15]/30 p-6 sm:p-8 shadow-2xl my-8">
            <div className="flex items-center justify-between pb-4 border-b border-[#2e2620]">
              <h3 className="text-xl font-bold text-[#faf7f2]">Add New Lead</h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-2 text-[#a8a29e] hover:text-[#faf7f2]"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateLead} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={newLead.name}
                  onChange={(e) => setNewLead({ ...newLead, name: e.target.value })}
                  placeholder="e.g. Alex Rivera"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2] focus:outline-none focus:border-[#facc15]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={newLead.email}
                    onChange={(e) => setNewLead({ ...newLead, email: e.target.value })}
                    placeholder="alex@brand.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2] focus:outline-none focus:border-[#facc15]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    Phone / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={newLead.phone}
                    onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2] focus:outline-none focus:border-[#facc15]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                  Website / Brand Link
                </label>
                <input
                  type="text"
                  value={newLead.website}
                  onChange={(e) => setNewLead({ ...newLead, website: e.target.value })}
                  placeholder="https://brand.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2] focus:outline-none focus:border-[#facc15]"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                  Services Interested In
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {availableServices.map((svc) => (
                    <button
                      key={svc}
                      type="button"
                      onClick={() => toggleService(svc)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition-all ${
                        newLead.services.includes(svc)
                          ? "bg-[#facc15] text-[#0c0a09] font-bold"
                          : "bg-[#1c1815] text-[#a8a29e] border border-[#2e2620]"
                      }`}
                    >
                      {svc}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    Budget Tier
                  </label>
                  <select
                    value={newLead.budget}
                    onChange={(e) => setNewLead({ ...newLead, budget: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2] focus:outline-none focus:border-[#facc15]"
                  >
                    <option value="Under ₹50,000">Under ₹50,000</option>
                    <option value="₹50k - ₹1.5 Lakh">₹50k - ₹1.5 Lakh</option>
                    <option value="₹1.5L - ₹5 Lakh">₹1.5L - ₹5 Lakh</option>
                    <option value="₹5 Lakh+">₹5 Lakh+</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    Est. Value (₹)
                  </label>
                  <input
                    type="number"
                    value={newLead.estimatedValue}
                    onChange={(e) => setNewLead({ ...newLead, estimatedValue: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2] focus:outline-none focus:border-[#facc15]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                  Notes &amp; Requirements
                </label>
                <textarea
                  rows={2}
                  value={newLead.notes}
                  onChange={(e) => setNewLead({ ...newLead, notes: e.target.value })}
                  placeholder="Next.js app, wants to scale Meta ads by Q1..."
                  className="w-full px-3.5 py-2 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2] focus:outline-none focus:border-[#facc15] resize-none"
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
                  disabled={creatingLead}
                  className="px-6 py-2 rounded-full bg-[#facc15] text-[#0c0a09] font-bold text-xs uppercase"
                >
                  {creatingLead ? "Adding..." : "Save Lead"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Google Sheets Modal */}
      <GoogleSheetsModal
        isOpen={isSheetsModalOpen}
        onClose={() => setIsSheetsModalOpen(false)}
        leads={leads}
        currentWebhookUrl={currentWebhookUrl}
        onSaveWebhookUrl={onSaveWebhookUrl}
        onSyncNow={handleSyncToSheets}
        syncing={syncing}
        onRefresh={onRefresh}
      />
    </div>
  );
}
