// NOVA Books — rendering, search/filtering and cart UI.
// Baseline implementation: the whole (filtered) catalog is re-rendered on
// every interaction and cover images are inserted eagerly with no
// width/height attributes. See workshop/PERFORMANCE_ISSUES.md.

let allBooks = [];

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function money(value) {
  return "$" + Number(value).toFixed(2);
}

function bookCard(book) {
  const rating = book.rating ? '<span class="rating">★ ' + book.rating.toFixed(1) + "</span>" : "";
  return (
    '<article class="book-card">' +
      '<div class="cover"><img src="' + escapeHtml(book.cover) + '" alt="Cover of ' + escapeHtml(book.title) + ' by ' + escapeHtml(book.author) + '"></div>' +
      '<div class="book-body">' +
        '<p class="book-category">' + escapeHtml(book.category) + "</p>" +
        "<h3>" + escapeHtml(book.title) + "</h3>" +
        '<p class="book-author">by ' + escapeHtml(book.author) + "</p>" +
        '<p class="book-desc">' + escapeHtml(book.description) + "</p>" +
        '<div class="book-meta"><span class="price">' + money(book.price) + "</span>" + rating + "</div>" +
        '<button type="button" class="add-btn" data-add="' + book.id + '" aria-label="Add ' + escapeHtml(book.title) + ' to cart">Add to Cart</button>' +
      "</div>" +
    "</article>"
  );
}

function renderFeatured() {
  const featured = allBooks.filter(function (book) { return book.featured; });
  document.getElementById("featured-grid").innerHTML = featured.map(bookCard).join("");
}

function getFilteredBooks() {
  const query = document.getElementById("search-input").value.trim().toLowerCase();
  const category = document.getElementById("category-select").value;
  return allBooks.filter(function (book) {
    const matchesQuery =
      !query ||
      book.title.toLowerCase().includes(query) ||
      book.author.toLowerCase().includes(query);
    const matchesCategory = category === "All" || book.category === category;
    return matchesQuery && matchesCategory;
  });
}

function renderCatalog() {
  const books = getFilteredBooks();
  const grid = document.getElementById("catalog-grid");
  const empty = document.getElementById("no-results");
  const count = document.getElementById("result-count");

  grid.innerHTML = books.map(bookCard).join("");
  empty.classList.toggle("hidden", books.length > 0);
  count.textContent =
    books.length === allBooks.length
      ? "Showing all " + books.length + " books"
      : "Showing " + books.length + " of " + allBooks.length + " books";
}

function findBook(id) {
  return allBooks.find(function (book) { return book.id === id; });
}

/* ---------- Cart UI ---------- */

function renderCart() {
  const cart = getCart();
  const itemsEl = document.getElementById("cart-items");
  const emptyEl = document.getElementById("cart-empty");
  document.getElementById("cart-count").textContent = cartItemCount(cart);

  if (cart.length === 0) {
    itemsEl.innerHTML = "";
    emptyEl.classList.remove("hidden");
  } else {
    emptyEl.classList.add("hidden");
    itemsEl.innerHTML = cart
      .map(function (entry) {
        const book = findBook(entry.id);
        if (!book) return "";
        return (
          '<div class="cart-item">' +
            '<img src="' + escapeHtml(book.cover) + '" alt="">' +
            "<div>" +
              "<h3>" + escapeHtml(book.title) + "</h3>" +
              '<span class="unit">' + money(book.price) + " each</span>" +
              '<div class="qty">' +
                '<button type="button" data-dec="' + book.id + '" aria-label="Decrease quantity of ' + escapeHtml(book.title) + '">−</button>' +
                "<span aria-label=\"Quantity\">" + entry.qty + "</span>" +
                '<button type="button" data-inc="' + book.id + '" aria-label="Increase quantity of ' + escapeHtml(book.title) + '">+</button>' +
              "</div>" +
            "</div>" +
            "<div>" +
              "<strong>" + money(book.price * entry.qty) + "</strong><br>" +
              '<button type="button" class="remove-btn" data-remove="' + book.id + '" aria-label="Remove ' + escapeHtml(book.title) + ' from cart">Remove</button>' +
            "</div>" +
          "</div>"
        );
      })
      .join("");
  }

  const subtotal = cart.reduce(function (sum, entry) {
    const book = findBook(entry.id);
    return book ? sum + book.price * entry.qty : sum;
  }, 0);
  document.getElementById("cart-subtotal").textContent = money(subtotal);
}

function openCart() {
  document.getElementById("cart-drawer").classList.remove("hidden");
  document.getElementById("cart-overlay").classList.remove("hidden");
  document.getElementById("cart-close").focus();
}

function closeCart() {
  document.getElementById("cart-drawer").classList.add("hidden");
  document.getElementById("cart-overlay").classList.add("hidden");
}

let toastTimer = null;
function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { toast.classList.add("hidden"); }, 2200);
}

/* ---------- Events ---------- */

document.addEventListener("click", function (event) {
  const addBtn = event.target.closest("[data-add]");
  if (addBtn) {
    const book = findBook(Number(addBtn.dataset.add));
    addToCart(book.id);
    renderCart();
    showToast("Added “" + book.title + "” to your cart");
    return;
  }
  const incBtn = event.target.closest("[data-inc]");
  if (incBtn) {
    const id = Number(incBtn.dataset.inc);
    const entry = getCart().find(function (e) { return e.id === id; });
    setQuantity(id, (entry ? entry.qty : 0) + 1);
    renderCart();
    return;
  }
  const decBtn = event.target.closest("[data-dec]");
  if (decBtn) {
    const id = Number(decBtn.dataset.dec);
    const entry = getCart().find(function (e) { return e.id === id; });
    setQuantity(id, (entry ? entry.qty : 1) - 1);
    renderCart();
    return;
  }
  const removeBtn = event.target.closest("[data-remove]");
  if (removeBtn) {
    removeFromCart(Number(removeBtn.dataset.remove));
    renderCart();
  }
});

function clearFilters() {
  document.getElementById("search-input").value = "";
  document.getElementById("category-select").value = "All";
  renderCatalog();
}

async function init() {
  // Hero image URL is applied from JS (stored in data-src in the markup)
  const heroImg = document.getElementById("hero-img");
  if (heroImg && heroImg.dataset.src) {
    heroImg.src = heroImg.dataset.src;
  }
  // Mobile navigation
  const toggle = document.getElementById("nav-toggle");
  const nav = document.getElementById("main-nav");
  toggle.addEventListener("click", function () {
    nav.classList.toggle("open");
  });
  nav.addEventListener("click", function () { nav.classList.remove("open"); });

  // Header search shortcut: jump to the catalog and focus the search field
  document.getElementById("header-search-btn").addEventListener("click", function () {
    document.getElementById("catalog").scrollIntoView({ behavior: "smooth" });
    document.getElementById("search-input").focus();
  });

  // Search + filtering: re-render the catalog on every change
  document.getElementById("search-input").addEventListener("input", renderCatalog);
  document.getElementById("category-select").addEventListener("change", renderCatalog);
  document.getElementById("clear-filters").addEventListener("click", clearFilters);

  // Cart drawer
  document.getElementById("cart-open-btn").addEventListener("click", openCart);
  document.getElementById("cart-close").addEventListener("click", closeCart);
  document.getElementById("checkout-btn").addEventListener("click", function () {
    showToast("Demo checkout — no payment is processed");
  });
  document.getElementById("cart-overlay").addEventListener("click", closeCart);
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeCart();
  });

  // Newsletter (frontend-only demo)
  document.getElementById("newsletter-form").addEventListener("submit", function (event) {
    event.preventDefault();
    const email = document.getElementById("newsletter-email").value.trim();
    const msg = document.getElementById("newsletter-msg");
    if (!email.includes("@")) {
      msg.textContent = "Please enter a valid email address.";
      return;
    }
    msg.textContent = "Welcome aboard — please check your inbox to confirm.";
    event.target.reset();
  });

  try {
    allBooks = await loadBooks();
    renderFeatured();
    renderCatalog();
    renderCart();
  } catch (err) {
    document.getElementById("catalog-status").textContent =
      "The catalog could not be loaded. Please serve the site over HTTP (see README) and reload.";
    console.error(err);
  }
}

// Scripts are loaded in <head> without defer, so wait for the DOM if needed.
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
