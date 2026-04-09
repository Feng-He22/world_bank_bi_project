# Power BI Dashboard Build Guide

## Global Layout

Use the same structure on each page:

1. Top row: page title on the left, slicers on the right.
2. Second row: 3 to 6 KPI cards.
3. Third row: main chart on the left, comparison chart on the right.
4. Bottom row: supporting chart or map on the left, insight text box on the right.

Recommended slicers:

- Country
- Year
- IndicatorCategory

Before building visuals, set `Value`, `Latitude`, and `Longitude` to decimal number and set `Year` to whole number in Power BI.

Use about 5 to 8 countries. The default country list is UK, US, China, India, Germany, Brazil, and Japan.

## Style

- Economy: blue
- Energy: green
- Inflation: orange or red
- Population and health: teal
- Background: neutral light gray or white
- Keep the same color mapping across all pages.
- Avoid overloading a page with too many countries, measures, or labels.

## Page 1: Executive Overview

Purpose: give a quick summary of the selected countries.

KPI cards:

- GDP per capita
- GDP growth
- Inflation rate
- Population
- Life expectancy
- Renewable energy consumption

Visuals:

- Line chart for overall trend
  - Axis: Year
  - Legend: IndicatorName or Country
  - Value: Selected indicator value
- Bar chart for country comparison
  - Axis: Country
  - Value: selected KPI measure
- Filled map or bubble map
  - Location: Country
  - Latitude/Longitude: country_dimension latitude and longitude
  - Size: Population or GDP per capita
- Text box: 3 headline observations for the selected year.

## Page 2: Economic Analysis

Purpose: compare economic performance.

KPI cards:

- GDP per capita
- GDP growth
- Inflation rate

Visuals:

- Clustered bar chart: GDP per capita by country
- Line chart: GDP growth over time by country
- Combo chart: GDP growth and inflation
  - Axis: Year
  - Column value: GDP growth
  - Line value: Inflation rate
- Insight text box: strongest growth, highest inflation, and income pattern.

## Page 3: Population & Health

Purpose: show social development.

KPI cards:

- Population
- Population growth
- Life expectancy

Visuals:

- Line chart: yearly trend for population and life expectancy
- Bar chart: latest comparison by country
- Scatter plot: population vs life expectancy
  - X-axis: Population
  - Y-axis: Life expectancy
  - Legend: Country
  - Size: GDP per capita or population
- Insight text box: ageing, population size, and health progress.

## Page 4: Education & Energy

Purpose: compare long-term development factors.

KPI cards:

- School enrollment
- Renewable energy consumption
- Access to electricity

Visuals:

- Grouped bar chart: school enrollment and electricity access by country
- Line chart: renewable energy trend over time
- Donut or pie chart only for a simple share comparison, for example renewable energy share by selected country group.
- Insight text box: education access, electricity access, and renewable energy differences.

## Page 5: Correlation & Insights

Purpose: explain relationships in the data.

Visuals:

- Scatter plot: GDP per capita vs life expectancy
- Scatter plot: inflation vs GDP growth
- Scatter plot: renewable energy consumption vs GDP per capita

Insight boxes:

1. Higher GDP per capita usually aligns with higher life expectancy, but the strength of the pattern should be checked by year.
2. Inflation and GDP growth can move differently across countries, so do not treat high inflation as automatic growth.
3. Renewable energy consumption is not only an income story; country energy mix and natural resources matter.
4. Large population countries can dominate totals, so compare per-capita and percentage indicators as well as absolute values.
5. For a cleaner presentation, show only 5 to 8 countries at a time.

Short recommendations:

- Use the year slicer to compare the same point in time across countries.
- Use line charts for trend questions and bar charts for ranking questions.
- Use scatter plots only when explaining relationships between two measures.
