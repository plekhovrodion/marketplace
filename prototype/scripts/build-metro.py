"""Подготовить ближайшее метро для каталога.
python3 scripts/build-metro.py [--source /path/to/hh-metro.json]
Координаты станций из публичного справочника HH. Минуты — оценка по прямой,
пешком 1.3 × расстояние / 4.5 км/ч, на машине 1.4 × расстояние / 22 км/ч + 4 мин.
"""
import argparse
import datetime
import json
import math
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
SOURCE = "https://api.hh.ru/metro/1"
# МЦД и МЦК не выдаём за метро. Устаревшая Каховская дублируется БКЛ.
# Рублёво-Архангельская линия в справочнике содержит проектируемые станции.
EXCLUDED = {"11", "95", "131", "132", "135", "136", "171"}

def distance(a, b):
    rad = math.pi / 180
    h = math.sin((b["lat"]-a["lat"])*rad/2)**2
    h += math.cos(a["lat"]*rad)*math.cos(b["lat"]*rad)*math.sin((b["lng"]-a["lng"])*rad/2)**2
    return 6371000 * 2 * math.asin(math.sqrt(min(1, h)))

def build(raw, clubs):
    stations = []
    for line in raw["lines"]:
        if line["id"] in EXCLUDED:
            continue
        for station in line["stations"]:
            if not station.get("lat") or not station.get("lng"):
                continue
            stations.append({
                "id": station["id"], "name": station["name"],
                "lat": station["lat"], "lng": station["lng"],
                "line": line["name"].strip(), "color": "#"+line["hex_color"],
            })
    if not stations:
        raise ValueError("Нет станций")
    result = {}
    for club in clubs:
        station = min(stations, key=lambda s: distance(club, s))
        meters = distance(club, station)
        result[club["id"]] = {
            "stationId": station["id"], "name": station["name"],
            "line": station["line"], "color": station["color"],
            "meters": round(meters),
            "walkMinutes": max(1, math.floor(meters*1.3/4500*60+0.5)),
            "carMinutes": max(3, math.floor(meters*1.4/22000*60+4+0.5)),
            "method": "estimate",
        }
    return {"source": SOURCE, "updatedAt": datetime.date.today().isoformat(),
            "method": "straight-line × 1.3 / 4.5 km/h",
            "stations": stations, "clubs": result}

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path)
    args = parser.parse_args()
    if args.source:
        raw = json.loads(args.source.read_text())
    else:
        with urlopen(Request(SOURCE, headers={"User-Agent": "MarketplaceMetroData/1.0"}), timeout=30) as response:
            raw = json.load(response)
    clubs = json.loads((ROOT/"data/clubs.json").read_text())
    result = build(raw, clubs)
    out = ROOT/"data/metro.json"
    out.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")))
    grouped = {}
    for station in result["stations"]:
        lines = grouped.setdefault(station["name"], [])
        line = {"name": station["line"], "color": station["color"]}
        if line not in lines:
            lines.append(line)
    options = [{"name": name, "lines": lines} for name, lines in sorted(grouped.items())]
    (ROOT/"data/metro-stations.json").write_text(json.dumps(options, ensure_ascii=False, separators=(",", ":")))
    print(f'{len(result["stations"])} станций, {len(result["clubs"])} из {len(clubs)} кружков')
