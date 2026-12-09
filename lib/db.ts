import { createClient, type Client } from "@libsql/client";
import fs from "node:fs";
import path from "node:path";

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  created_at: string;
}

const DEFAULT_DB_URL = "file:./data/messages.db";

let client: Client | null = null;
let schemaPromise: Promise<void> | null = null;

function resolveDbUrl(): string {
  return process.env.DATABASE_URL || DEFAULT_DB_URL;
}

function ensureLocalDir(url: string): void {
  if (!url.startsWith("file:")) return;
  const filePath = url.slice("file:".length);
  if (filePath === ":memory:" || !filePath) return;
  const dir = path.dirname(
    path.resolve(/*turbopackIgnore: true*/ process.cwd(), filePath)
  );
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function getDbClient(): Client {
  if (!client) {
    const url = resolveDbUrl();
    ensureLocalDir(url);
    client = createClient({
      url,
      authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
    });
  }
  return client;
}

async function ensureSchema(): Promise<void> {
  if (!schemaPromise) {
    const db = getDbClient();
    schemaPromise = (async () => {
      if (resolveDbUrl().startsWith("file:")) {
        await db.execute("PRAGMA busy_timeout = 5000");
        await db.execute("PRAGMA journal_mode = WAL");
      }
      await db.execute(`
        CREATE TABLE IF NOT EXISTS messages (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          email TEXT NOT NULL,
          subject TEXT NOT NULL,
          message TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT (datetime('now'))
        )
      `);
    })().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  return schemaPromise;
}

export async function createMessage(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<ContactMessage> {
  await ensureSchema();
  const db = getDbClient();
  const res = await db.execute({
    sql: `INSERT INTO messages (name, email, subject, message)
          VALUES (?, ?, ?, ?)
          RETURNING id, name, email, subject, message, created_at`,
    args: [input.name, input.email, input.subject, input.message],
  });
  const row = res.rows[0];
  return {
    id: Number(row.id),
    name: String(row.name),
    email: String(row.email),
    subject: String(row.subject),
    message: String(row.message),
    created_at: String(row.created_at),
  };
}

export async function listMessages(query?: string): Promise<ContactMessage[]> {
  await ensureSchema();
  const db = getDbClient();
  const trimmed = query?.trim();
  const res = trimmed
    ? await db.execute({
        sql: `SELECT id, name, email, subject, message, created_at
              FROM messages
              WHERE name LIKE ? OR email LIKE ? OR subject LIKE ? OR message LIKE ?
              ORDER BY id DESC`,
        args: Array(4).fill(`%${trimmed}%`),
      })
    : await db.execute(
        `SELECT id, name, email, subject, message, created_at
         FROM messages
         ORDER BY id DESC`
      );

  return res.rows.map((row) => ({
    id: Number(row.id),
    name: String(row.name),
    email: String(row.email),
    subject: String(row.subject),
    message: String(row.message),
    created_at: String(row.created_at),
  }));
}

export async function deleteMessageById(id: number): Promise<boolean> {
  await ensureSchema();
  const db = getDbClient();
  const res = await db.execute({
    sql: "DELETE FROM messages WHERE id = ?",
    args: [id],
  });
  return res.rowsAffected > 0;
}
