import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";

const path = ".private/access.sqlite";
export const digest = (token: string) =>
  createHash("sha256").update(token).digest("hex");

export function openStore() {
  if (!existsSync(path)) return null;
  const db = new DatabaseSync(path);
  db.exec(`CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, login TEXT NOT NULL, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS attempts(ip TEXT, at INTEGER);
    CREATE TABLE IF NOT EXISTS profiles(id TEXT PRIMARY KEY, login TEXT NOT NULL REFERENCES accounts(login) ON DELETE CASCADE, draft TEXT NOT NULL, live TEXT, updated INTEGER NOT NULL);`);
  return db;
}

export function readSession(db: DatabaseSync, token: string) {
  db.prepare("DELETE FROM sessions WHERE expires <= ?").run(Date.now());
  return db
    .prepare(
      "SELECT a.login, a.manager FROM accounts a JOIN sessions s ON a.login=s.login WHERE s.token=?",
    )
    .get(token);
}
