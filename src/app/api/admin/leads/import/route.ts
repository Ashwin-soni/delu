import { NextResponse } from "next/server";
import { isUserAdminAuthenticated } from "@/lib/adminAuth";
import { saveLead, Lead } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const authenticated = await isUserAdminAuthenticated(request);
  if (!authenticated) {
    return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const rows = body.rows;

    if (!rows || !Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json(
        { error: "No valid rows found in uploaded sheet data." },
        { status: 400 }
      );
    }

    let importedCount = 0;
    const errors: string[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (typeof row !== "object" || row === null) continue;

      // Smart column matching for different Google Sheet header conventions
      const name =
        row["Name"] ||
        row["name"] ||
        row["Full Name"] ||
        row["Client Name"] ||
        row["Lead Name"] ||
        row["Contact Name"] ||
        "";

      const email =
        row["Email"] ||
        row["email"] ||
        row["Email Address"] ||
        row["Work Email"] ||
        "";

      if (!name && !email) continue; // Skip empty rows

      const phone =
        row["Phone"] ||
        row["phone"] ||
        row["Mobile"] ||
        row["Phone Number"] ||
        row["WhatsApp"] ||
        "";

      const website =
        row["Website"] ||
        row["website"] ||
        row["Brand Link"] ||
        row["Company URL"] ||
        row["URL"] ||
        "";

      const servicesRaw =
        row["Services"] ||
        row["services"] ||
        row["Service"] ||
        row["Requirement"] ||
        "Web Development";

      const services = Array.isArray(servicesRaw)
        ? servicesRaw
        : typeof servicesRaw === "string"
        ? servicesRaw.split(/[,;|]/).map((s: string) => s.trim()).filter(Boolean)
        : ["Web Development"];

      const budget =
        row["Budget"] ||
        row["budget"] ||
        row["Deal Value"] ||
        row["Est. Value"] ||
        "₹50k - ₹1.5 Lakh";

      const details =
        row["Details"] ||
        row["details"] ||
        row["Message"] ||
        row["Description"] ||
        "";

      const rawStatus = (row["Status"] || row["status"] || "new")
        .toString()
        .toLowerCase()
        .trim();

      let status: Lead["status"] = "new";
      if (rawStatus.includes("won") || rawStatus.includes("closed") || rawStatus.includes("client")) {
        status = "won";
      } else if (rawStatus.includes("proposal") || rawStatus.includes("quote")) {
        status = "proposal_sent";
      } else if (rawStatus.includes("discuss") || rawStatus.includes("call") || rawStatus.includes("meeting")) {
        status = "in_discussion";
      } else if (rawStatus.includes("contact")) {
        status = "contacted";
      } else if (rawStatus.includes("lost")) {
        status = "lost";
      }

      const notes =
        row["Notes"] ||
        row["notes"] ||
        row["Comments"] ||
        row["Remarks"] ||
        details ||
        "";

      const estimatedValue =
        Number(
          row["EstimatedValue"] ||
            row["Est. Value (₹)"] ||
            row["Est. Value ($)"] ||
            row["Value"] ||
            row["Amount"]
        ) || 50000;

      try {
        await saveLead({
          name: name || email.split("@")[0],
          email: email || "unknown@client.com",
          phone: String(phone),
          website: String(website),
          services: services.length > 0 ? services : ["Web Development"],
          budget: String(budget),
          details: String(details),
          status,
          estimatedValue,
          source: "google_sheet_import",
          notes: String(notes),
          syncedToSheets: true,
        });
        importedCount++;
      } catch (err: unknown) {
        errors.push(`Row ${i + 1}: ${(err as Error).message}`);
      }
    }

    return NextResponse.json({
      success: true,
      importedCount,
      totalRows: rows.length,
      errors: errors.slice(0, 5),
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: `Import failed: ${(err as Error).message}` },
      { status: 500 }
    );
  }
}
