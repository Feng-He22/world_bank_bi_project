# Global Development Dashboard Using World Bank Data

This BI project builds a Power BI dashboard for comparing selected countries with World Bank development indicators from 2010 to 2024.

## Project Scope

- Countries: UK, US, China, India, Germany, Brazil, Japan
- Source: World Bank Indicators API
- Main output: cleaned CSV files for Power BI, dashboard build guide, DAX measure guide, and a Power BI theme JSON
- Dashboard flow: Overview, Economy, Population & Health, Education & Energy, Insights

## Folder Structure

```text
BI project/
  data/
    raw/                 Raw API JSON responses
    processed/           Clean CSV files for Power BI
  docs/
    api_source_note.md
    dashboard_build_guide.md
    data_dictionary.md
    dax_measures.md
    insight_boxes.md
  powerbi/
    world-bank-theme.json
  src/
    build_web_dashboard_data.py
    fetch_world_bank_data.py
  web_dashboard/
    index.html
    app.js
    styles.css
    dashboard_data.js
  API Document.pdf
  world_bank_bi_project_overview.docx
```

## Option 1: Browser Dashboard Without Power BI

Open this file directly in a browser:

```text
web_dashboard/index.html
```

If you update the CSV data, rebuild the browser data file:

```powershell
python .\src\build_web_dashboard_data.py
```

The browser version includes the five dashboard pages, slicers for country/year/category, KPI cards, trend charts, comparison charts, bubble map, scatter plots, and insight boxes.

## Option 2: Power BI Build

1. Fetch and clean the data:

```powershell
python .\src\fetch_world_bank_data.py
```

2. Open Power BI Desktop.
3. Import `data/processed/world_bank_development_indicators.csv`.
4. Import `data/processed/country_dimension.csv`.
5. Create a relationship:
   - `country_dimension[CountryCode]` to `world_bank_development_indicators[CountryCode]`
6. Add DAX measures from `docs/dax_measures.md`.
7. Import the theme from `powerbi/world-bank-theme.json`.
8. Build the pages using `docs/dashboard_build_guide.md`.

## Suggested Dashboard Title

Global Development Dashboard Using World Bank Data

## Notes

The PDF currently in the workspace documents the World Bank Documents & Reports API. This project uses the World Bank Indicators API because the dashboard needs time-series indicator values such as GDP per capita, inflation, population, life expectancy, school enrollment, renewable energy, and access to electricity.
