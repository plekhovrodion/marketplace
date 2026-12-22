import { randomBytes, scryptSync } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

mkdirSync(".private", { recursive: true, mode: 0o700 });
const db = new DatabaseSync(".private/access.sqlite");
db.exec(`CREATE TABLE IF NOT EXISTS accounts (
  login TEXT PRIMARY KEY, salt TEXT NOT NULL, digest BLOB NOT NULL,
  manager INTEGER NOT NULL DEFAULT 0
)`);
if (!db.prepare("SELECT 1 FROM accounts WHERE manager=1").get()) {
  const password = randomBytes(18).toString("base64url");
  const salt = randomBytes(16).toString("hex");
  writeFileSync(".private/admin.txt", "admin\n" + password + "\n", {
    mode: 0o600,
    flag: "wx",
  });
  db.prepare("INSERT INTO accounts VALUES (?,?,?,1)").run(
    "admin",
    salt,
    scryptSync(password, salt, 64),
  );
  console.log("Данные для входа сохранены в .private/admin.txt");
}
db.close();
