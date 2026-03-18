export default class SearchComponent {

  constructor(inputEl, resultsEl) {
 
    this.inputEl = inputEl;
    this.resultsEl = resultsEl;

    this.cache = new Map();
    this.abortController = null;
    this.debounceTimer = null;

    this.API_KEY = "ff8f1e51edaae177f696febbe20cc588";
    this.BASE_URL = "https://api.themoviedb.org/3/search/movie";

    this.init();
  }

  init() {
    this.inputEl.addEventListener("input", (e) => {
      this.handleInput(e.target.value);
    });
  }

  handleInput(query) {
    clearTimeout(this.debounceTimer);

    this.debounceTimer = setTimeout(() => {
      this.search(query);
    }, 300);
  }

  search(query) {
    if (!query.trim()) {
      this.clearResults();
      return;
    }

    if (this.cache.has(query)) {
      console.log("CACHE HIT");
      this.renderResults(this.cache.get(query));
      return;
    }

    if (this.abortController) {
      this.abortController.abort();
    }

    this.abortController = new AbortController();

    this.fetchMovies(query, this.abortController.signal)
      .then(data => {
        this.cache.set(query, data.results);
        this.renderResults(data.results);
      })
      .catch(err => {
        if (err.name === "AbortError") {
          console.log("Request aborted");
        } else {
          console.error(err);
        }
      });
  }

  fetchMovies(query, signal) {
    const url = `${this.BASE_URL}?query=${query}&api_key=${this.API_KEY}`;

    return fetch(url, { signal })
      .then(res => {
        if (!res.ok) {
          throw new Error("API error");
        }
        return res.json();
      });
  }

  renderResults(movies) {
    this.resultsEl.innerHTML = "";

    movies.forEach(movie => {
      const div = document.createElement("div");
      div.textContent = movie.title;
      this.resultsEl.appendChild(div);
    });
  }

  clearResults() {
    this.resultsEl.innerHTML = "";
  }

}
