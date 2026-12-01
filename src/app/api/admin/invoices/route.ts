import { NextResponse } from "next/server";
import { isUserAdminAuthenticated } from "@/lib/adminAuth";
import { getDbStore, saveInvoice, updateInvoice, deleteInvoice, saveTransaction, Invoice } from "@/lib/db";

export async function GET(request: Request) {
  const authenticated = await isUserAdminAuthenticated(request);
  if (!authenticated) {
    return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
  }

  const store = await getDbStore();
  return NextResponse.json({ invoices: store.invoices });
}

export async function POST(request: Request) {
  const authenticated = await isUserAdminAuthenticated(request);
  if (!authenticated) {
    return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const {
      invoiceNumber,
      type,
      clientId,
      clientName,
      clientEmail,
      clientBrand,
      issueDate,
      dueDate,
      items,
      subtotal,
      taxPercent,
      taxAmount,
      discount,
      total,
      currency,
      status,
      paymentInstructions,
      notes,
    } = body;

    if (!clientName || !clientEmail || !items || !Array.isArray(items)) {
      return NextResponse.json(
        { error: "Client name, email, and at least one item are required." },
        { status: 400 }
      );
    }

    const calculatedSubtotal = items.reduce((acc: number, item: { amount: number }) => acc + (item.amount || 0), 0);
    const calculatedTax = ((calculatedSubtotal - (discount || 0)) * (taxPercent || 0)) / 100;
    const calculatedTotal = calculatedSubtotal - (discount || 0) + calculatedTax;

    const newInvoice = await saveInvoice({
      invoiceNumber:
        invoiceNumber ||
        `DL-${type === "quotation" ? "QT" : "INV"}-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      type: type || "invoice",
      clientId,
      clientName,
      clientEmail,
      clientBrand: clientBrand || clientName,
      issueDate: issueDate || new Date().toISOString().split("T")[0],
      dueDate: dueDate || new Date(Date.now() + 86400000 * 14).toISOString().split("T")[0],
      items,
      subtotal: subtotal ?? calculatedSubtotal,
      taxPercent: taxPercent || 0,
      taxAmount: taxAmount ?? calculatedTax,
      discount: discount || 0,
      total: total ?? calculatedTotal,
      currency: currency || "INR",
      status: status || "draft",
      paymentInstructions: paymentInstructions || "Wire transfer to Delulogic Business Account / UPI: delulogic@icici",
      notes: notes || "",
    });

    // If created as paid directly, automatically record into cash flow
    if (newInvoice.type === "invoice" && newInvoice.status === "paid") {
      await saveTransaction({
        type: "inflow",
        amount: newInvoice.total,
        currency: newInvoice.currency,
        category: "Client Project Payment",
        title: `Payment for ${newInvoice.invoiceNumber}`,
        clientOrVendor: newInvoice.clientBrand || newInvoice.clientName,
        date: newInvoice.issueDate,
        paymentMethod: "Bank Wire",
        referenceInvoiceId: newInvoice.invoiceNumber,
        notes: `Auto-recorded upon invoice creation: ${newInvoice.notes || ""}`,
      });
    }

    return NextResponse.json({ success: true, invoice: newInvoice }, { status: 201 });
  } catch (err: unknown) {
    return NextResponse.json({ error: "Failed to create invoice" }, { status: 500 });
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
      return NextResponse.json({ error: "Invoice ID is required" }, { status: 400 });
    }

    const updated = await updateInvoice(id, updates);
    if (!updated) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    // If marked as paid, automatically log into Cash Flow
    if (updates.status === "paid" && updated.type === "invoice") {
      await saveTransaction({
        type: "inflow",
        amount: updated.total,
        currency: updated.currency,
        category: "Client Project Payment",
        title: `Payment received for ${updated.invoiceNumber}`,
        clientOrVendor: updated.clientBrand || updated.clientName,
        date: new Date().toISOString().split("T")[0],
        paymentMethod: "Bank Wire",
        referenceInvoiceId: updated.invoiceNumber,
        notes: `Recorded automatically on status change to Paid`,
      });
    }

    return NextResponse.json({ success: true, invoice: updated });
  } catch (err: unknown) {
    return NextResponse.json({ error: "Failed to update invoice" }, { status: 500 });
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
    return NextResponse.json({ error: "Invoice ID is required" }, { status: 400 });
  }

  await deleteInvoice(id);
  return NextResponse.json({ success: true, message: "Invoice deleted" });
}
