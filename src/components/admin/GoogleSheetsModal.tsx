"use client";

import { useState, useRef, useEffect } from "react";
import {
  X,
  Check,
  Copy,
  ExternalLink,
  RefreshCw,
  FileSpreadsheet,
  Upload,
  Download,
  AlertCircle,
} from "lucide-react";
import { Lead } from "@/lib/db";

interface GoogleSheetsModalProps {
  isOpen: boolean;
  onClose: () => void;
  leads: Lead[];
  currentWebhookUrl: string;
  onSaveWebhookUrl: (url: string) => Promise<void>;
  onSyncNow: () => Promise<void>;
  syncing: boolean;
  onRefresh?: () => Promise<void>;
}

export default function GoogleSheetsModal({
  isOpen,
  onClose,
  leads,
  currentWebhookUrl,
  onSaveWebhookUrl,
  onSyncNow,
  syncing,
  onRefresh,
}: GoogleSheetsModalProps) {
  const [webhookUrl, setWebhookUrl] = useState(currentWebhookUrl);
  const [copiedScript, setCopiedScript] = useState(false);
  const [savingUrl, setSavingUrl] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    setWebhookUrl(currentWebhookUrl);
  }, [currentWebhookUrl]);

  // File import state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [importResult, setImportResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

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
      sheet.appendRow(["Lead ID", "Date", "Name", "Email", "Phone", "Website", "Services", "Budget", "Status", "Est. Value (₹)", "Source", "Notes"]);
      sheet.getRange(1, 1, 1, 12).setFontWeight("bold").setBackground("#facc15").setFontColor("#0c0a09");
    }

    if (data.action === "sync_leads" && data.leads) {
      sheet.clearContents();
      sheet.appendRow(["Lead ID", "Date", "Name", "Email", "Phone", "Website", "Services", "Budget", "Status", "Est. Value (₹)", "Source", "Notes"]);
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
    const headers = [
      "ID",
      "Date",
      "Name",
      "Email",
      "Phone",
      "Website",
      "Services",
      "Budget",
      "Status",
      "Est Value",
      "Source",
      "Notes",
    ];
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

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `delulogic_leads_${new Date().toISOString().split("T")[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Parse CSV text into array of objects
  const parseCSVText = (text: string) => {
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) return [];

    // Parse header row
    const headers = lines[0]
      .split(",")
      .map((h) => h.trim().replace(/^["']|["']$/g, ""));

    const result = [];
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      // Regex split respecting double quotes
      const values: string[] = [];
      let inQuotes = false;
      let currentVal = "";

      for (let j = 0; j < line.length; j++) {
        const char = line[j];
        if (char === '"' || char === "'") {
          inQuotes = !inQuotes;
        } else if (char === "," && !inQuotes) {
          values.push(currentVal.trim().replace(/^["']|["']$/g, ""));
          currentVal = "";
        } else {
          currentVal += char;
        }
      }
      values.push(currentVal.trim().replace(/^["']|["']$/g, ""));

      const row: Record<string, string> = {};
      headers.forEach((h, idx) => {
        row[h] = values[idx] || "";
      });
      result.push(row);
    }
    return result;
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setImportResult(null);

    try {
      const text = await file.text();
      const rows = parseCSVText(text);

      if (rows.length === 0) {
        setImportResult({
          success: false,
          message: "Could not find any rows in the uploaded file.",
        });
        return;
      }

      const res = await fetch("/api/admin/leads/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setImportResult({
          success: true,
          message: `Successfully imported ${data.importedCount} leads into Delulogic!`,
        });
        if (onRefresh) await onRefresh();
      } else {
        setImportResult({
          success: false,
          message: data.error || "Failed to import leads.",
        });
      }
    } catch (err: unknown) {
      setImportResult({
        success: false,
        message: `Upload error: ${(err as Error).message}`,
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-3xl bg-[#14110f] border border-[#facc15]/30 p-6 sm:p-8 shadow-2xl my-8 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#2e2620]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#241a13] border border-[#facc15]/30 flex items-center justify-center text-[#facc15]">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-[#faf7f2]">
                Google Sheets Integration &amp; Upload
              </h3>
              <p className="text-xs text-[#a8a29e] font-mono">
                Real-time synchronization and CSV/Sheet file import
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
          {/* UPLOAD GOOGLE SHEET / CSV BOX */}
          <div className="p-5 rounded-2xl bg-gradient-to-r from-[#241a13] to-[#1c1815] border border-[#facc15]/40 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Upload className="w-4 h-4 text-[#facc15]" />
                <span className="text-xs font-mono uppercase text-[#faf7f2] font-bold">
                  Upload Your Google Sheet (.csv)
                </span>
              </div>
              <span className="text-[10px] font-mono text-[#fef08a] bg-[#0c0a09]/60 px-2.5 py-0.5 rounded-full border border-[#facc15]/20">
                1-Click Import
              </span>
            </div>

            <p className="text-xs text-[#a8a29e] leading-relaxed">
              Export your Google Sheet as <strong className="text-[#faf7f2]">File &gt; Download &gt; Comma Separated Values (.csv)</strong> and upload it here to import all your leads instantly.
            </p>

            <div className="pt-1 flex flex-wrap items-center gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileUpload}
                className="hidden"
                id="googleSheetFileInput"
              />
              <label
                htmlFor="googleSheetFileInput"
                className={`cursor-pointer px-5 py-2.5 rounded-xl bg-[#facc15] text-[#0c0a09] font-bold text-xs uppercase tracking-wider flex items-center gap-2 hover:bg-[#fef08a] transition-all shadow-md active:scale-95 ${
                  uploading ? "opacity-50 pointer-events-none" : ""
                }`}
              >
                <Upload className="w-4 h-4" />
                <span>{uploading ? "Importing Leads..." : "Select & Upload Google Sheet (.csv)"}</span>
              </label>

              <button
                type="button"
                onClick={exportCsv}
                className="px-4 py-2.5 rounded-xl bg-[#14110f] border border-[#2e2620] hover:border-[#facc15]/40 text-xs font-mono text-[#faf7f2] flex items-center gap-1.5 transition-all"
              >
                <Download className="w-3.5 h-3.5 text-[#facc15]" />
                <span>Export Current ({leads.length} Leads)</span>
              </button>
            </div>

            {/* Import Status Alert */}
            {importResult && (
              <div
                className={`p-3 rounded-xl border text-xs font-mono flex items-center gap-2 mt-2 ${
                  importResult.success
                    ? "bg-emerald-950/60 border-emerald-500/40 text-emerald-300"
                    : "bg-red-950/60 border-red-500/40 text-red-300"
                }`}
              >
                {importResult.success ? (
                  <Check className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{importResult.message}</span>
              </div>
            )}
          </div>

          {/* Quick sync buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onSyncNow}
              disabled={syncing}
              className="py-3 px-4 rounded-xl bg-[#1c1815] border border-[#2e2620] hover:border-[#facc15]/40 text-[#fef08a] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`} />
              <span>{syncing ? "Syncing..." : "Sync to Connected Google Sheet"}</span>
            </button>

            <button
              type="button"
              onClick={copyScriptToClipboard}
              className="py-3 px-4 rounded-xl bg-[#1c1815] border border-[#2e2620] hover:border-[#facc15]/40 text-[#a8a29e] hover:text-[#faf7f2] font-mono text-xs flex items-center justify-center gap-2 transition-all"
            >
              {copiedScript ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-[#facc15]" />}
              <span>{copiedScript ? "Script Copied!" : "Copy Live Apps Script Code"}</span>
            </button>
          </div>

          {/* Webhook Configuration */}
          <div className="p-4 rounded-2xl bg-[#1c1815] border border-[#2e2620] space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-mono uppercase text-[#facc15] font-bold">
                Google Sheets Webhook URL (For Live Real-Time Sync)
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
                <span>{copiedScript ? "Script Copied!" : "Copy Code"}</span>
              </button>
            </h4>

            <ol className="text-xs text-[#a8a29e] space-y-2 list-decimal list-inside bg-[#14110f] p-4 rounded-xl border border-[#2e2620]">
              <li>
                Open any <strong className="text-[#faf7f2]">Google Sheet</strong> &rarr; click <strong className="text-[#facc15]">Extensions &gt; Apps Script</strong>.
              </li>
              <li>
                Delete existing text, click <strong>&quot;Copy Live Apps Script Code&quot;</strong>, and paste it.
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
