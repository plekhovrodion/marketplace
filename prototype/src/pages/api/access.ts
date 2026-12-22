import { digest, openStore, readSession } from "@/server/ownerStore";
import type { NextApiRequest, NextApiResponse } from "next";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

import { promisify } from "node:util";

const derive = promisify(scrypt);
const lifetime = 12 * 3600;

export const config = { api: { bodyParser: { sizeLimit: "4kb" } } };

export default async function access(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  res.setHeader("Cache-Control", "private, no-store");
  if (
    req.method !== "POST" ||
    !req.headers["content-type"]?.startsWith("application/json") ||
    ![`http://${req.headers.host}`, `https://${req.headers.host}`].includes(
      req.headers.origin || "",
    )
  )
    return res.status(403).end();
  const db = openStore();
  if (!db) return res.status(503).end();
  try {
    const now = Date.now();
    const token = digest(req.cookies.club_session || "");
    const session = readSession(db, token);
    const { action, login: input, password } = req.body ?? {};
    const login = typeof input === "string" ? input.trim().toLowerCase() : "";
    const cookie = (value: string, age: number) =>
      res.setHeader(
        "Set-Cookie",
        `club_session=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${req.headers.origin?.startsWith("https://") ? "; Secure" : ""}`,
      );
    if (action === "session") return res.json(session || null);
    if (action === "logout") {
      db.prepare("DELETE FROM sessions WHERE token=?").run(token);
      cookie("", 0);
      return res.json(null);
    }
    if (action === "login") {
      if (!login || typeof password !== "string" || password.length > 256)
        return res.status(401).end();
      const ip = req.socket.remoteAddress || "";
      db.prepare("DELETE FROM attempts WHERE at < ?").run(now - 60000);
      if (
        Number(
          db.prepare("SELECT COUNT(*) AS n FROM attempts WHERE ip=?").get(ip)
            ?.n,
        ) >= 12
      )
        return res.status(429).end();
      db.prepare("INSERT INTO attempts VALUES (?,?)").run(ip, now);
      const user = db
        .prepare("SELECT * FROM accounts WHERE login=?")
        .get(login);
      const hash = (await derive(
        typeof password === "string" ? password : "",
        String(user?.salt ?? "unknown"),
        64,
      )) as Buffer;
      if (!user || !timingSafeEqual(hash, user.digest as Uint8Array))
        return res.status(401).end();
      const next = randomBytes(32).toString("hex");
      db.prepare("DELETE FROM sessions WHERE token=?").run(token);
      db.prepare("INSERT INTO sessions VALUES (?,?,?)").run(
        digest(next),
        login,
        now + lifetime * 1000,
      );
      cookie(next, lifetime);
      return res.json({ login, manager: user.manager });
    }
    if (!session?.manager) return res.status(403).end();
    if (action === "list")
      return res.json(
        db
          .prepare("SELECT login FROM accounts WHERE manager=0 ORDER BY login")
          .all(),
      );
    if (!/^[a-z0-9][a-z0-9._-]{2,31}$/.test(login))
      return res.status(400).end();
    if (action === "issue" || action === "reset") {
      const secret = randomBytes(15).toString("base64url");
      const salt = randomBytes(16).toString("hex");
      const hash = (await derive(secret, salt, 64)) as Buffer;
      const changed = db
        .prepare(
          action === "issue"
            ? "INSERT OR IGNORE INTO accounts(salt,digest,login) VALUES (?,?,?)"
            : "UPDATE accounts SET salt=?,digest=? WHERE login=? AND manager=0",
        )
        .run(salt, hash, login);
      if (!changed.changes) return res.status(409).end();
      db.prepare("DELETE FROM sessions WHERE login=?").run(login);
      return res.json({ login, password: secret });
    }
    res.status(400).end();
  } finally {
    db.close();
  }
}
