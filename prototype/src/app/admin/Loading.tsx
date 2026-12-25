import { Skeleton } from "@/components/Skeleton";

export function ListLoading() {
  return (
    <div aria-busy="true" aria-label="Загрузка кружков">
      <header>
        <Skeleton width="30%" height={36} />
        <Skeleton width={176} height={48} />
      </header>
      <div className="cab-table cab-table-loading">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="cab-grid" style={{ minHeight: i ? 76 : 56 }}>
            <Skeleton width={i ? "88%" : "36%"} />
            <Skeleton width={i ? "76%" : "44%"} />
            <Skeleton width={i ? 132 : 70} height={i ? 32 : 18} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminLoading({ editor = false }: { editor?: boolean }) {
  return (
    <div aria-busy="true" aria-label="Загрузка кабинета">
      {editor && (
        <div className="cab-top">
          <Skeleton width={48} height={48} />
          <Skeleton width="30%" height={48} />
        </div>
      )}
      <div className="cab-shell">
        <div className="cab-side skeleton-stack">
          {Array.from({ length: editor ? 9 : 5 }, (_, i) => (
            <Skeleton key={i} height={36} width={i % 2 ? "72%" : "88%"} />
          ))}
        </div>
        <div className="cab-main skeleton-stack" style={{ gap: 28 }}>
          <Skeleton width="50%" height={44} />
          <Skeleton width="30%" height={28} />
          <Skeleton height={editor ? 120 : 240} />
          <Skeleton width="30%" height={28} />
          <Skeleton height={120} />
        </div>
      </div>
    </div>
  );
}
