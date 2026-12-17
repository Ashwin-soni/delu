import fs from "node:fs";
import path from "node:path";
import { ObjectId } from "mongodb";
import getMongoClientPromise from "./mongodb";

const DATA_DIR = process.env.VERCEL
  ? path.join("/tmp", "delulogic_data")
  : path.join(process.cwd(), ".data");
const STORE_PATH = path.join(DATA_DIR, "delulogic_store.json");

export interface Lead {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  website?: string;
  services: string[];
  budget: string;
  details?: string;
  status: "new" | "contacted" | "in_discussion" | "proposal_sent" | "won" | "lost";
  estimatedValue?: number;
  source: string;
  notes?: string;
  syncedToSheets?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Client {
  _id: string;
  name: string;
  brand: string;
  email: string;
  phone?: string;
  services: string[];
  contractValue: number;
  retainerMonthly?: number;
  leadDeveloper: "Ashwin Soni" | "Anirudh Soni" | "Both";
  startDate: string;
  deadline?: string;
  status: "active" | "in_development" | "ads_live" | "review" | "completed" | "paused";
  progress: number;
  notes?: string;
  links?: {
    drive?: string;
    figma?: string;
    liveSite?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

export interface Invoice {
  _id: string;
  invoiceNumber: string;
  type: "invoice" | "quotation";
  clientId?: string;
  clientName: string;
  clientEmail: string;
  clientBrand?: string;
  issueDate: string;
  dueDate: string;
  items: InvoiceItem[];
  subtotal: number;
  taxPercent: number;
  taxAmount: number;
  discount: number;
  total: number;
  currency: "USD" | "INR";
  status: "draft" | "sent" | "paid" | "accepted" | "overdue";
  paymentInstructions?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  _id: string;
  type: "inflow" | "outflow";
  amount: number;
  currency: "USD" | "INR";
  category: string;
  title: string;
  clientOrVendor: string;
  date: string;
  paymentMethod: "UPI" | "Bank Wire" | "Stripe" | "PayPal" | "Cash" | "Card";
  referenceInvoiceId?: string;
  notes?: string;
  createdAt: string;
}

export interface AgencySettings {
  googleSheetsWebhookUrl: string;
  autoSyncToSheets: boolean;
  agencyEmail: string;
  agencyPhone: string;
  bankDetails: string;
  upiId: string;
  updatedAt: string;
}

interface DelulogicStore {
  leads: Lead[];
  clients: Client[];
  invoices: Invoice[];
  transactions: Transaction[];
  settings: AgencySettings;
}

export interface DbStoreResult extends DelulogicStore {
  storageMode: "mongodb" | "local";
  dbError?: string;
}

const DEFAULT_STORE: DelulogicStore = {
  leads: [
    {
      _id: "lead_1",
      name: "Rohan Verma",
      email: "rohan@hyperiongear.com",
      phone: "+91 98765 43210",
      website: "https://hyperiongear.com",
      services: ["Web Development", "Meta Ads (IG & FB)"],
      budget: "₹1.5L - ₹5 Lakh",
      details: "Need a Next.js 3D store and want to run ₹2,50,000/mo in Meta Ads to scale across India & globally.",
      status: "in_discussion",
      estimatedValue: 250000,
      source: "website",
      notes: "Met on Google Meet with Ashwin & Anirudh. Very excited about Three.js interactive previews.",
      syncedToSheets: true,
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      updatedAt: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      _id: "lead_2",
      name: "Sarah Jenkins",
      email: "sarah@luminahealth.io",
      phone: "+91 98111 22334",
      website: "https://luminahealth.io",
      services: ["Google Ads (Search & PMax)", "Full Growth Suite (Web + Ads)"],
      budget: "₹5 Lakh+",
      details: "B2B SaaS seeking Google search intent capture and interactive demo web app.",
      status: "proposal_sent",
      estimatedValue: 550000,
      source: "website",
      notes: "Sent proposal DL-QT-2026-002. Follow up on Thursday.",
      syncedToSheets: false,
      createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
      updatedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    {
      _id: "lead_3",
      name: "Kabir Sharma",
      email: "kabir@elevateclub.in",
      phone: "+91 99887 76655",
      website: "https://elevateclub.in",
      services: ["Social Media Strategy", "Meta Ads (IG & FB)"],
      budget: "₹50k - ₹1.5 Lakh",
      details: "Gen Z streetwear brand wanting viral Instagram Reels and targeted catalog ads.",
      status: "new",
      estimatedValue: 95000,
      source: "website",
      notes: "Newly received inquiry from website contact form.",
      syncedToSheets: false,
      createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
      updatedAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    },
  ],
  clients: [
    {
      _id: "client_1",
      name: "Marcus Vance",
      brand: "Zenith Gear Co.",
      email: "marcus@zenithgear.co",
      phone: "+91 98200 11223",
      services: ["Web Development", "Meta Ads (IG & FB)"],
      contractValue: 350000,
      retainerMonthly: 75000,
      leadDeveloper: "Both",
      startDate: "2026-10-15",
      deadline: "2026-12-20",
      status: "ads_live",
      progress: 85,
      notes: "Next.js store launched. Scaling Meta ads from ₹15,000/day to ₹40,000/day at 4.6x ROAS.",
      links: {
        liveSite: "https://zenithgear.co",
        drive: "https://drive.google.com",
      },
      createdAt: "2026-10-15T10:00:00.000Z",
      updatedAt: new Date().toISOString(),
    },
    {
      _id: "client_2",
      name: "Elena Rostova",
      brand: "Chrono Cloud Systems",
      email: "elena@chronocloud.com",
      phone: "+91 98450 66778",
      services: ["Full-Stack Web Dev", "Google Ads (Search & PMax)"],
      contractValue: 480000,
      retainerMonthly: 90000,
      leadDeveloper: "Ashwin Soni",
      startDate: "2026-11-01",
      deadline: "2027-01-15",
      status: "in_development",
      progress: 60,
      notes: "SaaS dashboard frontend in progress. Google PMax campaign strategy drafted.",
      links: {
        figma: "https://figma.com",
      },
      createdAt: "2026-11-01T10:00:00.000Z",
      updatedAt: new Date().toISOString(),
    },
  ],
  invoices: [
    {
      _id: "inv_1",
      invoiceNumber: "DL-INV-2026-001",
      type: "invoice",
      clientId: "client_1",
      clientName: "Marcus Vance",
      clientEmail: "marcus@zenithgear.co",
      clientBrand: "Zenith Gear Co.",
      issueDate: "2026-11-15",
      dueDate: "2026-11-25",
      items: [
        {
          id: "item_1",
          description: "Next.js 15 High-Speed Storefront Development (Phase 1)",
          quantity: 1,
          rate: 200000,
          amount: 200000,
        },
        {
          id: "item_2",
          description: "Meta Ads Launch & CAPI Tracking Setup",
          quantity: 1,
          rate: 75000,
          amount: 75000,
        },
      ],
      subtotal: 275000,
      taxPercent: 0,
      taxAmount: 0,
      discount: 0,
      total: 275000,
      currency: "INR",
      status: "paid",
      paymentInstructions: "Wire transfer to Delulogic Business Account / UPI: delulogic@icici",
      notes: "Thank you for scaling with Delulogic! Milestone 1 completed.",
      createdAt: "2026-11-15T12:00:00.000Z",
      updatedAt: "2026-11-20T15:30:00.000Z",
    },
    {
      _id: "inv_2",
      invoiceNumber: "DL-QT-2026-002",
      type: "quotation",
      clientName: "Sarah Jenkins",
      clientEmail: "sarah@luminahealth.io",
      clientBrand: "Lumina Health",
      issueDate: "2026-11-28",
      dueDate: "2026-12-15",
      items: [
        {
          id: "item_1",
          description: "Interactive 3D Web Application (Next.js + Three.js)",
          quantity: 1,
          rate: 300000,
          amount: 300000,
        },
        {
          id: "item_2",
          description: "Google Ads Search Intent & PMax Domination (Month 1)",
          quantity: 1,
          rate: 150000,
          amount: 150000,
        },
        {
          id: "item_3",
          description: "Server-side GA4 & Event Funnel Engineering",
          quantity: 1,
          rate: 100000,
          amount: 100000,
        },
      ],
      subtotal: 550000,
      taxPercent: 0,
      taxAmount: 0,
      discount: 25000,
      total: 525000,
      currency: "INR",
      status: "sent",
      paymentInstructions: "50% upfront deposit on contract signature, 50% on final launch.",
      notes: "Valid for 30 days from issue date.",
      createdAt: "2026-11-28T10:00:00.000Z",
      updatedAt: "2026-11-28T10:00:00.000Z",
    },
  ],
  transactions: [
    {
      _id: "tx_1",
      type: "inflow",
      amount: 275000,
      currency: "INR",
      category: "Client Project Payment",
      title: "Zenith Gear Co. - Phase 1 Milestone",
      clientOrVendor: "Zenith Gear Co.",
      date: "2026-11-20",
      paymentMethod: "Bank Wire",
      referenceInvoiceId: "DL-INV-2026-001",
      notes: "Paid in full for Invoice DL-INV-2026-001.",
      createdAt: "2026-11-20T16:00:00.000Z",
    },
    {
      _id: "tx_2",
      type: "outflow",
      amount: 12000,
      currency: "INR",
      category: "Software Licenses",
      title: "Cursor IDE, Figma & GitHub Team Subscriptions",
      clientOrVendor: "Tools & Subscriptions",
      date: "2026-11-22",
      paymentMethod: "Card",
      notes: "Monthly team tooling stack for Ashwin & Anirudh.",
      createdAt: "2026-11-22T08:00:00.000Z",
    },
    {
      _id: "tx_3",
      type: "outflow",
      amount: 6500,
      currency: "INR",
      category: "Hosting & Cloud",
      title: "Vercel Pro & AWS CloudFront Assets",
      clientOrVendor: "Vercel Inc",
      date: "2026-11-25",
      paymentMethod: "Card",
      notes: "Edge network and image optimization.",
      createdAt: "2026-11-25T09:30:00.000Z",
    },
    {
      _id: "tx_4",
      type: "inflow",
      amount: 75000,
      currency: "INR",
      category: "Monthly Retainer",
      title: "Zenith Gear - December Meta Ads Retainer",
      clientOrVendor: "Zenith Gear Co.",
      date: "2026-11-30",
      paymentMethod: "UPI",
      notes: "Monthly management fee for ad campaigns.",
      createdAt: "2026-11-30T14:00:00.000Z",
    },
  ],
  settings: {
    googleSheetsWebhookUrl: "",
    autoSyncToSheets: true,
    agencyEmail: "hello@delulogic.com",
    agencyPhone: "+91 98765 43210",
    bankDetails: "HDFC Bank | A/C: 50200088991122 | IFSC: HDFC0001234",
    upiId: "delulogic@icici",
    updatedAt: new Date().toISOString(),
  },
};

function readLocalStore(): DelulogicStore {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      fs.writeFileSync(STORE_PATH, JSON.stringify(DEFAULT_STORE, null, 2), "utf8");
      return structuredClone(DEFAULT_STORE);
    }
    const raw = fs.readFileSync(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return {
      leads: Array.isArray(parsed.leads) ? parsed.leads : [],
      clients: Array.isArray(parsed.clients) ? parsed.clients : [],
      invoices: Array.isArray(parsed.invoices) ? parsed.invoices : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      settings: parsed.settings ? { ...DEFAULT_STORE.settings, ...parsed.settings } : DEFAULT_STORE.settings,
    };
  } catch (err) {
    console.error("Local store read error:", err);
    return structuredClone(DEFAULT_STORE);
  }
}

function writeLocalStore(store: DelulogicStore): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), "utf8");
  } catch (err) {
    console.error("Local store write error:", err);
  }
}

function buildIdFilter(id: string): Record<string, unknown> {
  if (ObjectId.isValid(id) && String(new ObjectId(id)) === id) {
    return { $or: [{ _id: id }, { _id: new ObjectId(id) }] };
  }
  return { _id: id };
}

function normalizeDoc<T extends { _id: unknown }>(doc: T): Omit<T, "_id"> & { _id: string } {
  return {
    ...doc,
    _id: String(doc._id),
  };
}

async function getMongoDb() {
  const client = await getMongoClientPromise();
  return client.db(process.env.MONGODB_DB || "delulogic");
}

// Seed MongoDB ONCE if database has never been initialized (meta flag prevents deleted items from returning)
async function ensureMongoSeeded(db: Awaited<ReturnType<typeof getMongoDb>>) {
  const metaDoc = await db.collection("settings").findOne({ _id: "agency_meta" as unknown as object });
  if (metaDoc?.seeded) return;

  const [leadCount, clientCount, invoiceCount, txCount] = await Promise.all([
    db.collection("leads").countDocuments(),
    db.collection("clients").countDocuments(),
    db.collection("invoices").countDocuments(),
    db.collection("transactions").countDocuments(),
  ]);

  if (leadCount === 0 && clientCount === 0 && invoiceCount === 0 && txCount === 0) {
    if (DEFAULT_STORE.leads.length > 0) {
      await db.collection("leads").insertMany(DEFAULT_STORE.leads as unknown as object[]);
    }
    if (DEFAULT_STORE.clients.length > 0) {
      await db.collection("clients").insertMany(DEFAULT_STORE.clients as unknown as object[]);
    }
    if (DEFAULT_STORE.invoices.length > 0) {
      await db.collection("invoices").insertMany(DEFAULT_STORE.invoices as unknown as object[]);
    }
    if (DEFAULT_STORE.transactions.length > 0) {
      await db.collection("transactions").insertMany(DEFAULT_STORE.transactions as unknown as object[]);
    }
    await db.collection("settings").updateOne(
      { _id: "agency_settings" as unknown as object },
      { $setOnInsert: DEFAULT_STORE.settings },
      { upsert: true }
    );
  }

  await db.collection("settings").updateOne(
    { _id: "agency_meta" as unknown as object },
    { $set: { seeded: true, seededAt: new Date().toISOString() } },
    { upsert: true }
  );
}

// Database helper: MongoDB is single source of truth when connected; never resets deleted collections
export async function getDbStore(): Promise<DbStoreResult> {
  try {
    const db = await getMongoDb();
    await ensureMongoSeeded(db);

    const [leadsRaw, clientsRaw, invoicesRaw, transactionsRaw, settingsDoc, inquiriesRaw] =
      await Promise.all([
        db.collection("leads").find().sort({ createdAt: -1 }).toArray(),
        db.collection("clients").find().sort({ createdAt: -1 }).toArray(),
        db.collection("invoices").find().sort({ createdAt: -1 }).toArray(),
        db.collection("transactions").find().sort({ date: -1, createdAt: -1 }).toArray(),
        db.collection("settings").findOne({ _id: "agency_settings" as unknown as object }),
        db.collection("contact_inquiries").find().sort({ createdAt: -1 }).toArray(),
      ]);

    const leads = leadsRaw.map((l) => normalizeDoc(l)) as unknown as Lead[];

    // Migrate any contact_inquiries not yet in `leads` into the `leads` collection so edits/deletes persist!
    const existingEmails = new Set(leads.map((l) => l.email.toLowerCase()));
    const existingInquiryIds = new Set(leads.map((l) => l._id));

    for (const inq of inquiriesRaw as unknown as Array<{
      _id: unknown;
      name: string;
      email: string;
      services?: string[];
      budget?: string;
      website?: string;
      details?: string;
      createdAt: Date | string;
    }>) {
      const inqLeadId = `inq_${String(inq._id)}`;
      if (inq.email && !existingEmails.has(inq.email.toLowerCase()) && !existingInquiryIds.has(inqLeadId)) {
        const createdIso = inq.createdAt ? new Date(inq.createdAt).toISOString() : new Date().toISOString();
        const migratedLead: Lead = {
          _id: inqLeadId,
          name: inq.name || "Inquiry Lead",
          email: inq.email,
          phone: "",
          website: inq.website || "",
          services: inq.services || ["Web Development"],
          budget: inq.budget || "₹50k - ₹1.5 Lakh",
          details: inq.details || "",
          status: "new",
          estimatedValue:
            inq.budget === "₹5 Lakh+" || inq.budget === "$15k+"
              ? 500000
              : inq.budget === "₹1.5L - ₹5 Lakh" || inq.budget === "$7k - $15k"
              ? 250000
              : 100000,
          source: "website",
          syncedToSheets: false,
          createdAt: createdIso,
          updatedAt: createdIso,
        };
        await db.collection("leads").updateOne(
          { _id: inqLeadId as unknown as object },
          { $setOnInsert: migratedLead },
          { upsert: true }
        );
        leads.unshift(migratedLead);
        existingEmails.add(inq.email.toLowerCase());
        existingInquiryIds.add(inqLeadId);
      }
    }

    const cleanSettings: AgencySettings = settingsDoc
      ? {
          googleSheetsWebhookUrl: settingsDoc.googleSheetsWebhookUrl ?? "",
          autoSyncToSheets: settingsDoc.autoSyncToSheets ?? true,
          agencyEmail: settingsDoc.agencyEmail ?? DEFAULT_STORE.settings.agencyEmail,
          agencyPhone: settingsDoc.agencyPhone ?? DEFAULT_STORE.settings.agencyPhone,
          bankDetails: settingsDoc.bankDetails ?? DEFAULT_STORE.settings.bankDetails,
          upiId: settingsDoc.upiId ?? DEFAULT_STORE.settings.upiId,
          updatedAt: settingsDoc.updatedAt ?? new Date().toISOString(),
        }
      : DEFAULT_STORE.settings;

    return {
      leads,
      clients: clientsRaw.map((c) => normalizeDoc(c)) as unknown as Client[],
      invoices: invoicesRaw.map((i) => normalizeDoc(i)) as unknown as Invoice[],
      transactions: transactionsRaw.map((t) => normalizeDoc(t)) as unknown as Transaction[],
      settings: cleanSettings,
      storageMode: "mongodb",
    };
  } catch (err) {
    const dbError = err instanceof Error ? err.message : "Database connection error";
    console.warn("MongoDB unavailable, using local fallback store:", dbError);
    const local = readLocalStore();
    return {
      ...local,
      storageMode: "local",
      dbError,
    };
  }
}

export async function saveLead(
  leadData: Omit<Lead, "_id" | "createdAt" | "updatedAt"> & { _id?: string }
): Promise<Lead> {
  const now = new Date().toISOString();
  const lead: Lead = {
    ...leadData,
    _id: leadData._id || `lead_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    createdAt: now,
    updatedAt: now,
  };

  try {
    const db = await getMongoDb();
    await ensureMongoSeeded(db);
    await db.collection("leads").updateOne(
      { _id: lead._id as unknown as object },
      { $set: lead },
      { upsert: true }
    );
    return lead;
  } catch (err) {
    if (process.env.VERCEL) {
      throw new Error(`Live database error: ${err instanceof Error ? err.message : "MongoDB unreachable"}`);
    }
    const store = readLocalStore();
    const index = store.leads.findIndex((l) => l._id === lead._id);
    if (index >= 0) {
      store.leads[index] = { ...store.leads[index], ...lead, updatedAt: now };
    } else {
      store.leads.unshift(lead);
    }
    writeLocalStore(store);
    return lead;
  }
}

export async function updateLead(id: string, updates: Partial<Lead>): Promise<Lead | null> {
  const now = new Date().toISOString();
  const { _id: _ignoredId, ...safeUpdates } = updates as Partial<Lead> & { _id?: string };

  try {
    const db = await getMongoDb();
    await ensureMongoSeeded(db);
    const updatedDoc = await db.collection("leads").findOneAndUpdate(
      buildIdFilter(id) as object,
      { $set: { ...safeUpdates, updatedAt: now } },
      { returnDocument: "after" }
    );
    if (updatedDoc) {
      return normalizeDoc(updatedDoc) as unknown as Lead;
    }
    return null;
  } catch (err) {
    if (process.env.VERCEL) {
      throw new Error(`Live database error: ${err instanceof Error ? err.message : "MongoDB unreachable"}`);
    }
    const store = readLocalStore();
    const index = store.leads.findIndex((l) => l._id === id);
    if (index >= 0) {
      store.leads[index] = { ...store.leads[index], ...safeUpdates, updatedAt: now };
      writeLocalStore(store);
      return store.leads[index];
    }
    return null;
  }
}

export async function deleteLead(id: string): Promise<boolean> {
  try {
    const db = await getMongoDb();
    await ensureMongoSeeded(db);
    await db.collection("leads").deleteOne(buildIdFilter(id) as object);
    // If lead originated from contact_inquiries (`inq_<objectId>`), delete or mark so it doesn't re-import
    if (id.startsWith("inq_")) {
      const rawInqId = id.replace(/^inq_/, "");
      await db.collection("contact_inquiries").deleteOne(buildIdFilter(rawInqId) as object);
    }
    return true;
  } catch (err) {
    if (process.env.VERCEL) {
      throw new Error(`Live database error: ${err instanceof Error ? err.message : "MongoDB unreachable"}`);
    }
    const store = readLocalStore();
    store.leads = store.leads.filter((l) => l._id !== id);
    writeLocalStore(store);
    return true;
  }
}

export async function saveClient(
  clientData: Omit<Client, "_id" | "createdAt" | "updatedAt"> & { _id?: string }
): Promise<Client> {
  const now = new Date().toISOString();
  const newClient: Client = {
    ...clientData,
    _id: clientData._id || `client_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    createdAt: now,
    updatedAt: now,
  };

  try {
    const db = await getMongoDb();
    await ensureMongoSeeded(db);
    await db.collection("clients").updateOne(
      { _id: newClient._id as unknown as object },
      { $set: newClient },
      { upsert: true }
    );
    return newClient;
  } catch (err) {
    if (process.env.VERCEL) {
      throw new Error(`Live database error: ${err instanceof Error ? err.message : "MongoDB unreachable"}`);
    }
    const store = readLocalStore();
    const idx = store.clients.findIndex((c) => c._id === newClient._id);
    if (idx >= 0) {
      store.clients[idx] = { ...store.clients[idx], ...newClient, updatedAt: now };
    } else {
      store.clients.unshift(newClient);
    }
    writeLocalStore(store);
    return newClient;
  }
}

export async function updateClient(id: string, updates: Partial<Client>): Promise<Client | null> {
  const now = new Date().toISOString();
  const { _id: _ignoredId, ...safeUpdates } = updates as Partial<Client> & { _id?: string };

  try {
    const db = await getMongoDb();
    await ensureMongoSeeded(db);
    const updatedDoc = await db.collection("clients").findOneAndUpdate(
      buildIdFilter(id) as object,
      { $set: { ...safeUpdates, updatedAt: now } },
      { returnDocument: "after" }
    );
    if (updatedDoc) {
      return normalizeDoc(updatedDoc) as unknown as Client;
    }
    return null;
  } catch (err) {
    if (process.env.VERCEL) {
      throw new Error(`Live database error: ${err instanceof Error ? err.message : "MongoDB unreachable"}`);
    }
    const store = readLocalStore();
    const idx = store.clients.findIndex((c) => c._id === id);
    if (idx >= 0) {
      store.clients[idx] = { ...store.clients[idx], ...safeUpdates, updatedAt: now };
      writeLocalStore(store);
      return store.clients[idx];
    }
    return null;
  }
}

export async function deleteClient(id: string): Promise<boolean> {
  try {
    const db = await getMongoDb();
    await ensureMongoSeeded(db);
    await db.collection("clients").deleteOne(buildIdFilter(id) as object);
    return true;
  } catch (err) {
    if (process.env.VERCEL) {
      throw new Error(`Live database error: ${err instanceof Error ? err.message : "MongoDB unreachable"}`);
    }
    const store = readLocalStore();
    store.clients = store.clients.filter((c) => c._id !== id);
    writeLocalStore(store);
    return true;
  }
}

export async function saveInvoice(
  invoiceData: Omit<Invoice, "_id" | "createdAt" | "updatedAt"> & { _id?: string }
): Promise<Invoice> {
  const now = new Date().toISOString();
  const invoice: Invoice = {
    ...invoiceData,
    _id: invoiceData._id || `inv_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    createdAt: now,
    updatedAt: now,
  };

  try {
    const db = await getMongoDb();
    await ensureMongoSeeded(db);
    await db.collection("invoices").updateOne(
      { _id: invoice._id as unknown as object },
      { $set: invoice },
      { upsert: true }
    );
    return invoice;
  } catch (err) {
    if (process.env.VERCEL) {
      throw new Error(`Live database error: ${err instanceof Error ? err.message : "MongoDB unreachable"}`);
    }
    const store = readLocalStore();
    const idx = store.invoices.findIndex((i) => i._id === invoice._id);
    if (idx >= 0) {
      store.invoices[idx] = { ...store.invoices[idx], ...invoice, updatedAt: now };
    } else {
      store.invoices.unshift(invoice);
    }
    writeLocalStore(store);
    return invoice;
  }
}

export async function updateInvoice(id: string, updates: Partial<Invoice>): Promise<Invoice | null> {
  const now = new Date().toISOString();
  const { _id: _ignoredId, ...safeUpdates } = updates as Partial<Invoice> & { _id?: string };

  try {
    const db = await getMongoDb();
    await ensureMongoSeeded(db);
    const updatedDoc = await db.collection("invoices").findOneAndUpdate(
      buildIdFilter(id) as object,
      { $set: { ...safeUpdates, updatedAt: now } },
      { returnDocument: "after" }
    );
    if (updatedDoc) {
      return normalizeDoc(updatedDoc) as unknown as Invoice;
    }
    return null;
  } catch (err) {
    if (process.env.VERCEL) {
      throw new Error(`Live database error: ${err instanceof Error ? err.message : "MongoDB unreachable"}`);
    }
    const store = readLocalStore();
    const idx = store.invoices.findIndex((i) => i._id === id);
    if (idx >= 0) {
      store.invoices[idx] = { ...store.invoices[idx], ...safeUpdates, updatedAt: now };
      writeLocalStore(store);
      return store.invoices[idx];
    }
    return null;
  }
}

export async function deleteInvoice(id: string): Promise<boolean> {
  try {
    const db = await getMongoDb();
    await ensureMongoSeeded(db);
    await db.collection("invoices").deleteOne(buildIdFilter(id) as object);
    return true;
  } catch (err) {
    if (process.env.VERCEL) {
      throw new Error(`Live database error: ${err instanceof Error ? err.message : "MongoDB unreachable"}`);
    }
    const store = readLocalStore();
    store.invoices = store.invoices.filter((i) => i._id !== id);
    writeLocalStore(store);
    return true;
  }
}

export async function hasTransactionForInvoice(invoiceNumber: string): Promise<boolean> {
  try {
    const db = await getMongoDb();
    const existing = await db.collection("transactions").findOne({ referenceInvoiceId: invoiceNumber });
    return !!existing;
  } catch {
    const store = readLocalStore();
    return store.transactions.some((t) => t.referenceInvoiceId === invoiceNumber);
  }
}

export async function saveTransaction(
  txData: Omit<Transaction, "_id" | "createdAt"> & { _id?: string }
): Promise<Transaction> {
  const now = new Date().toISOString();
  const transaction: Transaction = {
    ...txData,
    _id: txData._id || `tx_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    createdAt: now,
  };

  try {
    const db = await getMongoDb();
    await ensureMongoSeeded(db);
    await db.collection("transactions").updateOne(
      { _id: transaction._id as unknown as object },
      { $set: transaction },
      { upsert: true }
    );
    return transaction;
  } catch (err) {
    if (process.env.VERCEL) {
      throw new Error(`Live database error: ${err instanceof Error ? err.message : "MongoDB unreachable"}`);
    }
    const store = readLocalStore();
    const idx = store.transactions.findIndex((t) => t._id === transaction._id);
    if (idx >= 0) {
      store.transactions[idx] = transaction;
    } else {
      store.transactions.unshift(transaction);
    }
    writeLocalStore(store);
    return transaction;
  }
}

export async function updateTransaction(
  id: string,
  updates: Partial<Transaction>
): Promise<Transaction | null> {
  const { _id: _ignoredId, ...safeUpdates } = updates as Partial<Transaction> & { _id?: string };

  try {
    const db = await getMongoDb();
    await ensureMongoSeeded(db);
    const updatedDoc = await db.collection("transactions").findOneAndUpdate(
      buildIdFilter(id) as object,
      { $set: safeUpdates },
      { returnDocument: "after" }
    );
    if (updatedDoc) {
      return normalizeDoc(updatedDoc) as unknown as Transaction;
    }
    return null;
  } catch (err) {
    if (process.env.VERCEL) {
      throw new Error(`Live database error: ${err instanceof Error ? err.message : "MongoDB unreachable"}`);
    }
    const store = readLocalStore();
    const idx = store.transactions.findIndex((t) => t._id === id);
    if (idx >= 0) {
      store.transactions[idx] = { ...store.transactions[idx], ...safeUpdates };
      writeLocalStore(store);
      return store.transactions[idx];
    }
    return null;
  }
}

export async function deleteTransaction(id: string): Promise<boolean> {
  try {
    const db = await getMongoDb();
    await ensureMongoSeeded(db);
    await db.collection("transactions").deleteOne(buildIdFilter(id) as object);
    return true;
  } catch (err) {
    if (process.env.VERCEL) {
      throw new Error(`Live database error: ${err instanceof Error ? err.message : "MongoDB unreachable"}`);
    }
    const store = readLocalStore();
    store.transactions = store.transactions.filter((t) => t._id !== id);
    writeLocalStore(store);
    return true;
  }
}

export async function updateSettings(settingsData: Partial<AgencySettings>): Promise<AgencySettings> {
  const now = new Date().toISOString();
  const { _id: _ignoredId, ...safeSettings } = settingsData as Partial<AgencySettings> & { _id?: string };

  try {
    const db = await getMongoDb();
    await ensureMongoSeeded(db);
    const updatedDoc = await db.collection("settings").findOneAndUpdate(
      { _id: "agency_settings" as unknown as object },
      { $set: { ...safeSettings, updatedAt: now } },
      { upsert: true, returnDocument: "after" }
    );
    if (updatedDoc) {
      return {
        googleSheetsWebhookUrl: updatedDoc.googleSheetsWebhookUrl ?? "",
        autoSyncToSheets: updatedDoc.autoSyncToSheets ?? true,
        agencyEmail: updatedDoc.agencyEmail ?? DEFAULT_STORE.settings.agencyEmail,
        agencyPhone: updatedDoc.agencyPhone ?? DEFAULT_STORE.settings.agencyPhone,
        bankDetails: updatedDoc.bankDetails ?? DEFAULT_STORE.settings.bankDetails,
        upiId: updatedDoc.upiId ?? DEFAULT_STORE.settings.upiId,
        updatedAt: updatedDoc.updatedAt ?? now,
      };
    }
    return { ...DEFAULT_STORE.settings, ...safeSettings, updatedAt: now };
  } catch (err) {
    if (process.env.VERCEL) {
      throw new Error(`Live database error: ${err instanceof Error ? err.message : "MongoDB unreachable"}`);
    }
    const store = readLocalStore();
    store.settings = { ...store.settings, ...safeSettings, updatedAt: now };
    writeLocalStore(store);
    return store.settings;
  }
}
