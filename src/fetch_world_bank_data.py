from __future__ import annotations

import argparse
import csv
import json
import sys
import time
from pathlib import Path
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen


BASE_URL = "https://api.worldbank.org/v2"

DEFAULT_COUNTRIES = {
    "GBR": "UK",
    "USA": "US",
    "CHN": "China",
    "IND": "India",
    "DEU": "Germany",
    "BRA": "Brazil",
    "JPN": "Japan",
}

INDICATORS = [
    {
        "code": "NY.GDP.PCAP.CD",
        "name": "GDP per capita",
        "unit": "Current US$",
        "category": "Economy",
    },
    {
        "code": "NY.GDP.MKTP.KD.ZG",
        "name": "GDP growth",
        "unit": "Annual %",
        "category": "Economy",
    },
    {
        "code": "FP.CPI.TOTL.ZG",
        "name": "Inflation rate",
        "unit": "Annual %",
        "category": "Economy",
    },
    {
        "code": "SP.POP.TOTL",
        "name": "Population",
        "unit": "People",
        "category": "Population & Health",
    },
    {
        "code": "SP.POP.GROW",
        "name": "Population growth",
        "unit": "Annual %",
        "category": "Population & Health",
    },
    {
        "code": "SP.DYN.LE00.IN",
        "name": "Life expectancy",
        "unit": "Years",
        "category": "Population & Health",
    },
    {
        "code": "SE.SEC.ENRR",
        "name": "School enrollment",
        "unit": "Secondary gross %",
        "category": "Education & Energy",
    },
    {
        "code": "EG.FEC.RNEW.ZS",
        "name": "Renewable energy consumption",
        "unit": "% of final energy consumption",
        "category": "Education & Energy",
    },
    {
        "code": "EG.ELC.ACCS.ZS",
        "name": "Access to electricity",
        "unit": "% of population",
        "category": "Education & Energy",
    },
]


def fetch_json(url: str, retries: int = 3, delay_seconds: float = 1.5) -> Any:
    headers = {"User-Agent": "global-development-bi-project/1.0"}
    request = Request(url, headers=headers)

    for attempt in range(1, retries + 1):
        try:
            with urlopen(request, timeout=60) as response:
                return json.loads(response.read().decode("utf-8"))
        except (HTTPError, URLError, TimeoutError) as exc:
            if attempt == retries:
                raise RuntimeError(f"Failed to fetch {url}: {exc}") from exc
            time.sleep(delay_seconds * attempt)

    raise RuntimeError(f"Failed to fetch {url}")


def api_url(path: str, params: dict[str, str | int]) -> str:
    return f"{BASE_URL}{path}?{urlencode(params)}"


def fetch_country_metadata(country_codes: list[str]) -> dict[str, dict[str, Any]]:
    url = api_url(
        f"/country/{';'.join(country_codes)}",
        {"format": "json", "per_page": 200},
    )
    response = fetch_json(url)
    countries = response[1] if isinstance(response, list) and len(response) > 1 else []

    metadata: dict[str, dict[str, Any]] = {}
    for country in countries:
        code = country.get("id", "")
        metadata[code] = {
            "CountryCode": code,
            "Country": DEFAULT_COUNTRIES.get(code, country.get("name", code)),
            "OfficialCountryName": country.get("name", ""),
            "Iso2Code": country.get("iso2Code", ""),
            "Region": nested_value(country, "region"),
            "IncomeGroup": nested_value(country, "incomeLevel"),
            "Latitude": country.get("latitude", ""),
            "Longitude": country.get("longitude", ""),
        }

    for code in country_codes:
        metadata.setdefault(
            code,
            {
                "CountryCode": code,
                "Country": DEFAULT_COUNTRIES.get(code, code),
                "OfficialCountryName": DEFAULT_COUNTRIES.get(code, code),
                "Iso2Code": "",
                "Region": "",
                "IncomeGroup": "",
                "Latitude": "",
                "Longitude": "",
            },
        )

    return metadata


def nested_value(record: dict[str, Any], key: str) -> str:
    value = record.get(key, {})
    if isinstance(value, dict):
        return value.get("value", "")
    return str(value) if value is not None else ""


def fetch_indicator_series(
    country_codes: list[str],
    indicator: dict[str, str],
    start_year: int,
    end_year: int,
) -> tuple[list[dict[str, Any]], Any]:
    url = api_url(
        f"/country/{';'.join(country_codes)}/indicator/{indicator['code']}",
        {
            "format": "json",
            "date": f"{start_year}:{end_year}",
            "per_page": 20000,
        },
    )
    response = fetch_json(url)
    observations = response[1] if isinstance(response, list) and len(response) > 1 else []

    rows: list[dict[str, Any]] = []
    for item in observations:
        country_code = item.get("countryiso3code") or nested_value(item, "country")
        value = item.get("value")
        rows.append(
            {
                "CountryCode": country_code,
                "Year": int(item.get("date")),
                "IndicatorCode": indicator["code"],
                "IndicatorName": indicator["name"],
                "IndicatorCategory": indicator["category"],
                "Unit": indicator["unit"],
                "Value": "" if value is None else value,
                "Source": "World Bank Indicators API",
            }
        )

    return rows, response


def write_csv(path: Path, rows: list[dict[str, Any]], fieldnames: list[str]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8-sig") as file:
        writer = csv.DictWriter(file, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)


def write_json(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as file:
        json.dump(payload, file, ensure_ascii=False, indent=2)


def add_country_metadata(
    indicator_rows: list[dict[str, Any]],
    metadata: dict[str, dict[str, Any]],
) -> list[dict[str, Any]]:
    enriched: list[dict[str, Any]] = []
    for row in indicator_rows:
        country = metadata.get(row["CountryCode"], {})
        enriched.append(
            {
                "CountryCode": row["CountryCode"],
                "Country": country.get("Country", row["CountryCode"]),
                "OfficialCountryName": country.get("OfficialCountryName", ""),
                "Region": country.get("Region", ""),
                "IncomeGroup": country.get("IncomeGroup", ""),
                "Latitude": country.get("Latitude", ""),
                "Longitude": country.get("Longitude", ""),
                "Year": row["Year"],
                "IndicatorCode": row["IndicatorCode"],
                "IndicatorName": row["IndicatorName"],
                "IndicatorCategory": row["IndicatorCategory"],
                "Unit": row["Unit"],
                "Value": row["Value"],
                "Source": row["Source"],
            }
        )
    return enriched


def create_latest_wide(
    rows: list[dict[str, Any]],
    metadata: dict[str, dict[str, Any]],
    country_codes: list[str],
) -> list[dict[str, Any]]:
    latest_lookup: dict[tuple[str, str], dict[str, Any]] = {}
    for row in rows:
        if row["Value"] == "":
            continue
        key = (row["CountryCode"], row["IndicatorName"])
        current = latest_lookup.get(key)
        if current is None or int(row["Year"]) > int(current["Year"]):
            latest_lookup[key] = row

    output: list[dict[str, Any]] = []
    for code in country_codes:
        country = metadata[code]
        wide_row: dict[str, Any] = {
            "CountryCode": code,
            "Country": country["Country"],
            "OfficialCountryName": country["OfficialCountryName"],
            "Region": country["Region"],
            "IncomeGroup": country["IncomeGroup"],
            "Latitude": country["Latitude"],
            "Longitude": country["Longitude"],
        }
        for indicator in INDICATORS:
            latest = latest_lookup.get((code, indicator["name"]))
            wide_row[indicator["name"]] = "" if latest is None else latest["Value"]
            wide_row[f"{indicator['name']} Year"] = "" if latest is None else latest["Year"]
        output.append(wide_row)
    return output


def country_dimension_rows(
    metadata: dict[str, dict[str, Any]],
    country_codes: list[str],
) -> list[dict[str, Any]]:
    return [metadata[code] for code in country_codes]


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Fetch World Bank development indicators for the BI dashboard.",
    )
    parser.add_argument("--start-year", type=int, default=2010)
    parser.add_argument("--end-year", type=int, default=2024)
    parser.add_argument(
        "--countries",
        default=",".join(DEFAULT_COUNTRIES.keys()),
        help="Comma-separated ISO3 country codes.",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=Path(__file__).resolve().parents[1],
        help="Project root output directory.",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    if args.start_year > args.end_year:
        print("Start year must be less than or equal to end year.", file=sys.stderr)
        return 2

    country_codes = [code.strip().upper() for code in args.countries.split(",") if code.strip()]
    root = args.output_dir
    raw_dir = root / "data" / "raw"
    processed_dir = root / "data" / "processed"

    print(f"Fetching country metadata for {', '.join(country_codes)}")
    metadata = fetch_country_metadata(country_codes)

    all_rows: list[dict[str, Any]] = []
    for indicator in INDICATORS:
        print(f"Fetching {indicator['name']} ({indicator['code']})")
        rows, raw_response = fetch_indicator_series(
            country_codes,
            indicator,
            args.start_year,
            args.end_year,
        )
        write_json(raw_dir / f"{indicator['code']}.json", raw_response)
        all_rows.extend(rows)

    enriched_rows = add_country_metadata(all_rows, metadata)
    enriched_rows.sort(
        key=lambda row: (
            country_codes.index(row["CountryCode"])
            if row["CountryCode"] in country_codes
            else len(country_codes),
            row["IndicatorName"],
            row["Year"],
        )
    )

    fact_fields = [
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
        "Source",
    ]
    write_csv(
        processed_dir / "world_bank_development_indicators.csv",
        enriched_rows,
        fact_fields,
    )

    dim_fields = [
        "CountryCode",
        "Country",
        "OfficialCountryName",
        "Iso2Code",
        "Region",
        "IncomeGroup",
        "Latitude",
        "Longitude",
    ]
    write_csv(
        processed_dir / "country_dimension.csv",
        country_dimension_rows(metadata, country_codes),
        dim_fields,
    )

    latest_rows = create_latest_wide(enriched_rows, metadata, country_codes)
    latest_fields = list(latest_rows[0].keys()) if latest_rows else []
    write_csv(
        processed_dir / "latest_indicators_wide.csv",
        latest_rows,
        latest_fields,
    )

    print(f"Wrote {len(enriched_rows)} fact rows to {processed_dir}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
