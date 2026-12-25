import { ButtonLink } from "./Button";
import { asset, CATALOG_PATH } from "@/lib/base";
import { Header, PageBack } from "./Header";

import {
  CardSkeletons,
  MapSkeleton,
  RewardSkeleton,
  Skeleton,
} from "./Skeleton";

export function PageLoading({
  hint,
  back,
}: {
  hint: "map" | "club" | "booking" | "done";
  back?: string;
}) {
  if (hint === "map")
    return (
      <main
        className="catalog v-map"
        aria-busy="true"
        aria-label="Загрузка каталога"
      >
        <div className="panel">
          <div className="catalog-navigation">
            <Header hint="map" back="/" />
          </div>
          <div className="cat-top">
            <div className="cat-bar">
              <PageBack />
              <Skeleton height={48} />
            </div>
          </div>
          <div className="cards2">
            <CardSkeletons count={4} />
          </div>
        </div>
        <div className="map-wrap">
          <MapSkeleton />
        </div>
      </main>
    );
  if (hint === "club")
    return (
      <main
        className="profile wrap"
        aria-busy="true"
        aria-label="Загрузка кружка"
      >
        <Header hint="club" back={CATALOG_PATH} />
        <div className="club">
          <div className="club-main">
            <div className="profile-heading">
              <Skeleton height={48} width="72%" />
            </div>
            <div className="club-gallery">
              <div className="gallery-main skeleton" />
              <Skeleton height={48} width="60%" />
            </div>
            <Skeleton height={32} width="38%" />
          </div>
          <Skeleton height={440} className="aside" />
        </div>
      </main>
    );
  return (
    <div className="wrap">
      <Header back={back ?? CATALOG_PATH} />
      {hint === "done" ? (
        <RewardSkeleton />
      ) : (
        <main className="book" aria-busy="true" aria-label="Загрузка формы">
          <div className="skeleton-stack" style={{ gap: 24 }}>
            <Skeleton width="58%" height={40} />
            {[1, 2].map((i) => (
              <div key={i} className="skeleton-stack">
                <Skeleton width="42%" height={28} />
                <div className="fields">
                  <Skeleton height={56} />
                  <Skeleton height={56} />
                </div>
                <Skeleton height={56} />
              </div>
            ))}
          </div>
          <Skeleton className="booking-aside" height={364} />
        </main>
      )}
    </div>
  );
}

export const NotFound = () => (
  <>
    <div className="wrap">
      <Header />
    </div>
    <main className="wrap" style={{ padding: "64px 0", textAlign: "center" }}>
      <img
        src={asset("/ill/binoculars.svg")}
        alt=""
        width={128}
        height={96}
        style={{ margin: "0 auto 24px" }}
      />
      <h1 className="h1">Кружок не найден</h1>
      <p className="muted t18" style={{ margin: "12px 0 24px" }}>
        Возможно, ссылка устарела
      </p>
      <ButtonLink href={CATALOG_PATH} large>
        Все кружки
      </ButtonLink>
    </main>
  </>
);

export const DataError = () => (
  <main className="wrap">
    <Header back={CATALOG_PATH} />
    <p role="alert">Не удалось загрузить данные. Обновите страницу.</p>
  </main>
);
