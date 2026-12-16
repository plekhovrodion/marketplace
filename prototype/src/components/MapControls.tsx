import { asset } from "@/lib/base";
import { Button } from "./Button";
import { ILocate } from "./icons";

type Props = {
  clubIcons?: boolean;
  zoomBy: (step: number) => void;
  onLocate?: () => void;
  locateLabel?: string;
};

export function MapControls({ clubIcons, zoomBy, onLocate, locateLabel = "Определить моё местоположение" }: Props) {
  return (
    <div className="map-ctl">
      <div className="map-ctl-zoom">
        <Button variant="plain" className="map-ctl-btn" onClick={() => zoomBy(1)} aria-label="Приблизить">{clubIcons ? <img src={asset("/club/plus.svg")} alt="" /> : "+"}</Button>
        <Button variant="plain" className="map-ctl-btn" onClick={() => zoomBy(-1)} aria-label="Отдалить">{clubIcons ? <img src={asset("/club/minus.svg")} alt="" /> : "−"}</Button>
      </div>
      {onLocate && (
        <Button variant="plain" className="map-ctl-btn" onClick={onLocate} aria-label={locateLabel} title={locateLabel}>
          {clubIcons ? <img src={asset("/club/navigate.svg")} alt="" /> : <ILocate />}
        </Button>
      )}
    </div>
  );
}
