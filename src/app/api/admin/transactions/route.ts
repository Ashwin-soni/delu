import { NextResponse } from "next/server";
import { isUserAdminAuthenticated } from "@/lib/adminAuth";
import {
  getDbStore,
  saveTransaction,
  updateTransaction,
  deleteTransaction,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const authenticated = await isUserAdminAuthenticated(request);
  if (!authenticated) {
    return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
  }

  try {
    const store = await getDbStore();
    const transactions = store.transactions;
  
    let totalInflow = 0;
    let totalOutflow = 0;
  
    for (const t of transactions) {
      if (t.type === "inflow") {
        totalInflow += Number(t.amount) || 0;
      } else {
        totalOutflow += Number(t.amount) || 0;
      }
    }
  
    const netProfit = totalInflow - totalOutflow;
  
    const pendingInvoices = store.invoices.filter(
      (inv) => inv.type === "invoice" && inv.status !== "paid"
    );
    const pendingReceivables = pendingInvoices.reduce((acc, inv) => acc + (Number(inv.total) || 0), 0);
  
    return NextResponse.json({
      transactions,
      summary: {
        totalInflow,
        totalOutflow,
        netProfit,
        pendingReceivables,
        transactionCount: transactions.length,
      },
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
      type,
      amount,
      currency,
      category,
      title,
      clientOrVendor,
      date,
      paymentMethod,
      referenceInvoiceId,
      notes,
    } = body;

    if (!type || amount === undefined || !title) {
      return NextResponse.json(
        { error: "Type (inflow/outflow), amount, and title are required." },
        { status: 400 }
      );
    }

    const newTransaction = await saveTransaction({
      type,
      amount: Number(amount),
      currency: currency || "INR",
      category: category || (type === "inflow" ? "Client Project Payment" : "Operational Expense"),
      title: String(title).trim(),
      clientOrVendor: clientOrVendor ? String(clientOrVendor).trim() : type === "inflow" ? "Client" : "Vendor",
      date: date || new Date().toISOString().split("T")[0],
      paymentMethod: paymentMethod || "Bank Wire",
      referenceInvoiceId,
      notes: notes ? String(notes) : "",
    });

    return NextResponse.json({ success: true, transaction: newTransaction }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to record transaction" },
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
      return NextResponse.json({ error: "Transaction ID is required" }, { status: 400 });
    }

    if (updates.amount !== undefined) {
      updates.amount = Number(updates.amount);
    }

    const updated = await updateTransaction(id, updates);
    if (!updated) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, transaction: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update transaction" },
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
    return NextResponse.json({ error: "Transaction ID is required" }, { status: 400 });
  }

  try {
    await deleteTransaction(id);
    return NextResponse.json({ success: true, message: "Transaction deleted" });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete transaction" },
      { status: 500 }
    );
  }
}
