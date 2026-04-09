# API Source Note

The workspace includes `API Document.pdf`, which documents the World Bank Documents & Reports API:

```text
https://search.worldbank.org/api/v3/wds
```

That API is useful for searching public World Bank documents, reports, titles, publication dates, facets, and metadata.

This dashboard needs numerical time-series values for countries and indicators. For that reason, the data pipeline uses the World Bank Indicators API instead:

```text
https://api.worldbank.org/v2/country/{country_codes}/indicator/{indicator_code}?format=json&date=2010:2024
```

Example:

```text
https://api.worldbank.org/v2/country/GBR;USA;CHN;IND;DEU;BRA;JPN/indicator/NY.GDP.PCAP.CD?format=json&date=2010:2024&per_page=20000
```

This is the correct source for GDP per capita, GDP growth, inflation, population, life expectancy, school enrollment, renewable energy consumption, and access to electricity.
