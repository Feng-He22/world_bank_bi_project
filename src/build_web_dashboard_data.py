from __future__ import annotations

import csv
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data" / "processed" / "world_bank_development_indicators.csv"
TARGET = ROOT / "web_dashboard" / "dashboard_data.js"

KEEP_FIELDS = [
    "CountryCode",
    "Country",
    "OfficialCountryName",
    "Region",
    "IncomeGroup",
    "Latitude",
    "Longitude",
    "Year",
    "IndicatorCode",
    "IndicatorName",
    "IndicatorCategory",
    "Unit",
    "Value",
]


def as_number(value: str) -> float | int | None:
    if value == "":
        return None
    number = float(value)
    return int(number) if number.is_integer() else number


def main() -> int:
    if not SOURCE.exists():
        raise FileNotFoundError(f"Missing source CSV: {SOURCE}")

    rows = []
    with SOURCE.open("r", encoding="utf-8-sig", newline="") as file:
        reader = csv.DictReader(file)
        for row in reader:
            cleaned = {field: row[field] for field in KEEP_FIELDS}
            cleaned["Year"] = int(cleaned["Year"])
            cleaned["Latitude"] = as_number(cleaned["Latitude"])
            cleaned["Longitude"] = as_number(cleaned["Longitude"])
            cleaned["Value"] = as_number(cleaned["Value"])
            rows.append(cleaned)

    TARGET.parent.mkdir(parents=True, exist_ok=True)
    payload = json.dumps(rows, ensure_ascii=False, separators=(",", ":"))
    TARGET.write_text(f"window.WORLD_BANK_DATA={payload};\n", encoding="utf-8")
    print(f"Wrote {len(rows)} rows to {TARGET}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
