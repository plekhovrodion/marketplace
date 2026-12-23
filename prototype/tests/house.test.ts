import { expect, it } from "vitest";
import { nearestHouse } from "@/lib/api";

const pin = { lat: 55.76, lng: 37.61 };
const house = (lon: number, address_name: string) => ({
  id: String(lon), type: "building", point: { lat: pin.lat, lon }, address_name,
});

it("выбирает ближайший дом с номером и возвращает координаты дома", () => {
  expect(nearestHouse(pin, [
    house(37.612, "Трубная улица, 5"),
    house(37.61, "Трубная улица"),
    { ...house(37.61, "Москва, 1-я улица"), type: "street" },
    house(37.611, "Трубная улица, 3к1 / Переулок, 2"),
  ])).toEqual({ lat: pin.lat, lng: 37.611, label: "Трубная улица, 3к1" });
});

it("не переносит метку на далёкий дом или здание без адреса", () => {
  expect(nearestHouse(pin, [house(37.65, "Улица, 1"), house(pin.lng, "")])).toBeNull();
  expect(nearestHouse(pin, [])).toBeNull();
});

it("сохраняет город в адресе ближайшего дома за пределами Москвы", () => {
  const point = { lat: 55.79, lng: 49.11 };
  const result = nearestHouse(point, [{
    id: "kazan", type: "building", point: {lat: point.lat, lon: point.lng},
    address_name: "улица Баумана, 7/10",
    full_name: "Казань, улица Баумана, 7/10",
  }]);
  expect(result?.label).toBe("Казань, улица Баумана, 7/10");
});
