const rawData = window.WORLD_BANK_DATA || [];

const metrics = {
  gdpPerCapita: "GDP per capita",
  gdpGrowth: "GDP growth",
  inflation: "Inflation rate",
  population: "Population",
  populationGrowth: "Population growth",
  lifeExpectancy: "Life expectancy",
  schoolEnrollment: "School enrollment",
  renewable: "Renewable energy consumption",
  electricity: "Access to electricity",
};

const metricMeta = {
  [metrics.gdpPerCapita]: { format: "currency", aggregate: "average", theme: "economy" },
  [metrics.gdpGrowth]: { format: "percent", aggregate: "average", theme: "economy" },
  [metrics.inflation]: { format: "percent", aggregate: "average", theme: "inflation" },
  [metrics.population]: { format: "population", aggregate: "sum", theme: "health" },
  [metrics.populationGrowth]: { format: "percent", aggregate: "average", theme: "health" },
  [metrics.lifeExpectancy]: { format: "years", aggregate: "average", theme: "health" },
  [metrics.schoolEnrollment]: { format: "percent", aggregate: "average", theme: "energy" },
  [metrics.renewable]: { format: "percent", aggregate: "average", theme: "energy" },
  [metrics.electricity]: { format: "percent", aggregate: "average", theme: "energy" },
};

const palette = ["#1f77b4", "#2ca02c", "#ff7f0e", "#d62728", "#17becf", "#7f7f7f", "#bcbd22"];
const pageRoot = document.getElementById("page-root");
const yearFilter = document.getElementById("year-filter");
const categoryFilter = document.getElementById("category-filter");
const countryFilter = document.getElementById("country-filter");
const pageNav = document.getElementById("page-nav");

const countryOrder = ["UK", "US", "China", "India", "Germany", "Brazil", "Japan"];
const countries = [...new Set(rawData.map((row) => row.Country))].sort(
  (a, b) => countryOrder.indexOf(a) - countryOrder.indexOf(b),
);
const years = [...new Set(rawData.map((row) => row.Year))].sort((a, b) => a - b);
const categories = ["All", ...new Set(rawData.map((row) => row.IndicatorCategory))];

const state = {
  page: "overview",
  year: Math.max(...years),
  countries: new Set(countries),
  category: "All",
};

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function selectedCountries() {
  return countries.filter((country) => state.countries.has(country));
}

function rowsFor(country, metric) {
  return rawData.filter((row) => row.Country === country && row.IndicatorName === metric && row.Value !== null);
}

function latestRow(country, metric, year = state.year) {
  return rowsFor(country, metric)
    .filter((row) => row.Year <= year)
    .sort((a, b) => b.Year - a.Year)[0] || null;
}

function valueFor(country, metric, year = state.year) {
  const row = latestRow(country, metric, year);
  return row ? row.Value : null;
}

function valuesForMetric(metric, year = state.year) {
  return selectedCountries()
    .map((country) => ({ country, value: valueFor(country, metric, year), row: latestRow(country, metric, year) }))
    .filter((item) => item.value !== null && Number.isFinite(item.value));
}

function aggregateMetric(metric, year = state.year) {
  const values = valuesForMetric(metric, year);
  if (!values.length) {
    return { value: null, yearLabel: "No data" };
  }
  const total = values.reduce((sum, item) => sum + item.value, 0);
  const meta = metricMeta[metric];
  const value = meta.aggregate === "sum" ? total : total / values.length;
  const yearsUsed = [...new Set(values.map((item) => item.row.Year))].sort();
  const yearLabel = yearsUsed.length === 1 ? String(yearsUsed[0]) : `Latest <= ${year}`;
  return { value, yearLabel };
}

function formatValue(value, metric) {
  if (value === null || !Number.isFinite(value)) {
    return "No data";
  }
  const type = metricMeta[metric]?.format || "number";
  if (type === "currency") {
    return `$${Math.round(value).toLocaleString("en-US")}`;
  }
  if (type === "population") {
    if (Math.abs(value) >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2)}B`;
    if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
    return Math.round(value).toLocaleString("en-US");
  }
  if (type === "percent") return `${value.toFixed(1)}%`;
  if (type === "years") return `${value.toFixed(1)} yrs`;
  return value.toLocaleString("en-US", { maximumFractionDigits: 1 });
}

function formatShort(value, metric) {
  if (value === null || !Number.isFinite(value)) return "";
  const type = metricMeta[metric]?.format || "number";
  if (type === "currency") return Math.abs(value) >= 1000 ? `$${Math.round(value / 1000)}k` : `$${Math.round(value)}`;
  if (type === "population") return Math.abs(value) >= 1_000_000_000 ? `${(value / 1_000_000_000).toFixed(1)}B` : `${(value / 1_000_000).toFixed(0)}M`;
  if (type === "percent") return `${value.toFixed(1)}%`;
  if (type === "years") return value.toFixed(1);
  return value.toFixed(1);
}

function scale(value, domainMin, domainMax, rangeMin, rangeMax) {
  if (domainMax === domainMin) return (rangeMin + rangeMax) / 2;
  return rangeMin + ((value - domainMin) / (domainMax - domainMin)) * (rangeMax - rangeMin);
}

function extent(values) {
  const clean = values.filter((value) => Number.isFinite(value));
  if (!clean.length) return [0, 1];
  let min = Math.min(...clean);
  let max = Math.max(...clean);
  if (min === max) {
    min -= Math.abs(min || 1) * 0.1;
    max += Math.abs(max || 1) * 0.1;
  }
  return [min, max];
}

function frame(title, inner) {
  return `<svg viewBox="0 0 720 300" role="img" aria-label="${escapeHtml(title)}">${inner}</svg>`;
}

function card(metric, label = metric) {
  const result = aggregateMetric(metric);
  const theme = metricMeta[metric]?.theme || "economy";
  return `
    <article class="kpi-card ${theme}">
      <p class="kpi-label">${escapeHtml(label)}</p>
      <p class="kpi-value">${escapeHtml(formatValue(result.value, metric))}</p>
      <p class="kpi-subtitle">${escapeHtml(result.yearLabel)} for selected countries</p>
    </article>
  `;
}

function pageHeading(title, purpose) {
  return `
    <section class="page-heading">
      <div>
        <h2>${escapeHtml(title)}</h2>
        <p>${escapeHtml(purpose)}</p>
      </div>
      <div class="source-note">World Bank Indicators API, ${Math.min(...years)}-${Math.max(...years)}</div>
    </section>
  `;
}

function chartCard(title, body) {
  return `<section class="chart-card"><h3>${escapeHtml(title)}</h3>${body}</section>`;
}

function insightCard(title, text) {
  return `<article class="insight-card"><h3>${escapeHtml(title)}</h3><p>${text}</p></article>`;
}

function trendFor(metric, countriesToUse = selectedCountries()) {
  return countriesToUse.map((country, index) => ({
    label: country,
    color: palette[index % palette.length],
    points: years
      .map((year) => {
        const exact = rowsFor(country, metric).find((row) => row.Year === year);
        return exact && exact.Value !== null ? { x: year, y: exact.Value } : null;
      })
      .filter(Boolean),
  }));
}

function averageTrend(metric) {
  return [
    {
      label: "Selected countries",
      color: metric === metrics.inflation ? "#ff7f0e" : "#1f77b4",
      points: years
        .map((year) => {
          const values = selectedCountries()
            .map((country) => valueFor(country, metric, year))
            .filter((value) => value !== null && Number.isFinite(value));
          if (!values.length) return null;
          return { x: year, y: values.reduce((sum, value) => sum + value, 0) / values.length };
        })
        .filter(Boolean),
    },
  ];
}

function lineChart(title, seriesList, metric) {
  const points = seriesList.flatMap((series) => series.points);
  if (!points.length) return `<div class="empty">No data available</div>`;

  const [minY, maxY] = extent(points.map((point) => point.y));
  const minX = Math.min(...years);
  const maxX = Math.max(...years);
  const left = 58;
  const right = 625;
  const top = 26;
  const bottom = 248;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => minY + (maxY - minY) * ratio);

  const grid = ticks
    .map((tick) => {
      const y = scale(tick, minY, maxY, bottom, top);
      return `<line class="grid-line" x1="${left}" y1="${y}" x2="${right}" y2="${y}"></line><text class="tick-label" x="8" y="${y + 4}">${escapeHtml(formatShort(tick, metric))}</text>`;
    })
    .join("");

  const paths = seriesList
    .map((series) => {
      const d = series.points
        .map((point, index) => {
          const x = scale(point.x, minX, maxX, left, right);
          const y = scale(point.y, minY, maxY, bottom, top);
          return `${index === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
        })
        .join(" ");
      return `<path d="${d}" fill="none" stroke="${series.color}" stroke-width="3" stroke-linecap="round"></path>`;
    })
    .join("");

  const legend = seriesList
    .map((series, index) => {
      const y = 38 + index * 18;
      return `<circle cx="646" cy="${y}" r="5" fill="${series.color}"></circle><text class="legend-label" x="658" y="${y + 4}">${escapeHtml(series.label)}</text>`;
    })
    .join("");

  const yearLabels = [minX, Math.round((minX + maxX) / 2), maxX]
    .map((year) => `<text class="tick-label" x="${scale(year, minX, maxX, left, right) - 12}" y="276">${year}</text>`)
    .join("");

  return frame(title, `${grid}<line class="axis" x1="${left}" y1="${bottom}" x2="${right}" y2="${bottom}"></line><line class="axis" x1="${left}" y1="${top}" x2="${left}" y2="${bottom}"></line>${paths}${legend}${yearLabels}`);
}

function barChart(title, items, metric, color = "#1f77b4") {
  const values = items.map((item) => item.value).filter((value) => Number.isFinite(value));
  if (!values.length) return `<div class="empty">No data available</div>`;

  const maxValue = Math.max(...values, 0);
  const left = 58;
  const right = 690;
  const top = 28;
  const bottom = 238;
  const width = right - left;
  const slot = width / items.length;
  const barWidth = Math.min(54, slot * 0.62);

  const bars = items
    .map((item, index) => {
      const height = scale(Math.max(item.value, 0), 0, maxValue || 1, 0, bottom - top);
      const x = left + index * slot + (slot - barWidth) / 2;
      const y = bottom - height;
      return `<rect x="${x}" y="${y}" width="${barWidth}" height="${height}" fill="${color}" rx="4"></rect><text class="tick-label" x="${x + barWidth / 2 - 18}" y="266">${escapeHtml(item.country)}</text><text class="point-label" x="${x}" y="${Math.max(18, y - 7)}">${escapeHtml(formatShort(item.value, metric))}</text>`;
    })
    .join("");

  return frame(title, `<line class="axis" x1="${left}" y1="${bottom}" x2="${right}" y2="${bottom}"></line><text class="tick-label" x="8" y="${top + 4}">${escapeHtml(formatShort(maxValue, metric))}</text><text class="tick-label" x="8" y="${bottom + 4}">0</text>${bars}`);
}

function groupedBarChart(title, groups, metricList) {
  const allValues = groups.flatMap((group) => metricList.map((metric) => group[metric]).filter((value) => value !== null));
  if (!allValues.length) return `<div class="empty">No data available</div>`;

  const left = 54;
  const right = 690;
  const top = 28;
  const bottom = 238;
  const maxValue = Math.max(...allValues, 0);
  const slot = (right - left) / groups.length;
  const barWidth = Math.min(22, slot / (metricList.length + 1));

  const bars = groups
    .map((group, groupIndex) => {
      const baseX = left + groupIndex * slot + slot / 2 - (barWidth * metricList.length) / 2;
      const groupBars = metricList
        .map((metric, metricIndex) => {
          const value = group[metric];
          if (value === null) return "";
          const height = scale(value, 0, maxValue || 1, 0, bottom - top);
          const x = baseX + metricIndex * barWidth;
          const y = bottom - height;
          return `<rect x="${x}" y="${y}" width="${barWidth - 2}" height="${height}" fill="${palette[metricIndex]}" rx="3"></rect>`;
        })
        .join("");
      return `${groupBars}<text class="tick-label" x="${left + groupIndex * slot + slot / 2 - 18}" y="266">${escapeHtml(group.country)}</text>`;
    })
    .join("");

  const legend = metricList
    .map((metric, index) => `<rect x="${75 + index * 210}" y="10" width="10" height="10" fill="${palette[index]}" rx="2"></rect><text class="legend-label" x="${91 + index * 210}" y="20">${escapeHtml(metric)}</text>`)
    .join("");

  return frame(title, `${legend}<line class="axis" x1="${left}" y1="${bottom}" x2="${right}" y2="${bottom}"></line><text class="tick-label" x="8" y="${top + 4}">${escapeHtml(formatShort(maxValue, metricList[0]))}</text>${bars}`);
}

function comboChart(title) {
  const growthSeries = years
    .map((year) => {
      const values = selectedCountries().map((country) => valueFor(country, metrics.gdpGrowth, year)).filter((value) => value !== null);
      return values.length ? { year, value: values.reduce((sum, value) => sum + value, 0) / values.length } : null;
    })
    .filter(Boolean);
  const inflationSeries = years
    .map((year) => {
      const values = selectedCountries().map((country) => valueFor(country, metrics.inflation, year)).filter((value) => value !== null);
      return values.length ? { year, value: values.reduce((sum, value) => sum + value, 0) / values.length } : null;
    })
    .filter(Boolean);
  const allValues = [...growthSeries, ...inflationSeries].map((point) => point.value);
  if (!allValues.length) return `<div class="empty">No data available</div>`;

  const [minY, maxY] = extent(allValues);
  const left = 58;
  const right = 625;
  const top = 26;
  const bottom = 248;
  const barWidth = 18;
  const minYear = Math.min(...years);
  const maxYear = Math.max(...years);
  const bars = growthSeries
    .map((point) => {
      const x = scale(point.year, minYear, maxYear, left, right) - barWidth / 2;
      const zero = scale(0, minY, maxY, bottom, top);
      const y = scale(point.value, minY, maxY, bottom, top);
      return `<rect x="${x}" y="${Math.min(zero, y)}" width="${barWidth}" height="${Math.abs(zero - y)}" fill="#1f77b4" rx="3"></rect>`;
    })
    .join("");
  const linePath = inflationSeries
    .map((point, index) => `${index === 0 ? "M" : "L"} ${scale(point.year, minYear, maxYear, left, right).toFixed(1)} ${scale(point.value, minY, maxY, bottom, top).toFixed(1)}`)
    .join(" ");

  return frame(title, `<line class="axis" x1="${left}" y1="${bottom}" x2="${right}" y2="${bottom}"></line><line class="axis" x1="${left}" y1="${top}" x2="${left}" y2="${bottom}"></line><text class="tick-label" x="8" y="${top + 4}">${escapeHtml(formatShort(maxY, metrics.gdpGrowth))}</text><text class="tick-label" x="8" y="${bottom + 4}">${escapeHtml(formatShort(minY, metrics.gdpGrowth))}</text>${bars}<path d="${linePath}" fill="none" stroke="#ff7f0e" stroke-width="3" stroke-linecap="round"></path><rect x="646" y="34" width="10" height="10" fill="#1f77b4" rx="2"></rect><text class="legend-label" x="662" y="44">GDP growth</text><circle cx="651" cy="66" r="5" fill="#ff7f0e"></circle><text class="legend-label" x="662" y="70">Inflation</text>`);
}

function scatterChart(title, xMetric, yMetric, sizeMetric = null) {
  const points = selectedCountries()
    .map((country, index) => ({
      country,
      x: valueFor(country, xMetric),
      y: valueFor(country, yMetric),
      size: sizeMetric ? valueFor(country, sizeMetric) : 1,
      color: palette[index % palette.length],
    }))
    .filter((point) => point.x !== null && point.y !== null);
  if (!points.length) return `<div class="empty">No data available</div>`;

  const [minX, maxX] = extent(points.map((point) => point.x));
  const [minY, maxY] = extent(points.map((point) => point.y));
  const [minSize, maxSize] = extent(points.map((point) => point.size || 1));
  const left = 72;
  const right = 650;
  const top = 28;
  const bottom = 238;
  const circles = points
    .map((point) => {
      const x = scale(point.x, minX, maxX, left, right);
      const y = scale(point.y, minY, maxY, bottom, top);
      const r = sizeMetric ? scale(point.size, minSize, maxSize, 7, 22) : 10;
      return `<circle cx="${x}" cy="${y}" r="${r}" fill="${point.color}" opacity="0.78"></circle><text class="point-label" x="${x + r + 3}" y="${y + 4}">${escapeHtml(point.country)}</text>`;
    })
    .join("");

  return frame(title, `<line class="axis" x1="${left}" y1="${bottom}" x2="${right}" y2="${bottom}"></line><line class="axis" x1="${left}" y1="${top}" x2="${left}" y2="${bottom}"></line><text class="tick-label" x="${left}" y="276">${escapeHtml(xMetric)}</text><text class="tick-label" x="8" y="${top + 4}">${escapeHtml(formatShort(maxY, yMetric))}</text><text class="tick-label" x="8" y="${bottom + 4}">${escapeHtml(formatShort(minY, yMetric))}</text>${circles}`);
}

function bubbleMap(title, sizeMetric = metrics.population) {
  const points = selectedCountries()
    .map((country, index) => {
      const row = rawData.find((item) => item.Country === country);
      return { country, lat: row?.Latitude, lon: row?.Longitude, size: valueFor(country, sizeMetric), color: palette[index % palette.length] };
    })
    .filter((point) => point.lat !== null && point.lon !== null && point.size !== null);
  if (!points.length) return `<div class="empty">No data available</div>`;

  const [minSize, maxSize] = extent(points.map((point) => point.size));
  const mapPoints = points
    .map((point) => {
      const x = scale(point.lon, -180, 180, 70, 650);
      const y = scale(point.lat, -60, 80, 238, 32);
      const r = scale(point.size, minSize, maxSize, 7, 28);
      return `<circle cx="${x}" cy="${y}" r="${r}" fill="${point.color}" opacity="0.76"></circle><text class="point-label" x="${x + r + 4}" y="${y + 4}">${escapeHtml(point.country)}</text>`;
    })
    .join("");
  const grid = [-120, -60, 0, 60, 120]
    .map((lon) => `<line class="grid-line" x1="${scale(lon, -180, 180, 70, 650)}" y1="32" x2="${scale(lon, -180, 180, 70, 650)}" y2="238"></line>`)
    .join("");

  return frame(title, `<rect x="70" y="32" width="580" height="206" fill="#eef6fb" stroke="#d9e2ec" rx="8"></rect>${grid}<line class="grid-line" x1="70" y1="${scale(0, -60, 80, 238, 32)}" x2="650" y2="${scale(0, -60, 80, 238, 32)}"></line>${mapPoints}<text class="tick-label" x="72" y="264">Bubble size: ${escapeHtml(sizeMetric)}</text>`);
}

function metricForCategory() {
  if (state.category === "Economy") return metrics.gdpPerCapita;
  if (state.category === "Population & Health") return metrics.lifeExpectancy;
  if (state.category === "Education & Energy") return metrics.renewable;
  return metrics.gdpPerCapita;
}

function topAndBottom(metric) {
  const values = valuesForMetric(metric).sort((a, b) => b.value - a.value);
  if (!values.length) return null;
  return { top: values[0], bottom: values[values.length - 1] };
}

function overviewInsights() {
  const gdp = topAndBottom(metrics.gdpPerCapita);
  const life = topAndBottom(metrics.lifeExpectancy);
  if (!gdp || !life) return insightCard("Overview", "Select at least one country to show insights.");
  return insightCard(
    "Key finding",
    `<strong>${escapeHtml(gdp.top.country)}</strong> has the highest GDP per capita among the selected countries at ${escapeHtml(formatValue(gdp.top.value, metrics.gdpPerCapita))}. <strong>${escapeHtml(life.top.country)}</strong> leads life expectancy at ${escapeHtml(formatValue(life.top.value, metrics.lifeExpectancy))}.`,
  );
}

function economyInsights() {
  const growth = topAndBottom(metrics.gdpGrowth);
  const inflation = topAndBottom(metrics.inflation);
  if (!growth || !inflation) return insightCard("Economy", "Select at least one country to show economic insights.");
  return insightCard(
    "Economy",
    `<strong>${escapeHtml(growth.top.country)}</strong> has the strongest GDP growth at ${escapeHtml(formatValue(growth.top.value, metrics.gdpGrowth))}; <strong>${escapeHtml(inflation.top.country)}</strong> has the highest inflation at ${escapeHtml(formatValue(inflation.top.value, metrics.inflation))}.`,
  );
}

function populationInsights() {
  const population = topAndBottom(metrics.population);
  const life = topAndBottom(metrics.lifeExpectancy);
  if (!population || !life) return insightCard("Population & Health", "Select at least one country to show population insights.");
  return insightCard(
    "Population & Health",
    `<strong>${escapeHtml(population.top.country)}</strong> has the largest population at ${escapeHtml(formatValue(population.top.value, metrics.population))}. <strong>${escapeHtml(life.bottom.country)}</strong> has the lowest life expectancy among the selected countries at ${escapeHtml(formatValue(life.bottom.value, metrics.lifeExpectancy))}.`,
  );
}

function educationInsights() {
  const renewable = topAndBottom(metrics.renewable);
  if (!renewable) return insightCard("Education & Energy", "Select at least one country to show education and energy insights.");
  return insightCard(
    "Education & Energy",
    `<strong>${escapeHtml(renewable.top.country)}</strong> has the highest renewable energy consumption share at ${escapeHtml(formatValue(renewable.top.value, metrics.renewable))}. Electricity access is close to universal for most selected countries in the latest available data.`,
  );
}

function renderOverview() {
  const focusMetric = metricForCategory();
  pageRoot.innerHTML = `
    ${pageHeading("Executive Overview", "Quick summary of selected countries.")}
    <section class="kpi-row">
      ${card(metrics.gdpPerCapita)}
      ${card(metrics.gdpGrowth)}
      ${card(metrics.inflation)}
      ${card(metrics.population)}
      ${card(metrics.lifeExpectancy)}
      ${card(metrics.renewable)}
    </section>
    <section class="chart-grid">
      ${chartCard(`Overall trend: ${focusMetric}`, lineChart(`Overall trend: ${focusMetric}`, averageTrend(focusMetric), focusMetric))}
      ${chartCard(`Country comparison: ${focusMetric}`, barChart(`Country comparison: ${focusMetric}`, valuesForMetric(focusMetric), focusMetric, "#1f77b4"))}
    </section>
    <section class="bottom-grid">
      ${chartCard("Geographic view", bubbleMap("Geographic view", metrics.population))}
      <section class="insight-list">${overviewInsights()}</section>
    </section>
  `;
}

function renderEconomy() {
  pageRoot.innerHTML = `
    ${pageHeading("Economic Analysis", "Compare economic performance across selected countries.")}
    <section class="kpi-row">
      ${card(metrics.gdpPerCapita)}
      ${card(metrics.gdpGrowth)}
      ${card(metrics.inflation)}
    </section>
    <section class="chart-grid">
      ${chartCard("GDP per capita by country", barChart("GDP per capita by country", valuesForMetric(metrics.gdpPerCapita), metrics.gdpPerCapita, "#1f77b4"))}
      ${chartCard("GDP growth over time", lineChart("GDP growth over time", trendFor(metrics.gdpGrowth), metrics.gdpGrowth))}
    </section>
    <section class="bottom-grid">
      ${chartCard("GDP growth and inflation", comboChart("GDP growth and inflation"))}
      <section class="insight-list">${economyInsights()}</section>
    </section>
  `;
}

function renderPopulation() {
  pageRoot.innerHTML = `
    ${pageHeading("Population & Health", "Show social development through population and life expectancy.")}
    <section class="kpi-row">
      ${card(metrics.population)}
      ${card(metrics.populationGrowth)}
      ${card(metrics.lifeExpectancy)}
    </section>
    <section class="chart-grid">
      ${chartCard("Life expectancy trend", lineChart("Life expectancy trend", trendFor(metrics.lifeExpectancy), metrics.lifeExpectancy))}
      ${chartCard("Latest life expectancy comparison", barChart("Latest life expectancy comparison", valuesForMetric(metrics.lifeExpectancy), metrics.lifeExpectancy, "#17becf"))}
    </section>
    <section class="bottom-grid">
      ${chartCard("Population vs life expectancy", scatterChart("Population vs life expectancy", metrics.population, metrics.lifeExpectancy, metrics.gdpPerCapita))}
      <section class="insight-list">${populationInsights()}</section>
    </section>
  `;
}

function renderEducation() {
  const groups = selectedCountries().map((country) => ({
    country,
    [metrics.schoolEnrollment]: valueFor(country, metrics.schoolEnrollment),
    [metrics.electricity]: valueFor(country, metrics.electricity),
  }));
  pageRoot.innerHTML = `
    ${pageHeading("Education & Energy", "Compare long-term development factors.")}
    <section class="kpi-row">
      ${card(metrics.schoolEnrollment)}
      ${card(metrics.renewable)}
      ${card(metrics.electricity)}
    </section>
    <section class="chart-grid">
      ${chartCard("School enrollment and electricity access", groupedBarChart("School enrollment and electricity access", groups, [metrics.schoolEnrollment, metrics.electricity]))}
      ${chartCard("Renewable energy over time", lineChart("Renewable energy over time", trendFor(metrics.renewable), metrics.renewable))}
    </section>
    <section class="bottom-grid">
      ${chartCard("Access to electricity by country", barChart("Access to electricity by country", valuesForMetric(metrics.electricity), metrics.electricity, "#2ca02c"))}
      <section class="insight-list">${educationInsights()}</section>
    </section>
  `;
}

function renderInsights() {
  pageRoot.innerHTML = `
    ${pageHeading("Correlation & Insights", "Explain relationships in the data.")}
    <section class="chart-grid three">
      ${chartCard("GDP per capita vs life expectancy", scatterChart("GDP per capita vs life expectancy", metrics.gdpPerCapita, metrics.lifeExpectancy, metrics.population))}
      ${chartCard("Inflation vs GDP growth", scatterChart("Inflation vs GDP growth", metrics.inflation, metrics.gdpGrowth, metrics.population))}
      ${chartCard("Renewable energy vs GDP per capita", scatterChart("Renewable energy vs GDP per capita", metrics.renewable, metrics.gdpPerCapita, metrics.population))}
    </section>
    <section class="insight-list">
      ${overviewInsights()}
      ${economyInsights()}
      ${populationInsights()}
      ${educationInsights()}
      ${insightCard("Recommendation", "Use the same year slicer for country comparisons, and show latest available year when indicators stop before 2024. Scatter plots are useful for patterns, not proof of causation.")}
    </section>
  `;
}

function render() {
  const pageRenderers = {
    overview: renderOverview,
    economy: renderEconomy,
    population: renderPopulation,
    education: renderEducation,
    insights: renderInsights,
  };
  pageRenderers[state.page]();
}

function renderControls() {
  yearFilter.innerHTML = years
    .slice()
    .reverse()
    .map((year) => `<option value="${year}" ${year === state.year ? "selected" : ""}>${year}</option>`)
    .join("");
  categoryFilter.innerHTML = categories
    .map((category) => `<option value="${escapeHtml(category)}" ${category === state.category ? "selected" : ""}>${escapeHtml(category)}</option>`)
    .join("");
  countryFilter.innerHTML = countries
    .map(
      (country) => `
        <label>
          <input type="checkbox" value="${escapeHtml(country)}" ${state.countries.has(country) ? "checked" : ""}>
          ${escapeHtml(country)}
        </label>
      `,
    )
    .join("");
}

yearFilter.addEventListener("change", (event) => {
  state.year = Number(event.target.value);
  render();
});

categoryFilter.addEventListener("change", (event) => {
  state.category = event.target.value;
  render();
});

countryFilter.addEventListener("change", (event) => {
  const country = event.target.value;
  if (event.target.checked) {
    state.countries.add(country);
  } else if (state.countries.size > 1) {
    state.countries.delete(country);
  } else {
    event.target.checked = true;
  }
  render();
});

pageNav.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-page]");
  if (!button) return;
  state.page = button.dataset.page;
  [...pageNav.querySelectorAll("button")].forEach((item) => item.classList.toggle("active", item === button));
  render();
});

renderControls();
render();
