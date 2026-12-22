import { minutes } from "@/lib/format";
import { metroJourney, type MetroAccess } from "@/lib/metro";

export function MetroRoute({ metro }: { metro: MetroAccess }) {
  const trip = metroJourney(metro);
  return (
    <p className="route" title={metro.line}>
      <b style={{ color: metro.color }} aria-label="Метро">
        М
      </b>
      <span>
        {metro.name} • {minutes(trip.minutes)}{" "}
        {trip.label === "пешком" ? "пешком до метро" : trip.label}
      </span>
    </p>
  );
}
