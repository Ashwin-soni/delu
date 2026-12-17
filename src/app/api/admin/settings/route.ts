import { NextResponse } from "next/server";
import { isUserAdminAuthenticated } from "@/lib/adminAuth";
import { getDbStore, updateSettings } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const authenticated = await isUserAdminAuthenticated(request);
  if (!authenticated) {
    return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
  }

  try {
    const store = await getDbStore();
    return NextResponse.json({
      settings: store.settings,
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
    const updated = await updateSettings(body);
    return NextResponse.json({ success: true, settings: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update settings" },
      { status: 500 }
    );
  }
}
