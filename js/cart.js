// Frontend-only shopping cart, persisted in localStorage.
// Stored shape: [{ "id": <book id>, "qty": <number> }, ...]
const CART_KEY = "nova-books-cart-v1";

function getCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function addToCart(bookId) {
  const cart = getCart();
  const item = cart.find(function (entry) { return entry.id === bookId; });
  if (item) {
    item.qty += 1;
  } else {
    cart.push({ id: bookId, qty: 1 });
  }
  saveCart(cart);
  return cart;
}

function removeFromCart(bookId) {
  const cart = getCart().filter(function (entry) { return entry.id !== bookId; });
  saveCart(cart);
  return cart;
}

function setQuantity(bookId, qty) {
  let cart = getCart();
  if (qty <= 0) {
    cart = cart.filter(function (entry) { return entry.id !== bookId; });
  } else {
    cart = cart.map(function (entry) {
      if (entry.id === bookId) entry.qty = qty;
      return entry;
    });
  }
  saveCart(cart);
  return cart;
}

function cartItemCount(cart) {
  return cart.reduce(function (sum, entry) { return sum + entry.qty; }, 0);
}
