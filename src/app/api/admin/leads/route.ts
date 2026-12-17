import { NextResponse } from "next/server";
import { isUserAdminAuthenticated } from "@/lib/adminAuth";
import { getDbStore, saveLead, updateLead, deleteLead } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const authenticated = await isUserAdminAuthenticated(request);
  if (!authenticated) {
    return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
  }

  try {
    const store = await getDbStore();
    return NextResponse.json({
      leads: store.leads,
      storageMode: store.storageMode,
      dbError: store.dbError,
    });
  } catch (err) {
    console.error("CRM database read failed:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unable to load CRM data. Check MongoDB Atlas connection." },
      { status: 503 }
    );
  }
}

export async function POST(request: Request) {
  const authenticated = await isUserAdminAuthenticated(request);
  if (!authenticated) {
    return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { name, email, phone, website, services, budget, details, status, estimatedValue, source, notes } = body;

    if (!name || !email) {
      return NextResponse.json({ error: "Name and email are required" }, { status: 400 });
    }

    const newLead = await saveLead({
      name: String(name).trim(),
      email: String(email).trim(),
      phone: phone ? String(phone).trim() : "",
      website: website ? String(website).trim() : "",
      services: Array.isArray(services) && services.length > 0 ? services : ["Web Development"],
      budget: budget || "₹50k - ₹1.5 Lakh",
      details: details ? String(details) : "",
      status: status || "new",
      estimatedValue: Number(estimatedValue) || 0,
      source: source || "manual",
      notes: notes ? String(notes) : "",
      syncedToSheets: false,
    });

    return NextResponse.json({ success: true, lead: newLead }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create lead" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const authenticated = await isUserAdminAuthenticated(request);
  if (!authenticated) {
    return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json({ error: "Lead ID is required" }, { status: 400 });
    }

    const updated = await updateLead(id, updates);
    if (!updated) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, lead: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update lead" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const authenticated = await isUserAdminAuthenticated(request);
  if (!authenticated) {
    return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "Lead ID is required" }, { status: 400 });
  }

  try {
    await deleteLead(id);
    return NextResponse.json({ success: true, message: "Lead deleted" });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete lead" },
      { status: 500 }
    );
  }
}
