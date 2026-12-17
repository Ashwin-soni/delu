import getMongoClientPromise from "@/lib/mongodb";

const servicesList = [
  "Web Development",
  "Meta Ads (IG & FB)",
  "Google Ads (Search & PMax)",
  "Social Media Strategy",
  "Full Growth Suite (Web + Ads)",
] as const;

const budgetOptions = [
  "Under ₹50,000",
  "₹50k - ₹1.5 Lakh",
  "₹1.5L - ₹5 Lakh",
  "₹5 Lakh+",
  "Under $3,000",
  "$3k - $7k",
  "$7k - $15k",
  "$15k+",
] as const;

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Please submit valid form data." }, { status: 400 });
  }

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return Response.json({ error: "Please submit valid form data." }, { status: 400 });
  }

  const data = body as Record<string, unknown>;
  const name = typeof data.name === "string" ? data.name.trim() : "";
  const email = typeof data.email === "string" ? data.email.trim() : "";
  const website = typeof data.website === "string" ? data.website.trim() : "";
  const details = typeof data.details === "string" ? data.details.trim() : "";
  const services = data.services;
  const budget = data.budget;

  if (!name || name.length > 100) {
    return Response.json({ error: "Enter a name of 1 to 100 characters." }, { status: 400 });
  }

  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return Response.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  if (
    !Array.isArray(services) ||
    services.length === 0 ||
    services.length > servicesList.length ||
    !services.every(
      (service: unknown) =>
        typeof service === "string" &&
        servicesList.some((allowedService) => allowedService === service),
    )
  ) {
    return Response.json({ error: "Select at least one valid service." }, { status: 400 });
  }

  if (
    typeof budget !== "string" ||
    !budgetOptions.some((allowedBudget) => allowedBudget === budget)
  ) {
    return Response.json({ error: "Select a valid budget." }, { status: 400 });
  }

  if (website.length > 2048 || details.length > 5000) {
    return Response.json(
      { error: "The website or project description is too long." },
      { status: 400 },
    );
  }

  try {
    try {
      const client = await getMongoClientPromise();
      const database = client.db(process.env.MONGODB_DB || "delulogic");

      await database.collection("contact_inquiries").insertOne({
        name,
        email,
        services,
        budget,
        website,
        details,
        createdAt: new Date(),
      });
    } catch (dbErr) {
      console.warn("MongoDB direct insert skipped or failed:", dbErr);
    }

    // Save as unified lead in Delulogic Management System
    try {
      const { saveLead, getDbStore } = await import("@/lib/db");
      const newLead = await saveLead({
        name,
        email,
        website,
        services,
        budget,
        details,
        status: "new",
        source: "website",
        estimatedValue:
          budget === "₹5 Lakh+" || budget === "$15k+"
            ? 500000
            : budget === "₹1.5L - ₹5 Lakh" || budget === "$7k - $15k"
            ? 250000
            : budget === "₹50k - ₹1.5 Lakh" || budget === "$3k - $7k"
            ? 100000
            : 35000,
        syncedToSheets: false,
      });

      // Auto-sync to Google Sheets if configured
      const store = await getDbStore();
      if (store.settings.autoSyncToSheets && store.settings.googleSheetsWebhookUrl) {
        try {
          const sheetRes = await fetch(store.settings.googleSheetsWebhookUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: AbortSignal.timeout(4000),
            body: JSON.stringify({
              action: "new_lead",
              timestamp: new Date().toISOString(),
              lead: {
                ID: newLead._id,
                Date: new Date().toLocaleDateString("en-IN"),
                Name: name,
                Email: email,
                Website: website,
                Services: services.join(", "),
                Budget: budget,
                Details: details,
                Status: "NEW",
              },
            }),
          });
          if (sheetRes.ok) {
            const { updateLead } = await import("@/lib/db");
            await updateLead(newLead._id, { syncedToSheets: true });
          }
        } catch (err) {
          console.warn("Google Sheet auto-sync error:", err);
        }
      }
    } catch (leadErr) {
      console.warn("Lead store insert error:", leadErr);
    }

    return Response.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error("Failed to save contact inquiry:", error);
    return Response.json(
      { error: "We couldn't submit your inquiry right now. Please try again." },
      { status: 500 },
    );
  }
}
