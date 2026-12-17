"use client";

import { useState, useEffect } from "react";
import {
  FileSpreadsheet,
  CreditCard,
  Save,
  Check,
  Copy,
  AlertCircle,
} from "lucide-react";
import { AgencySettings } from "@/lib/db";

interface SettingsTabProps {
  settings: AgencySettings;
  onRefresh: () => Promise<void>;
}

export default function SettingsTab({ settings, onRefresh }: SettingsTabProps) {
  const [formData, setFormData] = useState<AgencySettings>(settings);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    setFormData(settings);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveSuccess(false);
    setSaveError(null);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();

      if (res.ok) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
        await onRefresh();
      } else {
        setSaveError(data.error || "Failed to save settings.");
      }
    } catch {
      setSaveError("Network error while saving settings.");
    } finally {
      setSaving(false);
    }
  };

  const sampleAppsScriptCode = `function doPost(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    var data = JSON.parse(e.postData.contents);
    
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
      return ContentService.createTextOutput(JSON.stringify({ status: "success" })).setMimeType(ContentService.MimeType.JSON);
    } else if (data.action === "new_lead" && data.lead) {
      var l = data.lead;
      sheet.appendRow([l.ID, l.Date, l.Name, l.Email, "", l.Website, l.Services, l.Budget, l.Status, 0, "website", l.Details]);
      return ContentService.createTextOutput(JSON.stringify({ status: "success" })).setMimeType(ContentService.MimeType.JSON);
    }
    return ContentService.createTextOutput(JSON.stringify({ status: "ok" })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ status: "error", error: err.toString() })).setMimeType(ContentService.MimeType.JSON);
  }
}`;

  const copyScript = () => {
    navigator.clipboard.writeText(sampleAppsScriptCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h3 className="text-xl font-bold text-[#faf7f2]">Agency &amp; Integration Settings</h3>
        <p className="text-xs text-[#a8a29e] mt-1">
          Configure Google Sheets sync parameters and agency billing details used across invoices.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Google Sheets Integration Card */}
        <div className="p-6 rounded-3xl bg-[#14110f] border border-[#2e2620] space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#241a13] border border-[#facc15]/30 flex items-center justify-center text-[#facc15]">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-base font-bold text-[#faf7f2]">Google Sheets Webhook Sync</h4>
              <p className="text-xs text-[#a8a29e]">
                Sync website leads and contact forms directly to your Google Sheet in real time.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1.5">
              Google Apps Script Web App URL
            </label>
            <input
              type="url"
              value={formData.googleSheetsWebhookUrl}
              onChange={(e) =>
                setFormData({ ...formData, googleSheetsWebhookUrl: e.target.value })
              }
              placeholder="https://script.google.com/macros/s/AKfycb.../exec"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2] focus:outline-none focus:border-[#facc15]"
            />
          </div>

          <div className="flex items-center gap-3 pt-1">
            <input
              type="checkbox"
              id="autoSync"
              checked={formData.autoSyncToSheets}
              onChange={(e) =>
                setFormData({ ...formData, autoSyncToSheets: e.target.checked })
              }
              className="w-4 h-4 rounded bg-[#1c1815] border-[#2e2620] accent-[#facc15]"
            />
            <label htmlFor="autoSync" className="text-xs text-[#faf7f2] font-mono cursor-pointer">
              Automatically push new contact inquiries to Google Sheet as soon as they arrive
            </label>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={copyScript}
              className="inline-flex items-center gap-1.5 text-xs text-[#facc15] hover:underline font-mono"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCode ? "Google Apps Script Copied!" : "Copy Google Sheets Webhook Script"}</span>
            </button>
          </div>
        </div>

        {/* Agency Payment & Bank Details */}
        <div className="p-6 rounded-3xl bg-[#14110f] border border-[#2e2620] space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#241a13] border border-[#facc15]/30 flex items-center justify-center text-[#facc15]">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-base font-bold text-[#faf7f2]">Billing &amp; Payment Details</h4>
              <p className="text-xs text-[#a8a29e]">
                Default bank account and UPI details displayed on generated invoices and quotations.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1.5">
              UPI ID
            </label>
            <input
              type="text"
              value={formData.upiId}
              onChange={(e) => setFormData({ ...formData, upiId: e.target.value })}
              placeholder="delulogic@icici"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2] focus:outline-none focus:border-[#facc15]"
            />
          </div>

          <div>
            <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1.5">
              Bank Wire Details
            </label>
            <textarea
              rows={2}
              value={formData.bankDetails}
              onChange={(e) => setFormData({ ...formData, bankDetails: e.target.value })}
              placeholder="Bank Name, Account Number, IFSC / SWIFT Code, Beneficiary Name..."
              className="w-full px-3.5 py-2 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2] focus:outline-none focus:border-[#facc15]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1.5">
                Official Agency Email
              </label>
              <input
                type="email"
                value={formData.agencyEmail}
                onChange={(e) => setFormData({ ...formData, agencyEmail: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2] focus:outline-none focus:border-[#facc15]"
              />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase text-[#a8a29e] mb-1.5">
                Official Agency Phone
              </label>
              <input
                type="text"
                value={formData.agencyPhone}
                onChange={(e) => setFormData({ ...formData, agencyPhone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#1c1815] border border-[#2e2620] text-xs text-[#faf7f2] focus:outline-none focus:border-[#facc15]"
              />
            </div>
          </div>
        </div>

        {/* Save button */}
        <div className="flex items-center justify-between gap-3">
          {saveError ? (
            <span className="text-xs text-red-400 font-mono flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4" />
              <span>{saveError}</span>
            </span>
          ) : saveSuccess ? (
            <span className="text-xs text-emerald-400 font-mono flex items-center gap-1.5">
              <Check className="w-4 h-4" />
              <span>Settings saved successfully!</span>
            </span>
          ) : (
            <span />
          )}

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 rounded-full bg-[#facc15] text-[#0c0a09] font-bold text-xs uppercase tracking-wider flex items-center gap-2 hover:bg-[#fef08a] transition-all shadow-md active:scale-95 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? "Saving..." : "Save Configuration"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
