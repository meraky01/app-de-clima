const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const FAVORITES_KEY = "app-de-clima-favoritos";
const UNIT_KEY = "app-de-clima-unidade";

// Códigos de tempo da OMM (WMO) usados pela Open-Meteo.
const CONDITIONS = [
  [[0], "Céu limpo", "☀️"],
  [[1, 2], "Parcialmente nublado", "⛅"],
  [[3], "Nublado", "☁️"],
  [[45, 48], "Neblina", "🌫️"],
  [[51, 53, 55, 56, 57], "Garoa", "🌦️"],
  [[61, 63, 65, 66, 67, 80, 81, 82], "Chuva", "🌧️"],
  [[71, 73, 75, 77, 85, 86], "Neve", "❄️"],
  [[95, 96, 99], "Tempestade", "⛈️"],
];

let unit = localStorage.getItem(UNIT_KEY) || "C";
let currentPlace = null;
let currentWeather = null;

const $ = (selector) => document.querySelector(selector);

function condition(code, isDay = 1) {
  const found = CONDITIONS.find(([codes]) => codes.includes(code));
  const [, label, icon] = found || [[], "Tempo instável", "🌡️"];
  return { label, icon: code === 0 && !isDay ? "🌙" : icon };
}

function convert(celsius) {
  return Math.round(unit === "F" ? celsius * 9 / 5 + 32 : celsius);
}

function temp(celsius) {
  return `${convert(celsius)}°`;
}

function setStatus(text) {
  $("#status").textContent = text;
}

async function searchCities(name) {
  const params = new URLSearchParams({ name, count: 6, language: "pt", format: "json" });
  const response = await fetch(`${GEO_URL}?${params}`);
  if (!response.ok) throw new Error("Busca falhou");
  const data = await response.json();
  return data.results || [];
}

async function fetchWeather(place) {
  const params = new URLSearchParams({
    latitude: place.latitude,
    longitude: place.longitude,
    timezone: "auto",
    forecast_days: 7,
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,surface_pressure",
    hourly: "temperature_2m,weather_code,precipitation_probability,is_day",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max",
  });
  const response = await fetch(`${FORECAST_URL}?${params}`);
  if (!response.ok) throw new Error("Clima indisponível");
  return response.json();
}

function favorites() {
  try { return JSON.parse(localStorage.getItem(FAVORITES_KEY)) || []; }
  catch { return []; }
}

function renderFavorites() {
  const box = $("#favorites");
  box.innerHTML = "";
  for (const place of favorites()) {
    const button = document.createElement("button");
    button.textContent = `★ ${place.name}`;
    button.addEventListener("click", () => loadPlace(place));
    box.append(button);
  }
}

function isFavorite(place) {
  return favorites().some((item) => item.id === place.id);
}

function toggleFavorite() {
  if (!currentPlace) return;
  const list = favorites();
  const next = isFavorite(currentPlace)
    ? list.filter((item) => item.id !== currentPlace.id)
    : [...list, currentPlace];
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
  renderFavorites();
  render();
}

function render() {
  if (!currentPlace || !currentWeather) return;
  const { current, hourly, daily } = currentWeather;
  const now = condition(current.weather_code, current.is_day);

  document.body.className = !current.is_day
    ? "night"
    : [51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99].includes(current.weather_code)
      ? "rain"
      : [2, 3, 45, 48].includes(current.weather_code) ? "cloudy" : "";

  $("#weather").classList.remove("hidden");
  $("#city").textContent = [currentPlace.name, currentPlace.admin1, currentPlace.country]
    .filter(Boolean).join(" · ");
  $("#condition").textContent = now.label;
  $("#icon").textContent = now.icon;
  $("#temp").textContent = temp(current.temperature_2m);
  $("#minmax").textContent = `Máx. ${temp(daily.temperature_2m_max[0])} · Mín. ${temp(daily.temperature_2m_min[0])}`;
  $("#favorite").textContent = isFavorite(currentPlace) ? "★ Favoritada" : "☆ Favoritar";

  // Próximas 24 horas a partir da hora atual na cidade.
  const start = Math.max(0, hourly.time.findIndex((time) => time >= current.time));
  $("#hourly").innerHTML = hourly.time.slice(start, start + 24).map((time, i) => {
    const index = start + i;
    const item = condition(hourly.weather_code[index], hourly.is_day[index]);
    return `<div class="hour">
      <div>${time.slice(11, 16)}</div>
      <div class="h-icon">${item.icon}</div>
      <div class="h-temp">${temp(hourly.temperature_2m[index])}</div>
      <div class="h-rain">💧 ${hourly.precipitation_probability?.[index] ?? 0}%</div>
    </div>`;
  }).join("");

  const weekMin = Math.min(...daily.temperature_2m_min);
  const weekMax = Math.max(...daily.temperature_2m_max);
  $("#daily").innerHTML = daily.time.map((date, i) => {
    const day = new Date(`${date}T12:00:00`);
    const name = i === 0 ? "Hoje" : day.toLocaleDateString("pt-BR", { weekday: "long" });
    const item = condition(daily.weather_code[i]);
    const left = ((daily.temperature_2m_min[i] - weekMin) / (weekMax - weekMin || 1)) * 100;
    const width = ((daily.temperature_2m_max[i] - daily.temperature_2m_min[i]) / (weekMax - weekMin || 1)) * 100;
    return `<div class="day">
      <span>${name}</span><span>${item.icon}</span>
      <span style="position:relative;height:8px;background:#ffffff2b;border-radius:999px">
        <span class="temp-bar" style="position:absolute;left:${left}%;width:${Math.max(width, 6)}%"></span>
      </span>
      <strong>${temp(daily.temperature_2m_min[i])} / ${temp(daily.temperature_2m_max[i])}</strong>
    </div>`;
  }).join("");

  const details = [
    ["Sensação térmica", temp(current.apparent_temperature)],
    ["Umidade", `${Math.round(current.relative_humidity_2m)}%`],
    ["Vento", `${Math.round(current.wind_speed_10m)} km/h`],
    ["Pressão", `${Math.round(current.surface_pressure)} hPa`],
    ["Índice UV (máx. hoje)", daily.uv_index_max?.[0] ?? "—"],
    ["Chance de chuva hoje", `${daily.precipitation_probability_max?.[0] ?? 0}%`],
    ["Nascer do sol", daily.sunrise[0].slice(11, 16)],
    ["Pôr do sol", daily.sunset[0].slice(11, 16)],
  ];
  $("#details").innerHTML = details
    .map(([label, value]) => `<div class="detail"><span>${label}</span><strong>${value}</strong></div>`)
    .join("");
}

async function loadPlace(place) {
  currentPlace = place;
  $("#results").innerHTML = "";
  setStatus(`Buscando o clima de ${place.name}...`);
  try {
    currentWeather = await fetchWeather(place);
    setStatus("");
    render();
  } catch {
    setStatus("Não consegui buscar o clima agora. Tenta de novo em instantes.");
  }
}

$("#search-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = $("#search-input").value.trim();
  if (!name) return;
  setStatus(`Procurando "${name}"...`);
  try {
    const cities = await searchCities(name);
    if (!cities.length) {
      setStatus("Nenhuma cidade encontrada. Confere o nome e tenta de novo.");
      return;
    }
    if (cities.length === 1) {
      loadPlace(cities[0]);
      return;
    }
    setStatus("Escolha a cidade:");
    $("#results").innerHTML = "";
    for (const city of cities) {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.textContent = [city.name, city.admin1, city.country].filter(Boolean).join(" · ");
      button.addEventListener("click", () => loadPlace(city));
      item.append(button);
      $("#results").append(item);
    }
  } catch {
    setStatus("A busca falhou. Confere sua conexão e tenta de novo.");
  }
});

$("#locate").addEventListener("click", () => {
  if (!navigator.geolocation) {
    setStatus("Seu navegador não suporta localização.");
    return;
  }
  setStatus("Pegando sua localização...");
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => loadPlace({
      id: "minha-localizacao",
      name: "Minha localização",
      latitude: coords.latitude,
      longitude: coords.longitude,
    }),
    () => setStatus("Não consegui pegar sua localização. Busque a cidade pelo nome."),
  );
});

$("#unit").addEventListener("click", () => {
  unit = unit === "C" ? "F" : "C";
  localStorage.setItem(UNIT_KEY, unit);
  render();
});

$("#favorite").addEventListener("click", toggleFavorite);

renderFavorites();
loadPlace({ id: 3448439, name: "São Paulo", admin1: "São Paulo", country: "Brasil", latitude: -23.5505, longitude: -46.6333 });
