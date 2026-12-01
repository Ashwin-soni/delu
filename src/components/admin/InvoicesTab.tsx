"use client";

import { useState } from "react";
import {
  FileText,
  Plus,
  Printer,
  CheckCircle,
  Clock,
  AlertCircle,
  Trash2,
  Eye,
  DollarSign,
  Download,
  Share2,
} from "lucide-react";
import { Invoice, InvoiceItem, Client } from "@/lib/db";

interface InvoicesTabProps {
  invoices: Invoice[];
  clients: Client[];
  onRefresh: () => Promise<void>;
  prefilledClient?: Client | null;
  onClearPrefilledClient?: () => void;
}

export default function InvoicesTab({
  invoices,
  clients,
  onRefresh,
  prefilledClient,
  onClearPrefilledClient,
}: InvoicesTabProps) {
  const [filterType, setFilterType] = useState<string>("all");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(!!prefilledClient);
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);

  // Invoice creation form state
  const [formType, setFormType] = useState<"invoice" | "quotation">("invoice");
  const [clientName, setClientName] = useState(prefilledClient?.name || "");
  const [clientEmail, setClientEmail] = useState(prefilledClient?.email || "");
  const [clientBrand, setClientBrand] = useState(prefilledClient?.brand || "");
  const [clientId, setClientId] = useState(prefilledClient?._id || "");
  const [currency, setCurrency] = useState<"USD" | "INR">("INR");
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split("T")[0]);
  const [dueDate, setDueDate] = useState(
    new Date(Date.now() + 86400000 * 14).toISOString().split("T")[0]
  );
  const [taxPercent, setTaxPercent] = useState<number>(0);
  const [discount, setDiscount] = useState<number>(0);
  const [paymentInstructions, setPaymentInstructions] = useState(
    "Wire transfer to Delulogic Business Account / UPI: delulogic@icici"
  );
  const [notes, setNotes] = useState("Thank you for scaling with Delulogic!");

  const [items, setItems] = useState<InvoiceItem[]>([
    {
      id: "item_1",
      description: "High-Performance Next.js 15 Web Application & Three.js 3D Setup",
      quantity: 1,
      rate: 75000,
      amount: 75000,
    },
  ]);

  const [saving, setSaving] = useState(false);

  // Auto-fill from client selection
  const handleSelectClient = (cId: string) => {
    setClientId(cId);
    const selected = clients.find((c) => c._id === cId);
    if (selected) {
      setClientName(selected.name);
      setClientEmail(selected.email);
      setClientBrand(selected.brand);
    }
  };

  const addItem = () => {
    setItems([
      ...items,
      {
        id: `item_${Date.now()}`,
        description: "",
        quantity: 1,
        rate: 15000,
        amount: 15000,
      },
    ]);
  };

  const removeItem = (id: string) => {
    if (items.length > 1) {
      setItems(items.filter((item) => item.id !== id));
    }
  };

  const updateItem = (id: string, field: keyof InvoiceItem, value: unknown) => {
    setItems(
      items.map((item) => {
        if (item.id === id) {
          const updated = { ...item, [field]: value };
          if (field === "quantity" || field === "rate") {
            updated.amount = Number(updated.quantity || 0) * Number(updated.rate || 0);
          }
          return updated;
        }
        return item;
      })
    );
  };

  const subtotal = items.reduce((acc, i) => acc + (i.amount || 0), 0);
  const taxAmount = ((subtotal - discount) * taxPercent) / 100;
  const grandTotal = subtotal - discount + taxAmount;

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: formType,
          clientId: clientId || undefined,
          clientName,
          clientEmail,
          clientBrand,
          issueDate,
          dueDate,
          items,
          subtotal,
          taxPercent,
          taxAmount,
          discount,
          total: grandTotal,
          currency,
          status: formType === "quotation" ? "sent" : "sent",
          paymentInstructions,
          notes,
        }),
      });

      if (res.ok) {
        setIsCreateModalOpen(false);
        if (onClearPrefilledClient) onClearPrefilledClient();
        await onRefresh();
      }
    } catch (err) {
      console.error("Create invoice error:", err);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id: string, newStatus: Invoice["status"]) => {
    try {
      await fetch("/api/admin/invoices", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: newStatus }),
      });
      await onRefresh();
    } catch (err) {
      console.error("Status update error:", err);
    }
  };

  const handleDeleteInvoice = async (id: string) => {
    if (!confirm("Are you sure you want to delete this document?")) return;
    try {
      await fetch(`/api/admin/invoices?id=${id}`, { method: "DELETE" });
      await onRefresh();
    } catch (err) {
      console.error("Delete invoice error:", err);
    }
  };

  const filteredInvoices = invoices.filter((inv) => {
    if (filterType === "all") return true;
    if (filterType === "invoices") return inv.type === "invoice";
    if (filterType === "quotations") return inv.type === "quotation";
    if (filterType === "paid") return inv.status === "paid";
    if (filterType === "unpaid") return inv.type === "invoice" && inv.status !== "paid";
    return true;
  });

  const totalBilled = invoices
    .filter((inv) => inv.type === "invoice")
    .reduce((acc, inv) => acc + inv.total, 0);

  const totalCollected = invoices
    .filter((inv) => inv.type === "invoice" && inv.status === "paid")
    .reduce((acc, inv) => acc + inv.total, 0);

  const totalPending = invoices
    .filter((inv) => inv.type === "invoice" && inv.status !== "paid")
    .reduce((acc, inv) => acc + inv.total, 0);

  return (
    <div className="space-y-6">
      {/* Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-[#14110f] border border-[#2e2620]">
          <div className="text-xs text-[#a8a29e] font-mono">Total Documents</div>
          <div className="text-2xl font-black text-[#faf7f2] mt-0.5">{invoices.length}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[#14110f] border border-[#2e2620]">
          <div className="text-xs text-[#a8a29e] font-mono">Total Invoiced</div>
          <div className="text-2xl font-black text-[#facc15] mt-0.5">
            ₹{totalBilled.toLocaleString("en-IN")}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[#14110f] border border-[#2e2620]">
          <div className="text-xs text-[#a8a29e] font-mono">Collected (Paid)</div>
          <div className="text-2xl font-black text-emerald-400 mt-0.5">
            ₹{totalCollected.toLocaleString("en-IN")}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[#14110f] border border-[#2e2620]">
          <div className="text-xs text-[#a8a29e] font-mono">Pending Receivables</div>
          <div className="text-2xl font-black text-amber-400 mt-0.5">
            ₹{totalPending.toLocaleString("en-IN")}
          </div>
        </div>
      </div>

      {/* Action Header */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-mono">
          {[
            { label: "All", value: "all" },
            { label: "Tax Invoices", value: "invoices" },
            { label: "Quotations", value: "quotations" },
            { label: "Paid", value: "paid" },
            { label: "Pending", value: "unpaid" },
          ].map((tab) => (
            <button
              key={tab.value}
              onClick={() => setFilterType(tab.value)}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${
                filterType === tab.value
                  ? "bg-[#facc15] text-[#0c0a09] font-bold shadow"
                  : "bg-[#14110f] border border-[#2e2620] text-[#a8a29e] hover:text-[#faf7f2]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setIsCreateModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-[#facc15] text-[#0c0a09] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 hover:bg-[#fef08a] transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>New Invoice / Quotation</span>
        </button>
      </div>

      {/* Invoices List */}
      <div className="space-y-3">
        {filteredInvoices.length === 0 ? (
          <div className="p-12 text-center rounded-3xl bg-[#14110f] border border-[#2e2620]">
            <p className="text-sm text-[#a8a29e]">No invoices or quotations found.</p>
          </div>
        ) : (
          filteredInvoices.map((inv) => (
            <div
              key={inv._id}
              className="p-5 rounded-2xl bg-[#14110f] border border-[#2e2620] hover:border-[#facc15]/30 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              {/* Left Column */}
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-black text-sm text-[#facc15]">
                    {inv.invoiceNumber}
                  </span>
                  <span
                    className={`text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded-full border ${
                      inv.type === "quotation"
                        ? "bg-purple-500/15 text-purple-300 border-purple-500/30"
                        : "bg-blue-500/15 text-blue-300 border-blue-500/30"
                    }`}
                  >
                    {inv.type}
                  </span>
                  <span
                    className={`text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded-full border ${
                      inv.status === "paid" || inv.status === "accepted"
                        ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                        : inv.status === "overdue"
                        ? "bg-red-500/15 text-red-400 border-red-500/30"
                        : "bg-amber-500/15 text-amber-300 border-amber-500/30"
                    }`}
                  >
                    {inv.status}
                  </span>
                </div>

                <div className="text-sm font-bold text-[#faf7f2]">
                  {inv.clientBrand || inv.clientName} &bull;{" "}
                  <span className="text-xs font-normal text-[#a8a29e]">{inv.clientEmail}</span>
                </div>

                <div className="text-xs text-[#a8a29e] font-mono">
                  Issued: {inv.issueDate} &bull; Due: {inv.dueDate} &bull; {inv.items.length} item(s)
                </div>
              </div>

              {/* Right Column: Amount & Actions */}
              <div className="flex items-center justify-between md:justify-end gap-4 pt-3 md:pt-0 border-t md:border-t-0 border-[#2e2620]">
                <div className="text-left md:text-right">
                  <div className="text-xs text-[#a8a29e] font-mono">Total Amount</div>
                  <div className="text-xl font-black text-[#faf7f2] font-mono">
                    {inv.currency === "INR" ? "₹" : "$"}
                    {inv.total.toLocaleString()}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {/* Status Toggle */}
                  <select
                    value={inv.status}
                    onChange={(e) => handleStatusChange(inv._id, e.target.value as Invoice["status"])}
                    className="px-2.5 py-1.5 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs font-mono text-[#faf7f2]"
                  >
                    <option value="draft">Draft</option>
                    <option value="sent">Sent</option>
                    <option value="paid">Paid</option>
                    <option value="accepted">Accepted</option>
                    <option value="overdue">Overdue</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => setPreviewInvoice(inv)}
                    className="p-2 rounded-xl bg-[#241a13] border border-[#facc15]/30 text-[#facc15] hover:bg-[#facc15] hover:text-[#0c0a09] transition-all"
                    title="View & Print Invoice"
                  >
                    <Printer className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteInvoice(inv._id)}
                    className="p-2 text-[#a8a29e] hover:text-red-400"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Invoice / Quotation Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-2xl rounded-3xl bg-[#14110f] border border-[#facc15]/30 p-6 sm:p-8 shadow-2xl my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[#2e2620]">
              <h3 className="text-xl font-bold text-[#faf7f2]">
                Create {formType === "quotation" ? "Quotation" : "Tax Invoice"}
              </h3>
              <button
                onClick={() => {
                  setIsCreateModalOpen(false);
                  if (onClearPrefilledClient) onClearPrefilledClient();
                }}
                className="p-2 text-[#a8a29e] hover:text-[#faf7f2]"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateInvoice} className="mt-5 space-y-4">
              {/* Type Switcher */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFormType("invoice")}
                  className={`py-2 rounded-xl text-xs font-mono font-bold transition-all ${
                    formType === "invoice"
                      ? "bg-[#facc15] text-[#0c0a09]"
                      : "bg-[#1c1815] text-[#a8a29e] border border-[#2e2620]"
                  }`}
                >
                  Tax Invoice
                </button>
                <button
                  type="button"
                  onClick={() => setFormType("quotation")}
                  className={`py-2 rounded-xl text-xs font-mono font-bold transition-all ${
                    formType === "quotation"
                      ? "bg-[#facc15] text-[#0c0a09]"
                      : "bg-[#1c1815] text-[#a8a29e] border border-[#2e2620]"
                  }`}
                >
                  Project Quotation / Estimate
                </button>
              </div>

              {/* Client Auto-select */}
              {clients.length > 0 && (
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    Select Ongoing Client (Optional)
                  </label>
                  <select
                    value={clientId}
                    onChange={(e) => handleSelectClient(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2]"
                  >
                    <option value="">-- Manual Client Entry --</option>
                    {clients.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.brand} ({c.name})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    Client Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Marcus Vance"
                    className="w-full px-3 py-2 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    Brand / Company
                  </label>
                  <input
                    type="text"
                    value={clientBrand}
                    onChange={(e) => setClientBrand(e.target.value)}
                    placeholder="Zenith Gear Co."
                    className="w-full px-3 py-2 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    Client Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="marcus@zenith.com"
                    className="w-full px-3 py-2 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    Currency
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as "USD" | "INR")}
                    className="w-full px-3 py-2 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2]"
                  >
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    Issue Date
                  </label>
                  <input
                    type="date"
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2]"
                  />
                </div>
              </div>

              {/* Line Items */}
              <div className="space-y-2 pt-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-mono uppercase text-[#facc15] font-bold">
                    Itemized Services / Deliverables
                  </label>
                  <button
                    type="button"
                    onClick={addItem}
                    className="text-xs text-[#facc15] hover:underline flex items-center gap-1 font-mono"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Item</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {items.map((item, idx) => (
                    <div key={item.id} className="flex gap-2 items-center">
                      <input
                        type="text"
                        required
                        value={item.description}
                        onChange={(e) => updateItem(item.id, "description", e.target.value)}
                        placeholder="Service description (e.g. Next.js 3D Storefront)..."
                        className="flex-1 px-3 py-2 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2]"
                      />
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => updateItem(item.id, "quantity", Number(e.target.value))}
                        className="w-16 px-2 py-2 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2] text-center"
                        title="Quantity"
                      />
                      <input
                        type="number"
                        value={item.rate}
                        onChange={(e) => updateItem(item.id, "rate", Number(e.target.value))}
                        className="w-24 px-2 py-2 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2] text-right font-mono"
                        placeholder="Rate"
                      />
                      <div className="w-24 text-right font-mono text-xs font-bold text-[#facc15]">
                        {currency === "INR" ? "₹" : "$"}
                        {item.amount.toLocaleString()}
                      </div>
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          className="p-1.5 text-zinc-500 hover:text-red-400"
                        >
                          &times;
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Tax & Discount */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    Tax / GST (%)
                  </label>
                  <input
                    type="number"
                    value={taxPercent}
                    onChange={(e) => setTaxPercent(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1">
                    Discount ({currency === "INR" ? "₹" : "$"})
                  </label>
                  <input
                    type="number"
                    value={discount}
                    onChange={(e) => setDiscount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2]"
                  />
                </div>
              </div>

              {/* Total Summary */}
              <div className="p-3 rounded-xl bg-[#1c1815] border border-[#2e2620] flex justify-between items-center text-sm font-mono">
                <span className="text-[#a8a29e]">Calculated Total:</span>
                <span className="text-xl font-black text-[#facc15]">
                  {currency === "INR" ? "₹" : "$"}
                  {grandTotal.toLocaleString()}
                </span>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-full bg-[#1c1815] text-xs font-mono text-[#a8a29e]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2 rounded-full bg-[#facc15] text-[#0c0a09] font-bold text-xs uppercase"
                >
                  {saving ? "Generating..." : "Generate & Save Document"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable / Download PDF Layout Modal */}
      {previewInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md overflow-y-auto">
          <div className="relative w-full max-w-3xl rounded-3xl bg-[#0c0a09] border border-[#facc15]/40 p-6 sm:p-10 shadow-2xl my-8 print:p-0 print:border-none print:shadow-none print:bg-white print:text-black">
            {/* Action Bar (hidden on print) */}
            <div className="flex items-center justify-between pb-6 border-b border-[#2e2620] print:hidden">
              <div className="flex items-center gap-2">
                <span className="text-sm font-mono text-[#facc15] font-bold">
                  {previewInvoice.type.toUpperCase()}: {previewInvoice.invoiceNumber}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl bg-[#facc15] text-[#0c0a09] font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 hover:bg-[#fef08a]"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print / Save PDF</span>
                </button>
                <button
                  onClick={() => setPreviewInvoice(null)}
                  className="p-2 rounded-xl text-[#a8a29e] hover:text-[#faf7f2] hover:bg-[#1c1815]"
                >
                  &times;
                </button>
              </div>
            </div>

            {/* Document Body */}
            <div className="mt-8 space-y-8 text-[#faf7f2] print:text-black">
              {/* Top Row: Delulogic Brand + Document title */}
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-[#facc15] text-[#0c0a09] font-mono font-black flex items-center justify-center">
                      D
                    </div>
                    <span className="text-2xl font-black tracking-tight text-[#faf7f2] print:text-black">
                      delu<span className="text-[#facc15] print:text-amber-600">logic</span>
                    </span>
                  </div>
                  <p className="text-xs text-[#a8a29e] print:text-gray-600 font-mono mt-1">
                    Web Development &amp; Paid Ad Growth Agency
                  </p>
                  <p className="text-xs text-[#a8a29e] print:text-gray-600 font-mono">
                    hello@delulogic.com &bull; delulogic.in
                  </p>
                </div>

                <div className="text-right">
                  <h2 className="text-2xl font-black uppercase tracking-wider text-[#facc15] print:text-amber-600">
                    {previewInvoice.type === "quotation" ? "Quotation" : "Tax Invoice"}
                  </h2>
                  <p className="font-mono text-sm font-bold mt-1">{previewInvoice.invoiceNumber}</p>
                  <p className="text-xs font-mono text-[#a8a29e] print:text-gray-600">
                    Date: {previewInvoice.issueDate}
                  </p>
                  <p className="text-xs font-mono text-[#a8a29e] print:text-gray-600">
                    Due: {previewInvoice.dueDate}
                  </p>
                </div>
              </div>

              {/* Bill To */}
              <div className="p-4 rounded-2xl bg-[#14110f] border border-[#2e2620] print:border-gray-300 print:bg-gray-50">
                <div className="text-xs font-mono uppercase text-[#facc15] print:text-amber-700 font-bold mb-1">
                  Billed To / Client
                </div>
                <div className="text-base font-bold">{previewInvoice.clientBrand || previewInvoice.clientName}</div>
                <div className="text-xs text-[#a8a29e] print:text-gray-600">Attention: {previewInvoice.clientName}</div>
                <div className="text-xs text-[#a8a29e] print:text-gray-600">{previewInvoice.clientEmail}</div>
              </div>

              {/* Items Table */}
              <div className="border border-[#2e2620] print:border-gray-300 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-[#14110f] print:bg-gray-100 text-[#facc15] print:text-black border-b border-[#2e2620] print:border-gray-300">
                    <tr>
                      <th className="p-3">Description</th>
                      <th className="p-3 text-center">Qty</th>
                      <th className="p-3 text-right">Rate</th>
                      <th className="p-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2e2620] print:divide-gray-200">
                    {previewInvoice.items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="p-3 font-medium">{item.description}</td>
                        <td className="p-3 text-center text-[#a8a29e] print:text-gray-700">{item.quantity}</td>
                        <td className="p-3 text-right text-[#a8a29e] print:text-gray-700">
                          {previewInvoice.currency === "INR" ? "₹" : "$"}
                          {item.rate.toLocaleString()}
                        </td>
                        <td className="p-3 text-right font-bold text-[#faf7f2] print:text-black">
                          {previewInvoice.currency === "INR" ? "₹" : "$"}
                          {item.amount.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div className="flex justify-end">
                <div className="w-64 space-y-1.5 text-xs font-mono">
                  <div className="flex justify-between text-[#a8a29e] print:text-gray-600">
                    <span>Subtotal:</span>
                    <span>
                      {previewInvoice.currency === "INR" ? "₹" : "$"}
                      {previewInvoice.subtotal.toLocaleString()}
                    </span>
                  </div>
                  {previewInvoice.discount > 0 && (
                    <div className="flex justify-between text-emerald-400 print:text-emerald-700">
                      <span>Discount:</span>
                      <span>
                        -{previewInvoice.currency === "INR" ? "₹" : "$"}
                        {previewInvoice.discount.toLocaleString()}
                      </span>
                    </div>
                  )}
                  {previewInvoice.taxAmount > 0 && (
                    <div className="flex justify-between text-[#a8a29e] print:text-gray-600">
                      <span>Tax / GST ({previewInvoice.taxPercent}%):</span>
                      <span>
                        +{previewInvoice.currency === "INR" ? "₹" : "$"}
                        {previewInvoice.taxAmount.toLocaleString()}
                      </span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-[#2e2620] print:border-gray-300 flex justify-between text-base font-black text-[#facc15] print:text-black">
                    <span>Total Due:</span>
                    <span>
                      {previewInvoice.currency === "INR" ? "₹" : "$"}
                      {previewInvoice.total.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Payment Instructions */}
              <div className="p-4 rounded-2xl bg-[#14110f] border border-[#2e2620] print:border-gray-300 print:bg-gray-50 text-xs font-mono space-y-1">
                <div className="text-[#facc15] print:text-amber-800 font-bold uppercase">
                  Payment Instructions &amp; Bank Details:
                </div>
                <div className="text-[#faf7f2] print:text-black">{previewInvoice.paymentInstructions}</div>
                <div className="text-[#a8a29e] print:text-gray-600 pt-1">{previewInvoice.notes}</div>
              </div>

              {/* Signature stamp */}
              <div className="flex justify-between items-end pt-4 border-t border-[#2e2620] print:border-gray-300 text-xs font-mono text-[#a8a29e] print:text-gray-600">
                <div>
                  <p>Ashwin Soni &bull; Anirudh Soni</p>
                  <p>Founders, Delulogic</p>
                </div>
                <div className="text-right">
                  <p>Status: <span className="uppercase font-bold text-[#facc15] print:text-black">{previewInvoice.status}</span></p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
