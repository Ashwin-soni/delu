import { NextResponse } from "next/server";
import { isUserAdminAuthenticated } from "@/lib/adminAuth";
import { getDbStore, updateLead } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const authenticated = await isUserAdminAuthenticated(request);
  if (!authenticated) {
    return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const store = await getDbStore();
    const webhookUrl = body.webhookUrl || store.settings.googleSheetsWebhookUrl;

    const leads = store.leads;

    // Format rows for Google Sheets
    const rows = leads.map((lead) => ({
      ID: lead._id,
      Date: new Date(lead.createdAt).toLocaleDateString("en-US"),
      Name: lead.name,
      Email: lead.email,
      Phone: lead.phone || "",
      Website: lead.website || "",
      Services: lead.services.join(", "),
      Budget: lead.budget,
      Status: lead.status.toUpperCase(),
      EstimatedValue: lead.estimatedValue || 0,
      Source: lead.source,
      Notes: lead.notes || "",
    }));

    let remoteSyncSuccess = false;
    let remoteSyncMessage = "Leads formatted successfully.";

    if (webhookUrl && webhookUrl.startsWith("http")) {
      try {
        const res = await fetch(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "sync_leads",
            timestamp: new Date().toISOString(),
            leads: rows,
          }),
        });

        if (res.ok) {
          remoteSyncSuccess = true;
          remoteSyncMessage = "Successfully pushed to your Google Sheet!";
          // Mark all leads as synced
          for (const l of leads) {
            await updateLead(l._id, { syncedToSheets: true });
          }
        } else {
          remoteSyncMessage = `Google Sheet webhook returned status ${res.status}`;
        }
      } catch (webhookErr: unknown) {
        remoteSyncMessage = `Could not reach Google Sheets URL: ${(webhookErr as Error).message}`;
      }
    } else {
      remoteSyncMessage = "No Google Sheets Webhook URL configured. You can copy the generated sheet data or CSV.";
    }

    return NextResponse.json({
      success: true,
      remoteSyncSuccess,
      message: remoteSyncMessage,
      rowCount: rows.length,
      rows,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: `Sync failed: ${(err as Error).message}` },
      { status: 500 }
    );
  }
}
