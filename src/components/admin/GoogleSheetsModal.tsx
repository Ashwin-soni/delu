"use client";

import { useState } from "react";
import { X, Check, Copy, ExternalLink, RefreshCw, FileSpreadsheet, ShieldAlert } from "lucide-react";
import { Lead } from "@/lib/db";

interface GoogleSheetsModalProps {
  isOpen: boolean;
  onClose: () => void;
  leads: Lead[];
  currentWebhookUrl: string;
  onSaveWebhookUrl: (url: string) => Promise<void>;
  onSyncNow: () => Promise<void>;
  syncing: boolean;
}

export default function GoogleSheetsModal({
  isOpen,
  onClose,
  leads,
  currentWebhookUrl,
  onSaveWebhookUrl,
  onSyncNow,
  syncing,
}: GoogleSheetsModalProps) {
  const [webhookUrl, setWebhookUrl] = useState(currentWebhookUrl);
  const [copiedScript, setCopiedScript] = useState(false);
  const [savingUrl, setSavingUrl] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const sampleAppsScriptCode = `// DELULOGIC GOOGLE APPS SCRIPT FOR GOOGLE SHEETS
// 1. In your Google Sheet, go to Extensions -> Apps Script
// 2. Paste this code and click Deploy -> New deployment -> Web app
// 3. Set "Execute as: Me" and "Who has access: Anyone"
// 4. Copy the Web App URL and paste it into Delulogic Admin!

function doPost(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    var data = JSON.parse(e.postData.contents);
    
    // Auto-create headers if sheet is empty
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(["Lead ID", "Date", "Name", "Email", "Phone", "Website", "Services", "Budget", "Status", "Est. Value ($)", "Source", "Notes"]);
      sheet.getRange(1, 1, 1, 12).setFontWeight("bold").setBackground("#facc15").setFontColor("#0c0a09");
    }

    if (data.action === "sync_leads" && data.leads) {
      sheet.clearContents();
      sheet.appendRow(["Lead ID", "Date", "Name", "Email", "Phone", "Website", "Services", "Budget", "Status", "Est. Value ($)", "Source", "Notes"]);
      sheet.getRange(1, 1, 1, 12).setFontWeight("bold").setBackground("#facc15").setFontColor("#0c0a09");
      
      data.leads.forEach(function(l) {
        sheet.appendRow([l.ID, l.Date, l.Name, l.Email, l.Phone, l.Website, l.Services, l.Budget, l.Status, l.EstimatedValue, l.Source, l.Notes]);
      });
      return ContentService.createTextOutput(JSON.stringify({ status: "success", count: data.leads.length })).setMimeType(ContentService.MimeType.JSON);
    } 
    else if (data.action === "new_lead" && data.lead) {
      var l = data.lead;
      sheet.appendRow([l.ID, l.Date, l.Name, l.Email, "", l.Website, l.Services, l.Budget, l.Status, 0, "website", l.Details]);
      return ContentService.createTextOutput(JSON.stringify({ status: "success", message: "New lead appended" })).setMimeType(ContentService.MimeType.JSON);
    }
    
    return ContentService.createTextOutput(JSON.stringify({ status: "ok" })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ status: "error", error: err.toString() })).setMimeType(ContentService.MimeType.JSON);
  }
}`;

  const copyScriptToClipboard = () => {
    navigator.clipboard.writeText(sampleAppsScriptCode);
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2500);
  };

  const handleSaveUrl = async () => {
    setSavingUrl(true);
    setSaveMessage(null);
    try {
      await onSaveWebhookUrl(webhookUrl);
      setSaveMessage("Webhook URL saved successfully!");
      setTimeout(() => setSaveMessage(null), 3000);
    } catch {
      setSaveMessage("Failed to save webhook URL.");
    } finally {
      setSavingUrl(false);
    }
  };

  const exportCsv = () => {
    const headers = ["ID", "Date", "Name", "Email", "Phone", "Website", "Services", "Budget", "Status", "Est Value", "Source", "Notes"];
    const rows = leads.map((l) => [
      l._id,
      new Date(l.createdAt).toLocaleDateString(),
      `"${l.name.replace(/"/g, '""')}"`,
      l.email,
      l.phone || "",
      l.website || "",
      `"${l.services.join(", ")}"`,
      `"${l.budget}"`,
      l.status,
      l.estimatedValue || 0,
      l.source,
      `"${(l.notes || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `delulogic_leads_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-3xl bg-[#14110f] border border-[#facc15]/30 p-6 sm:p-8 shadow-2xl my-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#2e2620]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#241a13] border border-[#facc15]/30 flex items-center justify-center text-[#facc15]">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-[#faf7f2]">
                Google Sheets Integration
              </h3>
              <p className="text-xs text-[#a8a29e] font-mono">
                Real-time two-way synchronization for Delulogic leads
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[#a8a29e] hover:text-[#faf7f2] hover:bg-[#1c1815] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-6 space-y-6">
          {/* Quick actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onSyncNow}
              disabled={syncing}
              className="py-3 px-4 rounded-xl bg-gradient-to-r from-[#facc15] to-[#eab308] text-[#0c0a09] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:shadow-[0_0_20px_rgba(250,204,21,0.4)] transition-all disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`} />
              <span>{syncing ? "Syncing to Sheets..." : "Sync Now to Google Sheet"}</span>
            </button>

            <button
              type="button"
              onClick={exportCsv}
              className="py-3 px-4 rounded-xl bg-[#1c1815] border border-[#2e2620] hover:border-[#facc15]/40 text-[#faf7f2] font-semibold text-xs flex items-center justify-center gap-2 transition-all"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#facc15]" />
              <span>Export CSV (All {leads.length} Leads)</span>
            </button>
          </div>

          {/* Webhook Configuration */}
          <div className="p-4 rounded-2xl bg-[#1c1815] border border-[#2e2620] space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-mono uppercase text-[#facc15] font-bold">
                Google Sheets Webhook URL
              </label>
              {saveMessage && (
                <span className="text-[11px] font-mono text-[#22c55e]">{saveMessage}</span>
              )}
            </div>
            <div className="flex gap-2">
              <input
                type="url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#14110f] border border-[#2e2620] text-xs text-[#faf7f2] placeholder-[#78716c] focus:outline-none focus:border-[#facc15] transition-colors"
              />
              <button
                type="button"
                onClick={handleSaveUrl}
                disabled={savingUrl}
                className="px-4 py-2.5 rounded-xl bg-[#241a13] border border-[#facc15]/30 text-xs font-mono font-bold text-[#fef08a] hover:bg-[#facc15] hover:text-[#0c0a09] transition-all disabled:opacity-50"
              >
                {savingUrl ? "Saving..." : "Save URL"}
              </button>
            </div>
            <p className="text-[11px] text-[#a8a29e] leading-relaxed">
              When configured, every new website inquiry will automatically append to your Google Sheet without lifting a finger!
            </p>
          </div>

          {/* 3-Step Setup Instructions */}
          <div className="space-y-3">
            <h4 className="text-xs font-mono uppercase text-[#a8a29e] flex items-center justify-between">
              <span>30-Second Google Sheets Setup Guide:</span>
              <button
                type="button"
                onClick={copyScriptToClipboard}
                className="inline-flex items-center gap-1.5 text-xs text-[#facc15] hover:underline"
              >
                {copiedScript ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedScript ? "Script Copied!" : "Copy Google Script Code"}</span>
              </button>
            </h4>

            <ol className="text-xs text-[#a8a29e] space-y-2 list-decimal list-inside bg-[#14110f] p-4 rounded-xl border border-[#2e2620]">
              <li>
                Open any <strong className="text-[#faf7f2]">Google Sheet</strong> &rarr; click <strong className="text-[#facc15]">Extensions &gt; Apps Script</strong>.
              </li>
              <li>
                Delete existing text, click <strong>&quot;Copy Google Script Code&quot;</strong> above, and paste it.
              </li>
              <li>
                Click <strong className="text-[#facc15]">Deploy &gt; New deployment &gt; Web app</strong>. Set <em>&quot;Execute as: Me&quot;</em> and <em>&quot;Who has access: Anyone&quot;</em>.
              </li>
              <li>
                Copy the Web app URL and paste it into the field above!
              </li>
            </ol>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 pt-4 border-t border-[#2e2620] flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-full bg-[#1c1815] text-xs font-mono text-[#faf7f2] hover:bg-[#241a13] border border-[#2e2620]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
