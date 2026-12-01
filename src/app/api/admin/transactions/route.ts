import { NextResponse } from "next/server";
import { isUserAdminAuthenticated } from "@/lib/adminAuth";
import { getDbStore, saveTransaction, deleteTransaction, Transaction } from "@/lib/db";

export async function GET(request: Request) {
  const authenticated = await isUserAdminAuthenticated(request);
  if (!authenticated) {
    return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
  }

  const store = await getDbStore();
  const transactions = store.transactions;

  // Calculate metrics
  let totalInflow = 0;
  let totalOutflow = 0;

  for (const t of transactions) {
    if (t.type === "inflow") {
      totalInflow += t.amount;
    } else {
      totalOutflow += t.amount;
    }
  }

  const netProfit = totalInflow - totalOutflow;

  // Pending receivables from unpaid invoices
  const pendingInvoices = store.invoices.filter((inv) => inv.type === "invoice" && inv.status !== "paid");
  const pendingReceivables = pendingInvoices.reduce((acc, inv) => acc + inv.total, 0);

  return NextResponse.json({
    transactions,
    summary: {
      totalInflow,
      totalOutflow,
      netProfit,
      pendingReceivables,
      transactionCount: transactions.length,
    },
  });
}

export async function POST(request: Request) {
  const authenticated = await isUserAdminAuthenticated(request);
  if (!authenticated) {
    return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { type, amount, currency, category, title, clientOrVendor, date, paymentMethod, referenceInvoiceId, notes } = body;

    if (!type || !amount || !title) {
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
      title,
      clientOrVendor: clientOrVendor || (type === "inflow" ? "Client" : "Vendor"),
      date: date || new Date().toISOString().split("T")[0],
      paymentMethod: paymentMethod || "Bank Wire",
      referenceInvoiceId,
      notes: notes || "",
    });

    return NextResponse.json({ success: true, transaction: newTransaction }, { status: 201 });
  } catch (err: unknown) {
    return NextResponse.json({ error: "Failed to record transaction" }, { status: 500 });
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

  await deleteTransaction(id);
  return NextResponse.json({ success: true, message: "Transaction deleted" });
}
