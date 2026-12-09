const locations = {
  origin: {
    input: document.querySelector("#origin-input"),
    button: document.querySelector("#origin-search"),
    status: document.querySelector("#origin-status"),
    results: document.querySelector("#origin-results"),
    selected: document.querySelector("#origin-selected"),
    place: null,
  },
  destination: {
    input: document.querySelector("#destination-input"),
    button: document.querySelector("#destination-search"),
    status: document.querySelector("#destination-status"),
    results: document.querySelector("#destination-results"),
    selected: document.querySelector("#destination-selected"),
    place: null,
  },
};

const distanceCard = document.querySelector("#distance-card");
const distanceValue = document.querySelector("#distance-value");
const mapLink = document.querySelector("#map-link");
const searchCache = new Map();
let lastRequestStartedAt = 0;
let requestQueue = Promise.resolve();

function setStatus(location, message, isError = false) {
  location.status.textContent = message;
  location.status.classList.toggle("is-error", isError);
}

function renderDistance() {
  const { origin, destination } = locations;
  if (!origin.place || !destination.place) {
    distanceCard.hidden = true;
    return;
  }

  const toRadians = (degrees) => (degrees * Math.PI) / 180;
  const latitudeDifference = toRadians(destination.place.lat - origin.place.lat);
  const longitudeDifference = toRadians(destination.place.lon - origin.place.lon);
  const originLatitude = toRadians(origin.place.lat);
  const destinationLatitude = toRadians(destination.place.lat);
  const haversine = Math.min(
    1,
    Math.sin(latitudeDifference / 2) ** 2 +
      Math.cos(originLatitude) *
        Math.cos(destinationLatitude) *
        Math.sin(longitudeDifference / 2) ** 2,
  );
  const meters = 6_371_008.8 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));

  distanceValue.textContent =
    meters >= 1000
      ? `${(meters / 1000).toLocaleString("ko-KR", { maximumFractionDigits: 1 })} km`
      : `${Math.round(meters).toLocaleString("ko-KR")} m`;

  const directions = new URL("https://www.openstreetmap.org/directions");
  directions.searchParams.set("engine", "fossgis_osrm_car");
  directions.searchParams.set(
    "route",
    `${origin.place.lat},${origin.place.lon};${destination.place.lat},${destination.place.lon}`,
  );
  mapLink.href = directions.toString();
  distanceCard.hidden = false;
}

function selectPlace(location, place) {
  location.place = {
    name: place.display_name,
    lat: Number(place.lat),
    lon: Number(place.lon),
  };
  location.results.replaceChildren();
  location.selected.textContent = `선택한 장소: ${location.place.name}`;
  location.selected.classList.add("is-visible");
  setStatus(location, "");
  renderDistance();
}

async function requestGeocoding(query) {
  const normalizedQuery = query.toLocaleLowerCase("ko-KR");
  if (searchCache.has(normalizedQuery)) {
    return searchCache.get(normalizedQuery);
  }

  const request = requestQueue.then(async () => {
    const wait = Math.max(0, 1000 - (Date.now() - lastRequestStartedAt));
    if (wait > 0) {
      await new Promise((resolve) => window.setTimeout(resolve, wait));
    }

    lastRequestStartedAt = Date.now();
    const response = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`);
    if (!response.ok) {
      throw new Error(
        response.status === 503
          ? "장소 검색 서비스가 잠시 응답하지 않습니다. 잠시 후 다시 시도해 주세요."
          : "장소를 검색하지 못했습니다. 잠시 후 다시 시도해 주세요.",
      );
    }

    const results = await response.json();
    searchCache.set(normalizedQuery, results);
    return results;
  });

  requestQueue = request.catch(() => {});
  return request;
}

function renderResults(location, results) {
  location.results.replaceChildren();
  if (results.length === 0) {
    setStatus(location, "검색 결과가 없습니다. 다른 이름으로 검색해 보세요.");
    return;
  }

  setStatus(location, "검색 결과에서 장소를 선택해 주세요.");
  for (const place of results) {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.className = "result-button";
    button.type = "button";
    button.textContent = place.display_name;
    button.addEventListener("click", () => selectPlace(location, place));
    item.append(button);
    location.results.append(item);
  }
}

async function searchLocation(location) {
  const query = location.input.value.trim();
  location.results.replaceChildren();
  location.selected.textContent = "";
  location.selected.classList.remove("is-visible");
  location.place = null;
  renderDistance();

  if (!query) {
    setStatus(location, "장소 이름을 입력해 주세요.", true);
    location.input.focus();
    return;
  }

  location.button.disabled = true;
  setStatus(location, "장소를 검색하고 있습니다.");
  try {
    const results = await requestGeocoding(query);
    renderResults(location, results);
  } catch (error) {
    setStatus(
      location,
      error instanceof Error ? error.message : "장소 검색 중 오류가 발생했습니다.",
      true,
    );
  } finally {
    location.button.disabled = false;
  }
}

for (const location of Object.values(locations)) {
  location.button.addEventListener("click", () => searchLocation(location));
  location.input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      searchLocation(location);
    }
  });
  location.input.addEventListener("input", () => {
    location.place = null;
    location.results.replaceChildren();
    location.selected.textContent = "";
    location.selected.classList.remove("is-visible");
    setStatus(location, "");
    renderDistance();
  });
}
