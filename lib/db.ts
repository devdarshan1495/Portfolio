import type { Client } from "@libsql/client";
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

let clientPromise: Promise<Client> | null = null;
let schemaPromise: Promise<void> | null = null;

function cleanEnv(value?: string): string | undefined {
  if (!value) return undefined;
  const cleaned = value.trim().replace(/^["']|["']$/g, "").trim();
  return cleaned || undefined;
}

function cleanAuthToken(value?: string): string | undefined {
  const cleaned = cleanEnv(value);
  if (!cleaned) return undefined;
  return cleaned.replace(/^Bearer\s+/i, "").replace(/\s+/g, "");
}

function resolveDbUrl(): string {
  return cleanEnv(process.env.DATABASE_URL) || DEFAULT_DB_URL;
}

export function getDbDiagnostics(): string {
  const rawUrl = process.env.DATABASE_URL;
  const rawToken = process.env.DATABASE_AUTH_TOKEN;
  const url = cleanEnv(rawUrl);
  const token = cleanAuthToken(rawToken);

  let urlInfo = "missing(using-local-file)";
  if (url) {
    try {
      const parsed = new URL(url);
      urlInfo = `${parsed.protocol}//${parsed.host}`;
    } catch {
      urlInfo = `invalid-url(len=${url.length},prefix=${url.slice(0, 10)})`;
    }
  }

  let tokenInfo = "missing";
  if (token) {
    const parts = token.split(".").length;
    const isJwt = parts === 3 && token.startsWith("eyJ");
    tokenInfo = isJwt
      ? `jwt(parts=3,len=${token.length})`
      : `non-jwt(parts=${parts},len=${token.length},prefix=${token.slice(0, 6)})`;
  }

  return `url=${urlInfo}, token=${tokenInfo}`;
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

export async function getDbClient(): Promise<Client> {
  if (!clientPromise) {
    clientPromise = (async () => {
      const url = resolveDbUrl();
      const authToken = cleanAuthToken(process.env.DATABASE_AUTH_TOKEN);

      if (
        url.startsWith("libsql:") ||
        url.startsWith("https:") ||
        url.startsWith("http:")
      ) {
        const { createClient } = await import("@libsql/client/http");
        return createClient({ url, authToken });
      }

      ensureLocalDir(url);
      const { createClient } = await import("@libsql/client");
      return createClient({ url, authToken });
    })().catch((err) => {
      clientPromise = null;
      throw err;
    });
  }
  return clientPromise;
}

async function ensureSchema(): Promise<void> {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      const db = await getDbClient();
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
  const db = await getDbClient();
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
  const db = await getDbClient();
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
  const db = await getDbClient();
  const res = await db.execute({
    sql: "DELETE FROM messages WHERE id = ?",
    args: [id],
  });
  return res.rowsAffected > 0;
}
