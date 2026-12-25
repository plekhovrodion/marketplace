import { type RequestRow, fee } from "./activity";
export function Status({ status }: { status: string }) {
  return (
    <span className="cab-status" data-result={status}>
      {status}
    </span>
  );
}
export function RequestTable({
  rows,
  onSelect,
  cost = false,
}: {
  rows: RequestRow[];
  onSelect: (row: RequestRow) => void;
  cost?: boolean;
}) {
  return (
    <div className="request-table">
      <div className="request-line">
        <span>{cost ? "Заявка" : "Способ связи"}</span>
        <span>Родитель</span>
        <span>Организация</span>
        <span>Дата и время</span>
        <span>{cost ? "Сумма" : "Статус"}</span>
      </div>
      {rows.map((row) => (
        <button
          className="request-line"
          key={row.number}
          onClick={() => onSelect(row)}
        >
          <span className={cost ? "request-number" : "request-channel"}>
            {cost ? "№ " + row.number : row.channel}
          </span>
          <span className="request-parent">
            {row.parent}
            <small>{cost ? row.channel + ": " : ""}{row.contact}</small>
          </span>
          <span className="request-club">
            {row.club.name}
            <small>{row.club.address}</small>
          </span>
          <span className="request-date">{row.date}</span>
          <span className="request-result">
            {cost ? fee + " ₽" : <Status status={row.status} />}
          </span>
        </button>
      ))}
    </div>
  );
}
