// Серверные блоки посадочных страниц: всё здесь попадает в HTML без JS.
import Link from "next/link";
import { CATEGORIES } from "@/lib/catalog";
import { catalogHref } from "@/lib/base";
import { CAT_SEO } from "@/lib/seo-texts";
import { breadcrumbLd, type Crumb, type LinkGroup } from "@/lib/seo";

export function JsonLd({ data }: { data: unknown }) {
  // «<» экранируем, чтобы текст из данных не закрыл тег script
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

const A = ({ href, children }: { href: string; children: React.ReactNode }) =>
  href.startsWith("http") ? <a href={href}>{children}</a> : <Link href={href}>{children}</Link>;

/** Хлебные крошки ссылками в HTML + та же цепочка в BreadcrumbList. Последний пункт — текущая страница, без ссылки. */
export function Breadcrumbs({ items, self }: { items: Crumb[]; self: string }) {
  return (
    <>
      <nav className="crumbs" aria-label="Хлебные крошки">
        {items.map((it, i) => (
          <span key={i} style={{ display: "contents" }}>
            {i > 0 && <i aria-hidden>›</i>}
            {it.href && i < items.length - 1 ? <A href={it.href}>{it.label}</A> : <span aria-current="page">{it.label}</span>}
          </span>
        ))}
      </nav>
      <JsonLd data={breadcrumbLd(items, self)} />
    </>
  );
}

export function SeoText({ paragraphs, updated }: { paragraphs: string[]; updated?: string }) {
  return (
    <section className="seo-text prose">
      {paragraphs.map((p) => (
        <p key={p}>{p}</p>
      ))}
      {updated && <p className="t14 muted">Цены и наличие мест обновлены {updated}</p>}
    </section>
  );
}

/** Вопросы и ответы: ответы видны сразу, без раскрытия. */
export function Faq({ items, title = "Частые вопросы" }: { items: { q: string; a: string }[]; title?: string }) {
  return (
    <section className="faq">
      <h2 className="h3">{title}</h2>
      {items.map((f) => (
        <div key={f.q} className="faq-item">
          <h3>{f.q}</h3>
          <p>{f.a}</p>
        </div>
      ))}
    </section>
  );
}

export function LinkGroups({ groups }: { groups: LinkGroup[] }) {
  return (
    <nav className="link-groups" aria-label="Смотрите также">
      {groups.map((g) => (
        <section key={g.title}>
          <h2 className="h3">{g.title}</h2>
          <ul>
            {g.links.map((l) => (
              <li key={l.href}>
                <Link href={l.href}>{l.label}</Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </nav>
  );
}

/** Нумерованная пагинация обычными ссылками: соседние страницы видны боту без JS. */
export function Pagination({ page, pages, href }: { page: number; pages: number; href: (n: number) => string }) {
  if (pages < 2) return null;
  const nums = new Set([1, pages, page - 2, page - 1, page, page + 1, page + 2].filter((n) => n >= 1 && n <= pages));
  const list = [...nums].sort((a, b) => a - b);
  return (
    <nav className="pager" aria-label="Страницы">
      {page > 1 && (
        <Link href={href(page - 1)} rel="prev" className="pager-step">
          ← Назад
        </Link>
      )}
      {list.map((n, i) => (
        <span key={n} style={{ display: "contents" }}>
          {i > 0 && n - list[i - 1] > 1 && <span className="pager-gap">…</span>}
          {n === page ? (
            <span className="pager-on" aria-current="page">
              {n}
            </span>
          ) : (
            <Link href={href(n)}>{n}</Link>
          )}
        </span>
      ))}
      {page < pages && (
        <Link href={href(page + 1)} rel="next" className="pager-step">
          Дальше →
        </Link>
      )}
    </nav>
  );
}

/** Подвал: ключевые разделы обычными ссылками — с любой страницы до любого направления один клик. */
export function Footer() {
  return (
    <footer className="footer wrap">
      <nav className="footer-nav" aria-label="Разделы">
        <Link href="/">Кружки рядом с домом</Link>
        <Link href={catalogHref()}>Все кружки в Москве</Link>
        {CATEGORIES.map((c) => (
          <Link key={c.slug} href={catalogHref(c.slug)}>
            {CAT_SEO[c.slug].h1}
          </Link>
        ))}
      </nav>
      <p>© 2026 UCHI.RU, ООО Учи.ру</p>
    </footer>
  );
}
