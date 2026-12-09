// 404: GitHub Pages отдаёт 404.html с кодом 404 — «мягких» 404 нет.
import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Seo";
import { catalogHref } from "@/lib/base";

export const metadata = { title: "Страница не найдена", robots: { index: false, follow: true } };

export default function NotFound() {
  return (
    <>
      <div className="wrap">
        <Header />
      </div>
      <main className="wrap" style={{ padding: "64px 0", textAlign: "center" }}>
        <h1 className="h1">Страница не найдена</h1>
        <p className="muted t18" style={{ margin: "12px 0 24px" }}>Возможно, кружок закрылся или ссылка устарела. Посмотрите похожие на карте.</p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          <Link href={catalogHref()} className="btn btn-primary btn-lg">
            Все кружки в Москве
          </Link>
          <Link href="/" className="btn btn-outline btn-lg">
            На главную
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
