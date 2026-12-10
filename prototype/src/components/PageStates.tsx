import Link from "next/link";
import { CATALOG_PATH } from "@/lib/base";
import { Header } from "./Header";

export const PageLoading = () => (
  <>
    <div className="wrap">
      <Header />
    </div>
    <main className="wrap page-loading" aria-busy="true" />
  </>
);

export const NotFound = () => (
  <>
    <div className="wrap">
      <Header />
    </div>
    <main className="wrap" style={{ padding: "64px 0", textAlign: "center" }}>
      <h1 className="h1">Кружок не найден</h1>
      <p className="muted t18" style={{ margin: "12px 0 24px" }}>Возможно, ссылка устарела</p>
      <Link href={CATALOG_PATH} className="btn btn-primary btn-lg">Все кружки</Link>
    </main>
  </>
);
