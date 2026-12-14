import { Button } from "./Button";
import { ILocate } from "./icons";

type Props = {
  zoomBy: (step: number) => void;
  onLocate?: () => void;
  locateLabel?: string;
};

export function MapControls({ zoomBy, onLocate, locateLabel = "Определить моё местоположение" }: Props) {
  return (
    <div className="map-ctl">
      <div className="map-ctl-zoom">
        <Button variant="plain" className="map-ctl-btn" onClick={() => zoomBy(1)} aria-label="Приблизить">+</Button>
        <Button variant="plain" className="map-ctl-btn" onClick={() => zoomBy(-1)} aria-label="Отдалить">−</Button>
      </div>
      {onLocate && (
        <Button variant="plain" className="map-ctl-btn" onClick={onLocate} aria-label={locateLabel} title={locateLabel}>
          <ILocate />
        </Button>
      )}
    </div>
  );
}
