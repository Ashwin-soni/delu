import { NextResponse } from "next/server";
import { isUserAdminAuthenticated } from "@/lib/adminAuth";
import { getDbStore, saveClient, updateClient, deleteClient, updateLead } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const authenticated = await isUserAdminAuthenticated(request);
  if (!authenticated) {
    return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
  }

  try {
    const store = await getDbStore();
    return NextResponse.json({
      clients: store.clients,
      storageMode: store.storageMode,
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
    const {
      name,
      brand,
      email,
      phone,
      services,
      contractValue,
      retainerMonthly,
      leadDeveloper,
      startDate,
      deadline,
      status,
      progress,
      notes,
      links,
      leadId,
    } = body;

    if (!name || !brand || !email) {
      return NextResponse.json(
        { error: "Client Name, Brand, and Email are required." },
        { status: 400 }
      );
    }

    const newClient = await saveClient({
      name: String(name).trim(),
      brand: String(brand).trim(),
      email: String(email).trim(),
      phone: phone ? String(phone).trim() : "",
      services: Array.isArray(services) && services.length > 0 ? services : ["Web Development"],
      contractValue: Number(contractValue) || 0,
      retainerMonthly: Number(retainerMonthly) || 0,
      leadDeveloper: leadDeveloper || "Both",
      startDate: startDate || new Date().toISOString().split("T")[0],
      deadline: deadline || "",
      status: status || "active",
      progress: typeof progress === "number" ? progress : 10,
      notes: notes ? String(notes) : "",
      links: links || {},
    });

    // If converted from a lead, update the lead status to "won"
    if (leadId) {
      await updateLead(leadId, { status: "won", notes: `Converted to active client: ${brand}` }).catch(() => {});
    }

    return NextResponse.json({ success: true, client: newClient }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create client" },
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
      return NextResponse.json({ error: "Client ID is required" }, { status: 400 });
    }

    const updated = await updateClient(id, updates);
    if (!updated) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, client: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update client" },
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
    return NextResponse.json({ error: "Client ID is required" }, { status: 400 });
  }

  try {
    await deleteClient(id);
    return NextResponse.json({ success: true, message: "Client deleted" });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete client" },
      { status: 500 }
    );
  }
}
