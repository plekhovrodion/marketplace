/**
 * Упрощаем стандартный стиль 2ГИС: убираем значки организаций, остановки, парковки, светофоры,
 * деревья и 3D-модели. Дома, номера домов, подписи улиц и районов, метро — оставляем.
 * id групп — из стиля c080bb6a-…; если 2ГИС их переименует, лишнее просто снова появится.
 */
const HIDE = [
  "309294", // Non-unique icons POI
  "913433", // POI icons New
  "233125", // Mega POI
  "563870", // Areal objects of companies
  "758882", // Public transport stops icons
  "661538", // Parking lots layer
  "5946", // Parking lots
  "805874", // Transport landmarks
  "traffic light",
  "594793", // 3D trees summer
  "506175", // 3D trees autumn
  "106475", // 3D trees winter
  "977900", // Model 3D
  "54835", // Immersive Model 3D
  "129789", // Immersive Model 3D 2GIS
  "241735", // 3D Models Animated
];

export function simplifyMap(map: { hideLayers(p: { id?: string }): unknown; on(e: "styleload", cb: () => void): unknown }) {
  map.on("styleload", () => {
    for (const id of HIDE) {
      try {
        map.hideLayers({ id });
      } catch {
        /* такой группы в стиле нет */
      }
    }
  });
}
