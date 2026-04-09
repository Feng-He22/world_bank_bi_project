# DAX Measures

Assume the main fact table is named `world_bank_development_indicators`.

## Base Measure

```DAX
Indicator Value =
AVERAGE ( world_bank_development_indicators[Value] )
```

## KPI Measures

```DAX
GDP per capita =
CALCULATE (
    [Indicator Value],
    world_bank_development_indicators[IndicatorCode] = "NY.GDP.PCAP.CD"
)
```

```DAX
GDP growth =
CALCULATE (
    [Indicator Value],
    world_bank_development_indicators[IndicatorCode] = "NY.GDP.MKTP.KD.ZG"
)
```

```DAX
Inflation rate =
CALCULATE (
    [Indicator Value],
    world_bank_development_indicators[IndicatorCode] = "FP.CPI.TOTL.ZG"
)
```

```DAX
Population =
CALCULATE (
    [Indicator Value],
    world_bank_development_indicators[IndicatorCode] = "SP.POP.TOTL"
)
```

```DAX
Population growth =
CALCULATE (
    [Indicator Value],
    world_bank_development_indicators[IndicatorCode] = "SP.POP.GROW"
)
```

```DAX
Life expectancy =
CALCULATE (
    [Indicator Value],
    world_bank_development_indicators[IndicatorCode] = "SP.DYN.LE00.IN"
)
```

```DAX
School enrollment =
CALCULATE (
    [Indicator Value],
    world_bank_development_indicators[IndicatorCode] = "SE.SEC.ENRR"
)
```

```DAX
Renewable energy consumption =
CALCULATE (
    [Indicator Value],
    world_bank_development_indicators[IndicatorCode] = "EG.FEC.RNEW.ZS"
)
```

```DAX
Access to electricity =
CALCULATE (
    [Indicator Value],
    world_bank_development_indicators[IndicatorCode] = "EG.ELC.ACCS.ZS"
)
```

## Latest Available Year

Use this when the selected year has blanks for some indicators.

```DAX
Latest Available Year =
VAR CurrentIndicator =
    SELECTEDVALUE ( world_bank_development_indicators[IndicatorCode] )
RETURN
    CALCULATE (
        MAX ( world_bank_development_indicators[Year] ),
        FILTER (
            ALL ( world_bank_development_indicators ),
            world_bank_development_indicators[IndicatorCode] = CurrentIndicator
                && NOT ISBLANK ( world_bank_development_indicators[Value] )
        )
    )
```

## Formatting Suggestions

- GDP per capita: currency with 0 decimal places.
- GDP growth, inflation, population growth, renewable energy, school enrollment, and access to electricity: percentage with 1 decimal place.
- Population: whole number with display units set to millions or billions.
- Life expectancy: 1 decimal place.
