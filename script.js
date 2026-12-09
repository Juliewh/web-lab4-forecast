const locationMessage = document.getElementById("location-message");
const cityFormSection = document.getElementById("city-form-section");
const cityFormTitle = document.getElementById("city-form-title");
const cityFormDescription = document.getElementById("city-form-description");
const cityFormSubmit = document.querySelector(".city-form__submit");
const locationList = document.getElementById("location-list");
const locationsEmpty = document.getElementById("locations-empty");
const selectedLocationTitle = document.getElementById(
  "selected-location-title"
);
const weatherIdle = document.getElementById("weather-idle");

window.weatherAppState = {
  locations: [],
  selectedLocationId: null,
};

function showCityForm(title, description, buttonText) {
  cityFormSection.hidden = false;
  cityFormTitle.textContent = title;
  cityFormDescription.textContent = description;
  cityFormSubmit.textContent = buttonText;
}

function showLocationFallback(message) {
  locationMessage.textContent = message;
  selectedLocationTitle.textContent = "Выберите город";
  weatherIdle.textContent = "Выберите город, чтобы увидеть прогноз.";

  showCityForm(
    "Укажите город",
    "Введите название города и выберите его из подсказок.",
    "Выбрать город"
  );
}

function showCurrentLocation(latitude, longitude) {
  const location = {
    id: "current",
    name: "Текущее местоположение",
    latitude,
    longitude,
    type: "current",
  };

  window.weatherAppState.locations = [location];
  window.weatherAppState.selectedLocationId = location.id;
  saveWeatherState();

  locationMessage.textContent = "Местоположение определено.";
  selectedLocationTitle.textContent = location.name;
  weatherIdle.textContent = "Местоположение определено.";
  locationsEmpty.hidden = true;

  const item = document.createElement("li");
  const button = document.createElement("button");

  button.type = "button";
  button.textContent = location.name;
  button.dataset.locationId = location.id;
  button.setAttribute("aria-pressed", "true");

  item.append(button);
  locationList.replaceChildren(item);

  showCityForm(
    "Добавить город",
    "Введите название города и выберите его из подсказок.",
    "Добавить город"
  );

  loadWeather(location);
}

function handleLocationError(error) {
  if (error && error.code === 1) {
    showLocationFallback(
      "Доступ к геопозиции отклонён. Укажите город вручную."
    );
    return;
  }

  showLocationFallback(
    "Не удалось определить местоположение. Укажите город вручную."
  );
}


const cityForm = document.getElementById("city-form");
const cityInput = document.getElementById("city-input");
const citySuggestions = document.getElementById("city-suggestions");
const cityError = document.getElementById("city-error");

let selectedCity = null;
let searchTimer;
let searchController;

function setCityError(message) {
  cityError.textContent = message;
  cityError.hidden = !message;
}

function hideCitySuggestions() {
  citySuggestions.hidden = true;
  cityInput.setAttribute("aria-expanded", "false");
}

function chooseCity(city) {
  selectedCity = city;
  cityInput.value = city.name;
  setCityError("");
  hideCitySuggestions();
}

async function searchCities(query) {
  searchController = new AbortController();

  const params = new URLSearchParams({
    name: query,
    count: "5",
    language: "ru",
  });

  try {
    const response = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?${params}`,
      { signal: searchController.signal }
    );

    if (!response.ok) {
      throw new Error("Не удалось выполнить поиск.");
    }

    const data = await response.json();

    if (cityInput.value.trim() !== query) {
      return;
    }

    const results = data.results ?? [];

    if (results.length === 0) {
      setCityError("Город не найден. Проверь название.");
      hideCitySuggestions();
      return;
    }

    citySuggestions.replaceChildren();

    results.forEach((place) => {
      const cityName = [...new Set(
        [place.name, place.admin1, place.country].filter(Boolean)
      )].join(", ");

      const city = {
        id: `city-${place.id}`,
        name: cityName,
        latitude: place.latitude,
        longitude: place.longitude,
        type: "city",
      };

      const option = document.createElement("li");
      option.setAttribute("role", "option");
      option.setAttribute("aria-selected", "false");
      option.tabIndex = 0;
      option.textContent = city.name;

      option.addEventListener("click", () => chooseCity(city));
      option.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          chooseCity(city);
        }
      });

      citySuggestions.append(option);
    });

    citySuggestions.hidden = false;
    cityInput.setAttribute("aria-expanded", "true");
    setCityError("");
  } catch (error) {
    if (error.name === "AbortError") {
      return;
    }

    if (cityInput.value.trim() === query) {
      setCityError("Не удалось найти город. Проверь подключение к интернету.");
    }
  }
}

cityInput.addEventListener("input", () => {
  const query = cityInput.value.trim();

  selectedCity = null;
  setCityError("");
  hideCitySuggestions();
  clearTimeout(searchTimer);
  searchController?.abort();

  if (query.length < 2) {
    return;
  }

  searchTimer = setTimeout(() => searchCities(query), 300);
});

cityInput.addEventListener("keydown", (event) => {
  if (event.key === "ArrowDown" && !citySuggestions.hidden) {
    citySuggestions.querySelector('[role="option"]')?.focus();
  }

  if (event.key === "Escape") {
    hideCitySuggestions();
  }
});

cityForm.addEventListener("submit", (event) => {
  event.preventDefault();

  if (!selectedCity) {
    setCityError("Выбери город из списка подсказок.");
    cityInput.focus();
    return;
  }

  const state = window.weatherAppState;
  const alreadyAdded = state.locations.some(
    (location) => location.id === selectedCity.id
  );

  if (alreadyAdded) {
    setCityError("Этот город уже добавлен.");
    return;
  }

  const isFirstLocation = state.locations.length === 0;
  const location = {
    ...selectedCity,
    type: isFirstLocation ? "manual" : "city",
  };

  state.locations.push(location);

  const item = document.createElement("li");
  const button = document.createElement("button");

  button.type = "button";
  button.dataset.locationId = location.id;
  button.textContent = location.name;
  item.append(button);
  locationList.append(item);

  locationsEmpty.hidden = true;
  selectLocation(location.id);

  if (isFirstLocation) {
    locationMessage.textContent = "Город выбран.";
    weatherIdle.textContent = "Город выбран.";
    showCityForm(
      "Добавить город",
      "Введите название города и выберите его из подсказок.",
      "Добавить город"
    );
  } else {
    locationMessage.textContent = `Добавлен город: ${location.name}.`;
  }

  cityForm.reset();
  selectedCity = null;
  setCityError("");
  hideCitySuggestions();
});

locationList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-location-id]");

  if (button) {
    selectLocation(button.dataset.locationId);
  }
});

function selectLocation(locationId) {
  const location = window.weatherAppState.locations.find(
    (item) => item.id === locationId
  );

  if (!location) {
    return;
  }

  window.weatherAppState.selectedLocationId = location.id;
  saveWeatherState();
  selectedLocationTitle.textContent = location.name;
  
  loadWeather(location);

  locationList
    .querySelectorAll("button[data-location-id]")
    .forEach((button) => {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.locationId === location.id)
      );
    });
}

const refreshButton = document.getElementById("refresh-button");
const retryButton = document.getElementById("retry-button");
const weatherLoading = document.getElementById("weather-loading");
const weatherError = document.getElementById("weather-error");
const weatherErrorMessage = document.getElementById("weather-error-message");
const weatherContent = document.getElementById("weather-content");
const currentTemperature = document.getElementById("current-temperature");
const currentCondition = document.getElementById("current-condition");
const lastUpdated = document.getElementById("last-updated");

let weatherRequestController;

const weatherDescriptions = {
  0: "☀️ Ясно",
  1: "🌤️ Преимущественно ясно",
  2: "⛅ Переменная облачность",
  3: "☁️ Пасмурно",
  45: "🌫️ Туман",
  48: "🌫️ Изморозь",
  51: "🌦️ Морось",
  53: "🌦️ Морось",
  55: "🌧️ Сильная морось",
  56: "🌧️ Ледяная морось",
  57: "🌧️ Ледяная морось",
  61: "🌧️ Небольшой дождь",
  63: "🌧️ Дождь",
  65: "🌧️ Сильный дождь",
  66: "🌧️ Ледяной дождь",
  67: "🌧️ Сильный ледяной дождь",
  71: "🌨️ Небольшой снег",
  73: "🌨️ Снег",
  75: "❄️ Сильный снег",
  77: "🌨️ Снежная крупа",
  80: "🌦️ Кратковременный дождь",
  81: "🌧️ Ливень",
  82: "🌧️ Сильный ливень",
  85: "🌨️ Снегопад",
  86: "❄️ Сильный снегопад",
  95: "⛈️ Гроза",
  96: "⛈️ Гроза с градом",
  99: "⛈️ Сильная гроза с градом",
};

function getWeatherDescription(code) {
  return weatherDescriptions[code] ?? "Погодные условия не определены";
}

function formatTemperature(value) {
  const temperature = Math.round(value);
  const sign = temperature > 0 ? "+" : "";

  return `${sign}${temperature}°C`;
}

function formatForecastDate(value) {
  const date = new Date(`${value}T12:00:00`);

  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
  }).format(date);
}

function renderWeather(data) {
  if (
    !data.current ||
    !data.daily ||
    !Array.isArray(data.daily.time) ||
    data.daily.time.length < 3
  ) {
    throw new Error("Прогноз неполный.");
  }

  currentTemperature.textContent = formatTemperature(
    data.current.temperature_2m
  );
  currentCondition.textContent = getWeatherDescription(
    data.current.weather_code
  );

  document.querySelectorAll(".forecast-card").forEach((card, index) => {
    card.querySelector("[data-forecast-date]").textContent =
      formatForecastDate(data.daily.time[index]);

    card.querySelector("[data-forecast-condition]").textContent =
      getWeatherDescription(data.daily.weather_code[index]);

    card.querySelector("[data-temperature-max]").textContent =
      formatTemperature(data.daily.temperature_2m_max[index]);

    card.querySelector("[data-temperature-min]").textContent =
      formatTemperature(data.daily.temperature_2m_min[index]);
  });
}

async function loadWeather(location) {
  if (!location) {
    return;
  }

  weatherRequestController?.abort();
  weatherRequestController = new AbortController();

  weatherIdle.hidden = true;
  weatherLoading.hidden = false;
  weatherError.hidden = true;
  weatherContent.hidden = true;
  lastUpdated.hidden = true;
  refreshButton.disabled = false;

  const params = new URLSearchParams({
    latitude: location.latitude,
    longitude: location.longitude,
    current: "temperature_2m,weather_code",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    forecast_days: "3",
    timezone: "auto",
    temperature_unit: "celsius",
  });

  try {
    const response = await fetch(
      `https://api.open-meteo.com/v1/forecast?${params}`,
      { signal: weatherRequestController.signal }
    );

    if (!response.ok) {
      throw new Error("Запрос прогноза завершился ошибкой.");
    }

    const data = await response.json();

    if (data.error) {
      throw new Error(data.reason || "Не удалось получить прогноз.");
    }

    renderWeather(data);

    weatherLoading.hidden = true;
    weatherContent.hidden = false;
    lastUpdated.textContent = `Обновлено в ${new Intl.DateTimeFormat(
      "ru-RU",
      { hour: "2-digit", minute: "2-digit" }
    ).format(new Date())}`;
    lastUpdated.hidden = false;
  } catch (error) {
    if (error.name === "AbortError") {
      return;
    }

    weatherLoading.hidden = true;
    weatherErrorMessage.textContent =
      "Не удалось загрузить прогноз. Проверь подключение и попробуй ещё раз.";
    weatherError.hidden = false;
  }
}

function reloadSelectedWeather() {
  const location = window.weatherAppState.locations.find(
    (item) => item.id === window.weatherAppState.selectedLocationId
  );

  if (location) {
    loadWeather(location);
  }
}

refreshButton.addEventListener("click", reloadSelectedWeather);
retryButton.addEventListener("click", reloadSelectedWeather);

const WEATHER_STORAGE_KEY = "weather-app-state";

function saveWeatherState() {
  try {
    localStorage.setItem(
      WEATHER_STORAGE_KEY,
      JSON.stringify({
        locations: window.weatherAppState.locations,
        selectedLocationId: window.weatherAppState.selectedLocationId,
      })
    );
  } catch {
   
  }
}

function isValidSavedLocation(location) {
  return (
    location &&
    typeof location.id === "string" &&
    typeof location.name === "string" &&
    Number.isFinite(location.latitude) &&
    Number.isFinite(location.longitude)
  );
}

function readWeatherState() {
  try {
    const savedValue = localStorage.getItem(WEATHER_STORAGE_KEY);

    if (!savedValue) {
      return null;
    }

    const savedState = JSON.parse(savedValue);
    const locations = Array.isArray(savedState.locations)
      ? savedState.locations.filter(isValidSavedLocation)
      : [];

    if (locations.length === 0) {
      return null;
    }

    const selectedLocationExists = locations.some(
      (location) => location.id === savedState.selectedLocationId
    );

    return {
      locations,
      selectedLocationId: selectedLocationExists
        ? savedState.selectedLocationId
        : locations[0].id,
    };
  } catch {
    return null;
  }
}

function renderSavedLocation(location) {
  const item = document.createElement("li");
  const button = document.createElement("button");

  button.type = "button";
  button.dataset.locationId = location.id;
  button.textContent = location.name;
  button.setAttribute(
    "aria-pressed",
    String(location.id === window.weatherAppState.selectedLocationId)
  );

  item.append(button);
  locationList.append(item);
}

function initializeApp() {
  const savedState = readWeatherState();

  if (savedState) {
    window.weatherAppState.locations = savedState.locations;
    window.weatherAppState.selectedLocationId =
      savedState.selectedLocationId;

    locationList.replaceChildren();
    savedState.locations.forEach(renderSavedLocation);
    locationsEmpty.hidden = true;
    locationMessage.textContent = "Выберите местоположение.";

    showCityForm(
      "Добавить город",
      "Введите название города и выберите его из подсказок.",
      "Добавить город"
    );

    selectLocation(savedState.selectedLocationId);
    return;
  }

  if ("geolocation" in navigator) {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        showCurrentLocation(
          position.coords.latitude,
          position.coords.longitude
        );
      },
      handleLocationError,
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  } else {
    showLocationFallback(
      "Браузер не поддерживает геопозицию. Укажите город вручную."
    );
  }
}

initializeApp();