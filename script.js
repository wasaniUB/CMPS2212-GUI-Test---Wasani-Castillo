const input = document.getElementById("search");
const results = document.getElementById("results");

if (!input || !results) {
  console.error("Missing input and search");
}

const cache = new Map();
let debounceTimer = null;
let abortController = null;
let currentTrailer = null;
let currentIndex = -1;
let currentMovies = [];

const api = "ff8f1e51edaae177f696febbe20cc588";
const url = "https://api.themoviedb.org/3/search/movie";

input.addEventListener("input", (e) => {
  handleInput(e.target.value);
});

input.addEventListener("keydown", (e) => {
  const items = document.querySelectorAll("#results li");

  if (!items.length) return;

  if (e.key === "ArrowDown") {
    currentIndex = (currentIndex + 1) % items.length;
    updateActive(items);
  }

  if (e.key === "ArrowUp") {
    currentIndex = (currentIndex - 1 + items.length) % items.length;
    updateActive(items);
  }

  if (e.key === "Enter" && currentIndex >= 0 && currentMovies[currentIndex]) {
    showMovieDetails(currentMovies[currentIndex].id);
  }

  if (["ArrowDown", "ArrowUp", "Enter"].includes(e.key)) {
    e.preventDefault();
  }
});

function updateActive(items) {
  items.forEach((el) => el.classList.remove("active"));
  items[currentIndex].classList.add("active");
}

const stat = document.getElementById("status");

function setStatus(message) {
   if (!stat) return;

  stat.classList.remove("show");

  setTimeout(() => {
    stat.textContent = message;

    if (message) {
      stat.classList.add("show");
    }
  }, 50);
}

function handleInput(query) {
  clearTimeout(debounceTimer);

  debounceTimer = setTimeout(() => {
    search(query);
  }, 300);
}

function search(query) {
  const app = document.getElementById("app");
  app.setAttribute("data-loading", "true");

  const normalizedQuery = query.trim().toLowerCase();

  if (!normalizedQuery) {
    clearResults();
    setStatus("")
    app.setAttribute("data-loading", "false");
    return;
  }

  if (cache.has(normalizedQuery)) {
    console.log("CACHE HIT - no network request")
     const cached = cache.get(normalizedQuery);
     setStatus(`Showing cached results for "${query}" (${cached.length} found)`)
    renderResults(cache.get(normalizedQuery), normalizedQuery);
    app.setAttribute("data-loading", "false");
    return;
  }

  if (abortController) {
    abortController.abort();
  }

  abortController = new AbortController();

  setStatus(`Searching for "${query}"...`);

  fetchMovies(normalizedQuery, abortController.signal)
    .then((data) => {
      if (!data || !data.results) {
        throw new Error("Invalid response from API");
      }
      if (cache.size > 10) {
        cache.clear();
      }

      cache.set(normalizedQuery, data.results);
      setStatus(`Found ${data.results.length} result(s) for "${query}"`);

      if(data.results.length === 1) { setStatus(`Found 1 result for "${query}"`) }
      if(data.results.length === 0) { setStatus(`Found no result for "${query}" :(`) }

      renderResults(data.results, normalizedQuery);
    })
    .catch((err) => {
      if (err.name === "AbortError") {
        console.log("Request aborted");
      } else {
        console.error(err);
      }

      setStatus("Error fetching results")
    })
    .finally(() => {
      app.setAttribute("data-loading", "false");
    });
}

async function fetchMovies(query, signal) {
  const fetchUrl = `${url}?query=${encodeURIComponent(query)}&api_key=${api}`;

  return fetch(fetchUrl, { signal }).then((res) => {
    if (!res.ok) {
      throw new Error("API error");
    }
    return res.json();
  });
}

function renderResults(movies, query) {
  currentMovies = movies;
  currentIndex = -1;

  results.innerHTML = "";

  if (movies.length === 0) {
    const li = document.createElement("li");
    li.textContent = "No results found";
    results.appendChild(li);
    return;
  }

  const template = document.getElementById("movie-template");
  const frag = document.createDocumentFragment();

  movies.forEach((movie) => {
    const clone = template.content.cloneNode(true);
    const li = clone.querySelector("li");

    const titleSpan = clone.querySelector(".title");
    titleSpan.textContent = "";

    const i = movie.title.toLowerCase().indexOf(query.toLowerCase());

    if (i === -1) {
      titleSpan.textContent = movie.title;
    } else {
      const before = document.createTextNode(movie.title.slice(0, i));

      const match = document.createElement("span");
      match.className = "highlight";
      match.textContent = movie.title.slice(i, i + query.length);

      const after = document.createTextNode(
        movie.title.slice(i + query.length)
      );

      titleSpan.appendChild(before);
      titleSpan.appendChild(match);
      titleSpan.appendChild(after);
    }

    li.addEventListener("click", () => {
      document.querySelectorAll("#results li").forEach((el) => {
        el.classList.remove("active");
      });

      li.classList.add("active");
      showMovieDetails(movie.id);
    });

    frag.appendChild(clone);
  });

  results.appendChild(frag);
}

function showMovieDetails(movieId) {
  const detailsUrl = `https://api.themoviedb.org/3/movie/${movieId}?api_key=${api}`;
  const creditsUrl = `https://api.themoviedb.org/3/movie/${movieId}/credits?api_key=${api}`;
  const videosUrl = `https://api.themoviedb.org/3/movie/${movieId}/videos?api_key=${api}`;

  Promise.allSettled([
    fetch(detailsUrl).then((res) => res.json()),
    fetch(creditsUrl).then((res) => res.json()),
    fetch(videosUrl).then((res) => res.json()),
  ]).then((results) => {
    const details = results[0];
    const credits = results[1];
    const videos = results[2];

    if (details.status === "fulfilled") {
      renderDetails(details.value);
    } else {
      console.error("Details failed");
    }

    if (credits.status === "fulfilled") {
      renderCredits(credits.value);
    } else {
      console.error("Credits failed");
    }

    if (videos.status === "fulfilled") {
      renderVideos(videos.value);
    } else {
      console.error("Videos failed");
    }
  });
}

function renderDetails(movie) {
  const emptyState = document.querySelector(".empty-state");
  const detailBox = document.querySelector(".movie-detail");

  emptyState.style.display = "none";
  detailBox.style.display = "block";

  const title = document.getElementById("title");
  title.textContent = movie.title;

  const tagline = document.getElementById("tagline");
  tagline.textContent = movie.tagline || "";

  const overview = document.getElementById("overview");
  overview.textContent = movie.overview || "No description";

  const poster = document.getElementById("poster");

  if (movie.poster_path) {
    poster.src = `https://image.tmdb.org/t/p/w300${movie.poster_path}`;
  } else {
    poster.src = "https://via.placeholder.com/300x450?text=No+Poster";
  }

  const genres = document.getElementById("genres");

  if (movie.genres && movie.genres.length > 0) {
    const names = movie.genres.map((g) => g.name);
    genres.textContent = "Genres: " + names.join(", ");
  } else {
    genres.textContent = "Genres: Not available";
  }
}

function renderCredits(data) {
  const castContainer = document.getElementById("cast");

  castContainer.innerHTML = "";

  if (!data.cast) {
    castContainer.textContent = "No cast information available";
    return;
  }

  const topCast = data.cast.slice(0, 5);

  topCast.forEach((actor) => {
    const p = document.createElement("p");
    p.classList.add("cast-member");
    p.textContent = `${actor.name} as ${actor.character}`;
    castContainer.appendChild(p);
  });
}

function renderVideos(data) {
  const btn = document.querySelector(".watch-btn");

  currentTrailer = null;
  btn.disabled = true;

  if (!data.results) {
    currentTrailer = null;
    return;
  }

  const trailer = data.results.find((v) => v.type === "Trailer");

  if (trailer) {
    currentTrailer = `https://youtube.com/watch?v=${trailer.key}`;
    btn.textContent = "▶ Watch Trailer";
    btn.disabled = false;
  } else {
    btn.textContent = "No Trailer Available";
  }

    btn.onclick = (e) => {
      e.stopPropagation();
      if (currentTrailer) {open(currentTrailer)};
   };
}

function clearResults() {
  results.innerHTML = "";
}
