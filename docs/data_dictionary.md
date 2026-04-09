# Data Dictionary

## Processed Files

### `data/processed/world_bank_development_indicators.csv`

Use this as the main fact table in Power BI.

| Column | Meaning |
| --- | --- |
| CountryCode | ISO3 country code, such as GBR or USA |
| Country | Short dashboard label, such as UK or US |
| OfficialCountryName | Official World Bank country name |
| Region | World Bank region |
| IncomeGroup | World Bank income group |
| Latitude | Country latitude from World Bank metadata |
| Longitude | Country longitude from World Bank metadata |
| Year | Observation year |
| IndicatorCode | World Bank indicator code |
| IndicatorName | Dashboard-friendly indicator name |
| IndicatorCategory | Economy, Population & Health, or Education & Energy |
| Unit | Unit of measurement |
| Value | Numeric indicator value |
| Source | Source label |

### `data/processed/country_dimension.csv`

Use this as the country lookup table.

Create a relationship:

```text
country_dimension[CountryCode] -> world_bank_development_indicators[CountryCode]
```

### `data/processed/latest_indicators_wide.csv`

Use this for quick checking or optional summary visuals. The main Power BI model should use the long fact table because it is better for slicers and reusable measures.

## Indicators

| Indicator | World Bank Code | Category | Unit |
| --- | --- | --- | --- |
| GDP per capita | NY.GDP.PCAP.CD | Economy | Current US$ |
| GDP growth | NY.GDP.MKTP.KD.ZG | Economy | Annual % |
| Inflation rate | FP.CPI.TOTL.ZG | Economy | Annual % |
| Population | SP.POP.TOTL | Population & Health | People |
| Population growth | SP.POP.GROW | Population & Health | Annual % |
| Life expectancy | SP.DYN.LE00.IN | Population & Health | Years |
| School enrollment | SE.SEC.ENRR | Education & Energy | Secondary gross % |
| Renewable energy consumption | EG.FEC.RNEW.ZS | Education & Energy | % of final energy consumption |
| Access to electricity | EG.ELC.ACCS.ZS | Education & Energy | % of population |
