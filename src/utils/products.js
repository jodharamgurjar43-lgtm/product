export const STORAGE_KEY = 'product_catalog_items_v4';

const priceFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

/**
 * Normalize an incoming API or stored product record into a consistent shape.
 */
export function normalizeProduct(raw) {
  return {
    id: String(raw.id),
    title: raw.title ?? 'Untitled product',
    price: Number(raw.price) || 0,
    category: raw.category ?? 'general',
    description: raw.description ?? '',
    stock: Number.isFinite(Number(raw.stock)) ? Number(raw.stock) : 0,
    rating: typeof raw.rating === 'number' ? raw.rating : null,
    image: raw.image || raw.thumbnail || raw.images?.[0] || '',
    isCustom: !!raw.isCustom,
    isEdited: !!raw.isEdited,
  };
}

/**
 * Fetch the initial product catalog from the API.
 */
export async function fetchProducts({ signal } = {}) {
  const response = await fetch('/api/products', { signal });
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }
  const payload = await response.json();
  const list = Array.isArray(payload?.products)
    ? payload.products
    : Array.isArray(payload)
      ? payload
      : [];
  return list.map(normalizeProduct);
}

/**
 * Load locally persisted catalog items if present and valid.
 */
export function loadStoredProducts() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Persist the product catalog to localStorage.
 */
export function saveStoredProducts(products) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
  } catch {
    // Ignore storage quota or private-mode errors gracefully.
  }
}

/**
 * Format a hyphenated category slug into Title Case for display.
 */
export function formatCategory(category) {
  if (!category) return 'General';
  return category
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Normalize user-entered category text into a lowercase hyphenated slug.
 */
export function normalizeCategorySlug(category) {
  return category.trim().toLowerCase().replace(/\s+/g, '-');
}

/**
 * Format a numeric price in USD currency format.
 */
export function formatPrice(price) {
  return priceFormatter.format(price);
}

/**
 * Validate add/edit product form values and return field error messages.
 */
export function validateProductForm(values) {
  const errors = {};

  if (!values.title.trim()) {
    errors.title = 'Product title is required.';
  }

  const parsedPrice = Number(values.price);
  if (values.price === '' || Number.isNaN(parsedPrice) || parsedPrice < 0) {
    errors.price = 'Enter a valid price of 0 or more.';
  }

  if (!values.category.trim()) {
    errors.category = 'Category is required.';
  }

  const parsedStock = Number(values.stock);
  if (
    values.stock === '' ||
    Number.isNaN(parsedStock) ||
    !Number.isInteger(parsedStock) ||
    parsedStock < 0
  ) {
    errors.stock = 'Enter a whole number of 0 or more.';
  }

  const image = values.image.trim();
  if (image && !image.startsWith('/')) {
    try {
      const parsedUrl = new URL(image);
      if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
        errors.image = 'Use an http://, https://, or / relative image path.';
      }
    } catch {
      errors.image = 'Enter a valid image URL or / path.';
    }
  }

  return errors;
}
