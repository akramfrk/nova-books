// Catalog data access. The catalog is static JSON loaded with Fetch;
// there is no backend or product API.
async function loadBooks() {
  const response = await fetch("/data/books.json");
  if (!response.ok) {
    throw new Error("Could not load the book catalog (" + response.status + ")");
  }
  const data = await response.json();
  return data.books;
}
