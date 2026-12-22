export function Skeleton({
  width = "100%",
  height = 18,
  className = "",
}: {
  width?: string | number;
  height?: number | string;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={"skeleton " + className}
      style={{ width, height }}
    />
  );
}

export function CardSkeletons({ count }: { count: number }) {
  return Array.from({ length: count }, (_, i) => (
    <div className="card" key={i} aria-hidden="true">
      <div className="card-photo skeleton" />
      <div className="card-body skeleton-stack">
        <Skeleton width="86%" height={22} />
        <Skeleton width="70%" />
        <Skeleton width="42%" />
        <Skeleton width="60%" height={22} />
      </div>
    </div>
  ));
}

export function MapSkeleton() {
  return (
    <div
      className="map-loading skeleton"
      role="status"
      aria-label="Загрузка карты"
    />
  );
}

export function RewardSkeleton() {
  return (
    <div
      className="rewards skeleton-stack"
      aria-busy="true"
      aria-label="Загрузка заявки"
    >
      <Skeleton width="55%" height={48} />
      <Skeleton width="65%" />
      <div className="reward-grid">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} height={300} />
        ))}
      </div>
    </div>
  );
}

export function SuggestionSkeleton() {
  return (
    <div
      role="status"
      aria-label="Загрузка подсказок"
      className="skeleton-stack"
      style={{ padding: 16, gap: 24 }}
    >
      <Skeleton width="70%" />
      <Skeleton width="52%" />
      <Skeleton width="64%" />
    </div>
  );
}
