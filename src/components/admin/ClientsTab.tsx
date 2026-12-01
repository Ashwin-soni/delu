"use client";

import { useState } from "react";
import {
  Users,
  Plus,
  Briefcase,
  DollarSign,
  Calendar,
  ExternalLink,
  Receipt,
  Trash2,
  Edit2,
  CheckCircle,
  Clock,
  Layers,
  Sparkles,
  Link as LinkIcon,
} from "lucide-react";
import { Client } from "@/lib/db";

interface ClientsTabProps {
  clients: Client[];
  onRefresh: () => Promise<void>;
  onCreateInvoiceForClient: (client: Client) => void;
  initialNewClientData?: Partial<Client> | null;
  onClearInitialClientData?: () => void;
}

export default function ClientsTab({
  clients,
  onRefresh,
  onCreateInvoiceForClient,
  initialNewClientData,
  onClearInitialClientData,
}: ClientsTabProps) {
  const [isAddModalOpen, setIsAddModalOpen] = useState(!!initialNewClientData);
  const [searchTerm, setSearchTerm] = useState("");
  const [developerFilter, setDeveloperFilter] = useState<string>("all");

  const [formData, setFormData] = useState<Partial<Client>>({
    name: initialNewClientData?.name || "",
    brand: initialNewClientData?.brand || "",
    email: initialNewClientData?.email || "",
    phone: initialNewClientData?.phone || "",
    services: initialNewClientData?.services || ["Web Development"],
    contractValue: initialNewClientData?.contractValue || 100000,
    retainerMonthly: initialNewClientData?.retainerMonthly || 0,
    leadDeveloper: initialNewClientData?.leadDeveloper || "Both",
    startDate: initialNewClientData?.startDate || new Date().toISOString().split("T")[0],
    deadline: initialNewClientData?.deadline || "",
    status: initialNewClientData?.status || "active",
    progress: initialNewClientData?.progress || 10,
    notes: initialNewClientData?.notes || "",
    links: initialNewClientData?.links || {},
  });

  const [saving, setSaving] = useState(false);

  const availableServices = [
    "Web Development",
    "Meta Ads (IG & FB)",
    "Google Ads (Search & PMax)",
    "Social Media Strategy",
    "Full Growth Suite (Web + Ads)",
  ];

  const filteredClients = clients.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.services.some((s) => s.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesDev = developerFilter === "all" || c.leadDeveloper === developerFilter;
    return matchesSearch && matchesDev;
  });

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        setIsAddModalOpen(false);
        if (onClearInitialClientData) onClearInitialClientData();
        await onRefresh();
      }
    } catch (err) {
      console.error("Create client error:", err);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateProgress = async (id: string, newProgress: number) => {
    try {
      await fetch("/api/admin/clients", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, progress: newProgress }),
      });
      await onRefresh();
    } catch (err) {
      console.error("Update progress error:", err);
    }
  };

  const handleStatusChange = async (id: string, newStatus: Client["status"]) => {
    try {
      await fetch("/api/admin/clients", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: newStatus }),
      });
      await onRefresh();
    } catch (err) {
      console.error("Update client status error:", err);
    }
  };

  const handleDeleteClient = async (id: string) => {
    if (!confirm("Are you sure you want to delete this ongoing client?")) return;
    try {
      await fetch(`/api/admin/clients?id=${id}`, { method: "DELETE" });
      await onRefresh();
    } catch (err) {
      console.error("Delete client error:", err);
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
          {/* Developer filter */}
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
            onClick={() => setIsAddModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-[#facc15] text-[#0c0a09] font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 hover:bg-[#fef08a] transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Client</span>
          </button>
        </div>
      </div>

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
                {/* Header row */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-lg font-bold text-[#faf7f2]">{client.brand}</h4>
                    <p className="text-xs text-[#a8a29e]">Contact: {client.name} &bull; {client.email}</p>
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
                  {/* Quick progress slider / buttons */}
                  <div className="flex justify-between gap-1 pt-1">
                    {[25, 50, 75, 100].map((p) => (
                      <button
                        key={p}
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

                {client.links && (
                  <div className="flex gap-2 mt-2 pt-2 border-t border-[#2e2620] text-xs">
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
              <div className="pt-3 border-t border-[#2e2620] flex items-center justify-between">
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

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onCreateInvoiceForClient(client)}
                    className="px-3 py-1.5 rounded-xl bg-[#241a13] border border-[#facc15]/30 text-xs font-mono text-[#fef08a] font-bold flex items-center gap-1 hover:bg-[#facc15] hover:text-[#0c0a09] transition-all"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    <span>Create Invoice</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteClient(client._id)}
                    className="p-1.5 text-[#a8a29e] hover:text-red-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add Client Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-lg rounded-3xl bg-[#14110f] border border-[#facc15]/30 p-6 sm:p-8 shadow-2xl my-8">
            <div className="flex items-center justify-between pb-4 border-b border-[#2e2620]">
              <h3 className="text-xl font-bold text-[#faf7f2]">Add Ongoing Client</h3>
              <button
                onClick={() => {
                  setIsAddModalOpen(false);
                  if (onClearInitialClientData) onClearInitialClientData();
                }}
                className="p-2 text-[#a8a29e] hover:text-[#faf7f2]"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateClient} className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    Brand / Company *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.brand}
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
                    value={formData.name}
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
                    value={formData.email}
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
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+1 512 884 9201"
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
                    value={formData.contractValue}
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
                    value={formData.retainerMonthly}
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
                  {availableServices.map((svc) => (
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
                    value={formData.startDate}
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
                    value={formData.deadline}
                    onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2] focus:outline-none focus:border-[#facc15]"
                  />
                </div>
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
                  {saving ? "Saving..." : "Save Client"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
