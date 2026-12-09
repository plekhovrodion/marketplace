// После сборки: у ~6 000 страниц кружков убираем RSC-файлы (*.txt) — данные для переходов без перезагрузки.
// Они дублируют HTML и удваивают вес сайта (лимит GitHub Pages — 1 ГБ). Без них переход на кружок —
// обычная загрузка страницы: Next сам переключается на неё, когда .txt нет. Сам HTML не меняется.
import { readdirSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";

const dir = join(import.meta.dirname, "..", "out", "catalog", "orgs");
let n = 0;
let bytes = 0;
for (const slug of readdirSync(dir)) {
  const d = join(dir, slug);
  if (!statSync(d).isDirectory()) continue;
  for (const f of readdirSync(d)) {
    if (!f.endsWith(".txt")) continue;
    bytes += statSync(join(d, f)).size;
    rmSync(join(d, f));
    n++;
  }
}
console.log(`slim-export: удалено ${n} файлов, ${(bytes / 1048576).toFixed(0)} МБ`);
