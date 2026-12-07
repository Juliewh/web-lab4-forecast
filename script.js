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