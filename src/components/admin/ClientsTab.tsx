"use client";

import { useState, useEffect } from "react";
import {
  Plus,
  ExternalLink,
  Receipt,
  Trash2,
  Edit2,
  Link as LinkIcon,
  AlertCircle,
} from "lucide-react";
import { Client } from "@/lib/db";

interface ClientsTabProps {
  clients: Client[];
  onRefresh: () => Promise<void>;
  onCreateInvoiceForClient: (client: Client) => void;
  initialNewClientData?: (Partial<Client> & { leadId?: string }) | null;
  onClearInitialClientData?: () => void;
}

const AVAILABLE_SERVICES = [
  "Web Development",
  "Meta Ads (IG & FB)",
  "Google Ads (Search & PMax)",
  "Social Media Strategy",
  "Full Growth Suite (Web + Ads)",
];

function createEmptyClientForm(): Partial<Client> & { leadId?: string } {
  return {
    name: "",
    brand: "",
    email: "",
    phone: "",
    services: ["Web Development"],
    contractValue: 100000,
    retainerMonthly: 0,
    leadDeveloper: "Both",
    startDate: new Date().toISOString().split("T")[0],
    deadline: "",
    status: "active",
    progress: 10,
    notes: "",
    links: { liveSite: "", figma: "", drive: "" },
  };
}

export default function ClientsTab({
  clients,
  onRefresh,
  onCreateInvoiceForClient,
  initialNewClientData,
  onClearInitialClientData,
}: ClientsTabProps) {
  const [isFormModalOpen, setIsFormModalOpen] = useState(!!initialNewClientData);
  const [editingClientId, setEditingClientId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [developerFilter, setDeveloperFilter] = useState<string>("all");
  const [actionError, setActionError] = useState<string | null>(null);

  const [formData, setFormData] = useState<Partial<Client> & { leadId?: string }>(
    createEmptyClientForm()
  );
  const [saving, setSaving] = useState(false);

  // Sync incoming lead-to-client conversion data cleanly
  useEffect(() => {
    if (initialNewClientData) {
      setEditingClientId(null);
      setFormData({
        ...createEmptyClientForm(),
        ...initialNewClientData,
        links: initialNewClientData.links || { liveSite: "", figma: "", drive: "" },
      });
      setActionError(null);
      setIsFormModalOpen(true);
    }
  }, [initialNewClientData]);

  const openAddModal = () => {
    setEditingClientId(null);
    setFormData(createEmptyClientForm());
    setActionError(null);
    setIsFormModalOpen(true);
  };

  const openEditModal = (client: Client) => {
    setEditingClientId(client._id);
    setFormData({
      name: client.name || "",
      brand: client.brand || "",
      email: client.email || "",
      phone: client.phone || "",
      services: client.services && client.services.length > 0 ? client.services : ["Web Development"],
      contractValue: client.contractValue || 0,
      retainerMonthly: client.retainerMonthly || 0,
      leadDeveloper: client.leadDeveloper || "Both",
      startDate: client.startDate || new Date().toISOString().split("T")[0],
      deadline: client.deadline || "",
      status: client.status || "active",
      progress: typeof client.progress === "number" ? client.progress : 10,
      notes: client.notes || "",
      links: {
        liveSite: client.links?.liveSite || "",
        figma: client.links?.figma || "",
        drive: client.links?.drive || "",
      },
    });
    setActionError(null);
    setIsFormModalOpen(true);
  };

  const closeModal = () => {
    setIsFormModalOpen(false);
    setEditingClientId(null);
    if (onClearInitialClientData) onClearInitialClientData();
  };

  const filteredClients = clients.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.services.some((s) => s.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesDev = developerFilter === "all" || c.leadDeveloper === developerFilter;
    return matchesSearch && matchesDev;
  });

  const handleSaveClient = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setActionError(null);

    try {
      const res = await fetch("/api/admin/clients", {
        method: editingClientId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingClientId ? { id: editingClientId, ...formData } : formData),
      });
      const data = await res.json();

      if (!res.ok) {
        setActionError(data.error || "Failed to save client.");
        return;
      }

      closeModal();
      await onRefresh();
    } catch {
      setActionError("Network error while saving client.");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateProgress = async (id: string, newProgress: number) => {
    setActionError(null);
    try {
      const res = await fetch("/api/admin/clients", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, progress: newProgress }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || "Failed to update progress.");
        return;
      }
      await onRefresh();
    } catch {
      setActionError("Network error while updating progress.");
    }
  };

  const handleStatusChange = async (id: string, newStatus: Client["status"]) => {
    setActionError(null);
    try {
      const res = await fetch("/api/admin/clients", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || "Failed to update status.");
        return;
      }
      await onRefresh();
    } catch {
      setActionError("Network error while updating status.");
    }
  };

  const handleDeleteClient = async (id: string) => {
    if (!confirm("Are you sure you want to delete this ongoing client?")) return;
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/clients?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || "Failed to delete client.");
        return;
      }
      await onRefresh();
    } catch {
      setActionError("Network error while deleting client.");
    }
  };

  const toggleService = (svc: string) => {
    const current = formData.services || [];
    if (current.includes(svc)) {
      if (current.length > 1) {
        setFormData({ ...formData, services: current.filter((s) => s !== svc) });
      }
    } else {
      setFormData({ ...formData, services: [...current, svc] });
    }
  };

  const totalContractValue = clients.reduce((acc, c) => acc + (c.contractValue || 0), 0);
  const totalMonthlyRetainers = clients.reduce((acc, c) => acc + (c.retainerMonthly || 0), 0);

  return (
    <div className="space-y-6">
      {/* Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-[#14110f] border border-[#2e2620]">
          <div className="text-xs text-[#a8a29e] font-mono">Ongoing Clients</div>
          <div className="text-2xl font-black text-[#faf7f2] mt-0.5">{clients.length}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[#14110f] border border-[#2e2620]">
          <div className="text-xs text-[#a8a29e] font-mono">Total Contracts</div>
          <div className="text-2xl font-black text-[#facc15] mt-0.5">
            ₹{totalContractValue.toLocaleString("en-IN")}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[#14110f] border border-[#2e2620]">
          <div className="text-xs text-[#a8a29e] font-mono">Monthly Retainers</div>
          <div className="text-2xl font-black text-emerald-400 mt-0.5">
            ₹{totalMonthlyRetainers.toLocaleString("en-IN")}
            <span className="text-xs font-mono font-normal text-[#a8a29e]">/mo</span>
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[#14110f] border border-[#2e2620]">
          <div className="text-xs text-[#a8a29e] font-mono">Active Campaigns</div>
          <div className="text-2xl font-black text-[#faf7f2] mt-0.5">
            {clients.filter((c) => c.status === "ads_live" || c.status === "active").length}
          </div>
        </div>
      </div>

      {/* Action Header & Search */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex-1 max-w-md">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search clients by brand, name, services..."
            className="w-full px-4 py-2.5 rounded-xl bg-[#14110f] border border-[#2e2620] text-xs text-[#faf7f2] placeholder-[#78716c] focus:outline-none focus:border-[#facc15]"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={developerFilter}
            onChange={(e) => setDeveloperFilter(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs font-mono text-[#faf7f2]"
          >
            <option value="all">All Developers</option>
            <option value="Ashwin Soni">Lead: Ashwin Soni</option>
            <option value="Anirudh Soni">Lead: Anirudh Soni</option>
            <option value="Both">Lead: Both</option>
          </select>

          <button
            type="button"
            onClick={openAddModal}
            className="px-4 py-2.5 rounded-xl bg-[#facc15] text-[#0c0a09] font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 hover:bg-[#fef08a] transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Client</span>
          </button>
        </div>
      </div>

      {actionError && (
        <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs font-mono flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Clients Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredClients.length === 0 ? (
          <div className="col-span-full p-12 text-center rounded-3xl bg-[#14110f] border border-[#2e2620]">
            <p className="text-sm text-[#a8a29e]">No ongoing clients found.</p>
          </div>
        ) : (
          filteredClients.map((client) => (
            <div
              key={client._id}
              className="p-6 rounded-3xl bg-[#14110f] border border-[#2e2620] hover:border-[#facc15]/40 transition-all flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-lg font-bold text-[#faf7f2]">{client.brand}</h4>
                    <p className="text-xs text-[#a8a29e]">
                      Contact: {client.name} &bull; {client.email}
                      {client.phone ? ` • ${client.phone}` : ""}
                    </p>
                  </div>
                  <span className="text-[10px] uppercase font-mono px-2.5 py-1 rounded-full bg-[#241a13] border border-[#facc15]/30 text-[#fef08a] font-bold shrink-0">
                    {client.leadDeveloper}
                  </span>
                </div>

                {/* Contract value & Retainer */}
                <div className="mt-4 grid grid-cols-2 gap-2 p-3 rounded-2xl bg-[#1c1815] border border-[#2e2620]">
                  <div>
                    <div className="text-[10px] font-mono text-[#a8a29e]">Contract Value</div>
                    <div className="text-sm font-black text-[#facc15] font-mono">
                      ₹{client.contractValue.toLocaleString("en-IN")}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-mono text-[#a8a29e]">Monthly Retainer</div>
                    <div className="text-sm font-black text-emerald-400 font-mono">
                      {client.retainerMonthly ? `₹${client.retainerMonthly.toLocaleString("en-IN")}/mo` : "None"}
                    </div>
                  </div>
                </div>

                {/* Services */}
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {client.services.map((svc) => (
                    <span
                      key={svc}
                      className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[#1c1815] text-[#faf7f2] border border-[#2e2620]"
                    >
                      {svc}
                    </span>
                  ))}
                </div>

                {client.notes && (
                  <p className="mt-3 text-xs text-[#a8a29e] italic line-clamp-2">
                    &ldquo;{client.notes}&rdquo;
                  </p>
                )}

                {/* Progress bar */}
                <div className="mt-4 space-y-1.5">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-[#a8a29e]">Milestone Progress</span>
                    <span className="text-[#facc15] font-bold">{client.progress}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#1c1815] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#d97706] to-[#facc15] rounded-full transition-all duration-300"
                      style={{ width: `${client.progress}%` }}
                    />
                  </div>
                  <div className="flex justify-between gap-1 pt-1">
                    {[25, 50, 75, 100].map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => handleUpdateProgress(client._id, p)}
                        className={`text-[9px] font-mono px-2 py-0.5 rounded ${
                          client.progress === p
                            ? "bg-[#facc15] text-[#0c0a09] font-bold"
                            : "bg-[#1c1815] text-[#a8a29e] hover:text-[#faf7f2]"
                        }`}
                      >
                        {p}%
                      </button>
                    ))}
                  </div>
                </div>

                {/* Timelines & Links */}
                <div className="mt-3 flex items-center justify-between text-xs text-[#a8a29e] font-mono">
                  <span>Started: {client.startDate}</span>
                  {client.deadline && <span>Target: {client.deadline}</span>}
                </div>

                {(client.links?.liveSite || client.links?.figma || client.links?.drive) && (
                  <div className="flex gap-3 mt-2 pt-2 border-t border-[#2e2620] text-xs">
                    {client.links.liveSite && (
                      <a
                        href={client.links.liveSite}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#facc15] hover:underline flex items-center gap-1 font-mono text-[11px]"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Live Site</span>
                      </a>
                    )}
                    {client.links.figma && (
                      <a
                        href={client.links.figma}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#a8a29e] hover:text-[#faf7f2] flex items-center gap-1 font-mono text-[11px]"
                      >
                        <LinkIcon className="w-3 h-3" />
                        <span>Figma</span>
                      </a>
                    )}
                    {client.links.drive && (
                      <a
                        href={client.links.drive}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#a8a29e] hover:text-[#faf7f2] flex items-center gap-1 font-mono text-[11px]"
                      >
                        <LinkIcon className="w-3 h-3" />
                        <span>Drive</span>
                      </a>
                    )}
                  </div>
                )}
              </div>

              {/* Bottom Actions */}
              <div className="pt-3 border-t border-[#2e2620] flex flex-wrap items-center justify-between gap-2">
                <select
                  value={client.status}
                  onChange={(e) => handleStatusChange(client._id, e.target.value as Client["status"])}
                  className="px-2.5 py-1 rounded-lg bg-[#1c1815] border border-[#2e2620] text-xs font-mono text-[#faf7f2]"
                >
                  <option value="active">Active</option>
                  <option value="in_development">In Development</option>
                  <option value="ads_live">Ads Live</option>
                  <option value="review">Review &amp; Testing</option>
                  <option value="completed">Completed</option>
                  <option value="paused">Paused</option>
                </select>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onCreateInvoiceForClient(client)}
                    className="px-3 py-1.5 rounded-xl bg-[#241a13] border border-[#facc15]/30 text-xs font-mono text-[#fef08a] font-bold flex items-center gap-1 hover:bg-[#facc15] hover:text-[#0c0a09] transition-all"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    <span>Invoice</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditModal(client)}
                    className="p-1.5 rounded-xl bg-[#1c1815] border border-[#2e2620] text-[#a8a29e] hover:text-[#facc15] hover:border-[#facc15]/40 transition-colors"
                    title="Edit Client"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteClient(client._id)}
                    className="p-1.5 text-[#a8a29e] hover:text-red-400"
                    title="Delete Client"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add / Edit Client Modal */}
      {isFormModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-lg rounded-3xl bg-[#14110f] border border-[#facc15]/30 p-6 sm:p-8 shadow-2xl my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[#2e2620]">
              <h3 className="text-xl font-bold text-[#faf7f2]">
                {editingClientId ? "Edit Client Details" : "Add Ongoing Client"}
              </h3>
              <button onClick={closeModal} className="p-2 text-[#a8a29e] hover:text-[#faf7f2]">
                &times;
              </button>
            </div>

            <form onSubmit={handleSaveClient} className="mt-5 space-y-4">
              {actionError && (
                <div className="p-2.5 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs font-mono">
                  {actionError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    Brand / Company *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.brand || ""}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    placeholder="e.g. Zenith Apparel"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2] focus:outline-none focus:border-[#facc15]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    Client Contact Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name || ""}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Marcus Vance"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2] focus:outline-none focus:border-[#facc15]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    Work Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email || ""}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="marcus@zenith.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2] focus:outline-none focus:border-[#facc15]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    Phone / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={formData.phone || ""}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2] focus:outline-none focus:border-[#facc15]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    Contract Value (₹)
                  </label>
                  <input
                    type="number"
                    value={formData.contractValue ?? 0}
                    onChange={(e) => setFormData({ ...formData, contractValue: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2] focus:outline-none focus:border-[#facc15]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    Monthly Retainer (₹)
                  </label>
                  <input
                    type="number"
                    value={formData.retainerMonthly ?? 0}
                    onChange={(e) => setFormData({ ...formData, retainerMonthly: Number(e.target.value) })}
                    placeholder="0"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2] focus:outline-none focus:border-[#facc15]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                  Lead Developer Assigned
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {["Ashwin Soni", "Anirudh Soni", "Both"].map((dev) => (
                    <button
                      key={dev}
                      type="button"
                      onClick={() => setFormData({ ...formData, leadDeveloper: dev as Client["leadDeveloper"] })}
                      className={`py-2 rounded-xl text-xs font-mono transition-all ${
                        formData.leadDeveloper === dev
                          ? "bg-[#facc15] text-[#0c0a09] font-bold"
                          : "bg-[#1c1815] text-[#a8a29e] border border-[#2e2620]"
                      }`}
                    >
                      {dev}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                  Services
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {AVAILABLE_SERVICES.map((svc) => (
                    <button
                      key={svc}
                      type="button"
                      onClick={() => toggleService(svc)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition-all ${
                        (formData.services || []).includes(svc)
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
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={formData.startDate || ""}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2] focus:outline-none focus:border-[#facc15]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    Target Launch
                  </label>
                  <input
                    type="date"
                    value={formData.deadline || ""}
                    onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2] focus:outline-none focus:border-[#facc15]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    Project Status
                  </label>
                  <select
                    value={formData.status || "active"}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as Client["status"] })}
                    className="w-full px-3 py-2 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2]"
                  >
                    <option value="active">Active</option>
                    <option value="in_development">In Development</option>
                    <option value="ads_live">Ads Live</option>
                    <option value="review">Review &amp; Testing</option>
                    <option value="completed">Completed</option>
                    <option value="paused">Paused</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    Progress ({formData.progress ?? 0}%)
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={formData.progress ?? 0}
                    onChange={(e) => setFormData({ ...formData, progress: Number(e.target.value) })}
                    className="w-full h-2 mt-2 bg-[#2b180d] rounded-lg appearance-none cursor-pointer accent-[#facc15]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#a8a29e] mb-1">
                    Live Site URL
                  </label>
                  <input
                    type="text"
                    value={formData.links?.liveSite || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        links: { ...formData.links, liveSite: e.target.value },
                      })
                    }
                    placeholder="https://..."
                    className="w-full px-2.5 py-2 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#a8a29e] mb-1">
                    Figma URL
                  </label>
                  <input
                    type="text"
                    value={formData.links?.figma || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        links: { ...formData.links, figma: e.target.value },
                      })
                    }
                    placeholder="https://..."
                    className="w-full px-2.5 py-2 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#a8a29e] mb-1">
                    Drive URL
                  </label>
                  <input
                    type="text"
                    value={formData.links?.drive || ""}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        links: { ...formData.links, drive: e.target.value },
                      })
                    }
                    placeholder="https://..."
                    className="w-full px-2.5 py-2 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                  Project Notes &amp; Deliverables
                </label>
                <textarea
                  rows={2}
                  value={formData.notes || ""}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Current sprint tasks, ad campaign goals..."
                  className="w-full px-3.5 py-2 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2] resize-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 rounded-full bg-[#1c1815] text-xs font-mono text-[#a8a29e]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2 rounded-full bg-[#facc15] text-[#0c0a09] font-bold text-xs uppercase disabled:opacity-50"
                >
                  {saving ? "Saving..." : editingClientId ? "Update Client" : "Save Client"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
