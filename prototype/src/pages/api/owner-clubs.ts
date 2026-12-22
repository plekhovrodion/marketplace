import type { NextApiRequest, NextApiResponse } from "next";
import { digest, openStore, readSession } from "@/server/ownerStore";

export const config = {
  api: { bodyParser: { sizeLimit: "40mb" }, responseLimit: "40mb" },
};

export default function profiles(req: NextApiRequest, res: NextApiResponse) {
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
    const user = readSession(db, digest(req.cookies.club_session || ""));
    if (!user || user.manager || user.login !== req.body?.owner)
      return res.status(403).end();
    const change = req.body.change;
    if (!change) {
      const rows = db
        .prepare(
          "SELECT draft FROM profiles WHERE login=? ORDER BY updated DESC",
        )
        .all(user.login);
      return res.json(rows.map((row) => JSON.parse(String(row.draft))));
    }
    const { club, id, submit } = change;
    if (typeof id !== "string" || !/^[a-f0-9-]{36}$/.test(id))
      return res.status(400).end();
    if (club === null) {
      db.prepare("DELETE FROM profiles WHERE id=? AND login=?").run(
        id,
        user.login,
      );
    } else {
      if (
        club?.id !== id ||
        typeof club.name !== "string" ||
        typeof club.address !== "string"
      )
        return res.status(400).end();
      const value = JSON.stringify(club);
      const saved = db
        .prepare(
          `INSERT INTO profiles(id,login,draft,live,updated) VALUES(?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET draft=excluded.draft,live=coalesce(excluded.live,profiles.live),updated=excluded.updated
      WHERE profiles.login=excluded.login`,
        )
        .run(id, user.login, value, submit ? value : null, Date.now());
      if (!saved.changes) return res.status(409).end();
    }
    res.json([]);
  } finally {
    db.close();
  }
}
