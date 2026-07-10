// script.js
// Core behavior for the NASA Space Explorer app.

// --- Configuration -----------------------------------------------------
// Swap in your own key from https://api.nasa.gov for real use — DEMO_KEY
// works for testing but is capped at 30 requests/hour and 50/day.
const NASA_API_KEY = "wV6CtgD1oa74i8abyTyRPiemeXISmqGQ0Jv5lmMx";
const APOD_ENDPOINT = "https://api.nasa.gov/planetary/apod";

// --- Element references --------------------------------------------------
const startInput = document.getElementById("start-date");
const endInput = document.getElementById("end-date");
const fetchButton = document.getElementById("fetch-button");
const dateError = document.getElementById("date-error");
const statusMessage = document.getElementById("status-message");
const gallery = document.getElementById("gallery");
const factEl = document.getElementById("space-fact");

const modalOverlay = document.getElementById("modal-overlay");
const modalClose = document.getElementById("modal-close");
const modalMediaWrap = document.getElementById("modal-media-wrap");
const modalDate = document.getElementById("modal-date");
const modalTitle = document.getElementById("modal-title");
const modalExplanation = document.getElementById("modal-explanation");
const modalCopyright = document.getElementById("modal-copyright");

// --- LevelUp: random space facts -----------------------------------------
const SPACE_FACTS = [
  "A day on Venus is longer than its year — it takes 243 Earth days to rotate once, but only 225 to orbit the Sun.",
  "Neutron stars are so dense that a single teaspoon of their material would weigh about a billion tons.",
  "The footprints left on the Moon by Apollo astronauts will likely last millions of years — there's no wind to erode them.",
  "One million Earths could fit inside the Sun.",
  "Space is completely silent — sound needs a medium like air or water to travel, and there isn't one in a vacuum.",
  "The Milky Way and Andromeda galaxies are on a collision course, expected to merge in about 4.5 billion years.",
  "NASA's Voyager 1 probe, launched in 1977, is now the most distant human-made object, still sending back data from interstellar space.",
  "A full NASA spacesuit costs around $12 million, though most of that is the backpack and control module.",
  "Saturn's density is so low it would float in a bathtub large enough to hold it.",
  "There are more stars in the observable universe than grains of sand on every beach on Earth.",
  "The largest known volcano in the solar system, Olympus Mons on Mars, is roughly three times the height of Mount Everest.",
  "Astronauts can grow up to 2 inches taller in space because microgravity lets the spine decompress."
];

function showRandomFact() {
  const fact = SPACE_FACTS[Math.floor(Math.random() * SPACE_FACTS.length)];
  factEl.textContent = fact;
}

// --- Init -----------------------------------------------------------------
document.addEventListener("DOMContentLoaded", () => {
  initDateRangeInputs(startInput, endInput);
  showRandomFact();
});

fetchButton.addEventListener("click", handleFetchClick);
modalClose.addEventListener("click", closeModal);
modalOverlay.addEventListener("click", (e) => {
  if (e.target === modalOverlay) closeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !modalOverlay.hidden) closeModal();
});

// --- Core flow --------------------------------------------------------
async function handleFetchClick() {
  const startValue = startInput.value;
  const endValue = endInput.value;

  const validationError = validateDateRange(startValue, endValue);
  dateError.textContent = validationError || "";
  if (validationError) return;

  setLoading(true);
  gallery.innerHTML = "";

  try {
    const entries = await fetchApod(startValue, endValue);
    renderGallery(entries);
  } catch (err) {
    renderError(err.message);
  } finally {
    setLoading(false);
  }
}

async function fetchApod(startDate, endDate) {
  const url = new URL(APOD_ENDPOINT);
  url.searchParams.set("api_key", NASA_API_KEY);
  url.searchParams.set("start_date", startDate);
  url.searchParams.set("end_date", endDate);

  const response = await fetch(url);

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error("NASA's API rate limit was hit. Try again in a bit, or use your own API key.");
    }
    throw new Error(`NASA API request failed (status ${response.status}).`);
  }

  const data = await response.json();

  // The API returns a single object instead of an array when the range
  // resolves to exactly one day — normalize that here.
  const entries = Array.isArray(data) ? data : [data];

  // Most recent first.
  entries.sort((a, b) => (a.date < b.date ? 1 : -1));

  return entries;
}

// --- Rendering --------------------------------------------------------
function renderGallery(entries) {
  gallery.innerHTML = "";

  if (!entries.length) {
    gallery.innerHTML = `<div class="placeholder"><p>No entries found for that range.</p></div>`;
    return;
  }

  entries.forEach((entry) => {
    gallery.appendChild(buildCard(entry));
  });
}

function buildCard(entry) {
  const card = document.createElement("article");
  card.className = "card";
  card.tabIndex = 0;
  card.setAttribute("role", "button");
  card.setAttribute("aria-label", `${entry.title}, ${entry.date}`);

  const isVideo = entry.media_type === "video";

  const mediaHtml = isVideo
    ? `<div class="card-media">
         <div class="card-media-video">
           <div class="play-badge">&#9658;</div>
         </div>
         <span class="media-type-tag">Video</span>
       </div>`
    : `<div class="card-media">
         <img src="${entry.url}" alt="${escapeHtml(entry.title)}" loading="lazy" />
       </div>`;

  card.innerHTML = `
    ${mediaHtml}
    <div class="card-info">
      <p class="card-date">${entry.date}</p>
      <h3 class="card-title">${escapeHtml(entry.title)}</h3>
    </div>
  `;

  card.addEventListener("click", () => openModal(entry));
  card.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openModal(entry);
    }
  });

  return card;
}

function renderError(message) {
  gallery.innerHTML = `<div class="error-note">Couldn't load space photos: ${escapeHtml(message)}</div>`;
}

// --- Modal --------------------------------------------------------------
function openModal(entry) {
  const isVideo = entry.media_type === "video";

  modalMediaWrap.innerHTML = isVideo
    ? `<iframe src="${entry.url}" title="${escapeHtml(entry.title)}" allowfullscreen></iframe>`
    : `<img src="${entry.hdurl || entry.url}" alt="${escapeHtml(entry.title)}" />`;

  modalDate.textContent = entry.date;
  modalTitle.textContent = entry.title;
  modalExplanation.textContent = entry.explanation || "";
  modalCopyright.textContent = entry.copyright ? `© ${entry.copyright.trim()}` : "";

  modalOverlay.hidden = false;
  document.body.style.overflow = "hidden";
  modalClose.focus();
}

function closeModal() {
  modalOverlay.hidden = true;
  modalMediaWrap.innerHTML = "";
  document.body.style.overflow = "";
}

// --- Small helpers --------------------------------------------------------
function setLoading(isLoading) {
  fetchButton.disabled = isLoading;
  statusMessage.classList.toggle("is-loading", isLoading);
  statusMessage.textContent = isLoading ? "Loading space photos..." : "";
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str ?? "";
  return div.innerHTML;
}
