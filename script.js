import SearchComponent from "./components/search.js";

const input = document.getElementById("search");
const results = document.getElementById("results");

if (!input || !results) {
  console.error("Missing input and search");
} 
  else {
  new SearchComponent(input, results);
}
