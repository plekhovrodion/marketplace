import { ButtonLink } from "./Button";
import { CATALOG_PATH } from "@/lib/base";
import { Header } from "./Header";

export const PageLoading = ({ hint }: { hint?: "map" | "club" }) => (
  <>
    <div className="wrap">
      <Header hint={hint} />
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
      <ButtonLink href={CATALOG_PATH} large>Все кружки</ButtonLink>
    </main>
  </>
);
