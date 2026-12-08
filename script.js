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
  selectedLocationTitle.textContent = location.name;

  locationList
    .querySelectorAll("button[data-location-id]")
    .forEach((button) => {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.locationId === location.id)
      );
    });
}