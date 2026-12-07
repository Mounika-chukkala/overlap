import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import multer from "multer";
import { MongoMemoryServer } from "mongodb-memory-server";
import { extractText } from "unpdf";
import { founders } from "../../lib/founders";

dotenv.config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../.env") });

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const port = Number(process.env.PORT || 4000);

const FounderModel = mongoose.model(
  "Founder",
  new mongoose.Schema({ id: { type: String, required: true, unique: true } }, { strict: false }),
);

const ProfileModel = mongoose.model(
  "Profile",
  new mongoose.Schema(
    {
      clientId: { type: String, required: true, unique: true },
      profile: { type: mongoose.Schema.Types.Mixed, default: null },
      drafts: { type: mongoose.Schema.Types.Mixed, default: {} },
      outreach: { type: mongoose.Schema.Types.Mixed, default: {} },
    },
    { timestamps: true },
  ),
);

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

function clientIdOk(value: string): boolean {
  return /^[a-zA-Z0-9-]{8,80}$/.test(value);
}

async function connect(): Promise<void> {
  if (process.env.MONGO_URI) {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB: connected with MONGO_URI");
    return;
  }

  const dbPath = path.join(root, "data", "mongo");
  mkdirSync(dbPath, { recursive: true });

  const start = () =>
    MongoMemoryServer.create({
      instance: { dbPath },
    });

  let memory: MongoMemoryServer;
  try {
    memory = await start();
  } catch (error) {
    const lock = path.join(dbPath, "mongod.lock");
    if (existsSync(lock)) rmSync(lock, { force: true });
    console.warn("Embedded MongoDB restarting after a stale lock.");
    console.warn(error instanceof Error ? error.message : error);
    memory = await start();
  }

  await mongoose.connect(memory.getUri());
  console.log("MongoDB: embedded, data in data/mongo");
}

async function seedFounders(): Promise<void> {
  await FounderModel.deleteMany({});
  await FounderModel.insertMany(founders.map((person) => ({ ...person })));
  const count = await FounderModel.countDocuments();
  console.log(`Seeded ${count} founders`);
}

const app = express();
app.use(cors({ origin: ["http://localhost:5173", "http://127.0.0.1:5173"] }));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, mongo: mongoose.connection.readyState === 1 });
});

app.get("/api/founders", async (_req, res) => {
  const rows = await FounderModel.find({}, { _id: 0, __v: 0 }).lean();
  res.json({ founders: rows });
});

app.get("/api/profiles/:clientId", async (req, res) => {
  if (!clientIdOk(req.params.clientId)) {
    res.status(400).json({ error: "Bad client id." });
    return;
  }
  const doc = await ProfileModel.findOne({ clientId: req.params.clientId }).lean();
  res.json({
    profile: doc?.profile ?? null,
    drafts: doc?.drafts ?? {},
    outreach: doc?.outreach ?? {},
  });
});

app.put("/api/profiles/:clientId", async (req, res) => {
  if (!clientIdOk(req.params.clientId)) {
    res.status(400).json({ error: "Bad client id." });
    return;
  }
  const body = req.body as { profile?: unknown; drafts?: unknown; outreach?: unknown };
  await ProfileModel.findOneAndUpdate(
    { clientId: req.params.clientId },
    {
      profile: body.profile ?? null,
      drafts: body.drafts ?? {},
      outreach: body.outreach ?? {},
    },
    { upsert: true },
  );
  res.json({ ok: true });
});

app.delete("/api/profiles/:clientId", async (req, res) => {
  if (!clientIdOk(req.params.clientId)) {
    res.status(400).json({ error: "Bad client id." });
    return;
  }
  await ProfileModel.deleteOne({ clientId: req.params.clientId });
  res.json({ ok: true });
});

app.post("/api/parse", upload.single("file"), async (req, res) => {
  const file = req.file;
  if (!file) {
    res.status(400).json({ error: "Upload a PDF." });
    return;
  }
  const isPdf = file.mimetype === "application/pdf" || file.originalname.toLowerCase().endsWith(".pdf");
  if (!isPdf) {
    res.status(400).json({ error: "Upload a PDF, or paste the resume text instead." });
    return;
  }
  try {
    const extracted = await extractText(new Uint8Array(file.buffer), { mergePages: true });
    const text = extracted.text;
    if (!text.trim()) {
      res.status(422).json({ error: "No text came out of that PDF. Paste the resume text instead." });
      return;
    }
    res.json({ text });
  } catch {
    res.status(422).json({ error: "Could not read that PDF. Paste the resume text instead." });
  }
});

const dist = path.join(root, "client", "dist");
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) {
      next();
      return;
    }
    res.sendFile(path.join(dist, "index.html"));
  });
}

await connect();
await seedFounders();
app.listen(port, () => {
  console.log(`API on http://localhost:${port}`);
});
