import { useEffect, useMemo, useRef, useState } from 'react';
import ProductCard from './components/ProductCard.jsx';
import ProductModal from './components/ProductModal.jsx';
import {
  ChevronDownIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
} from './components/Icons.jsx';
import {
  fetchProducts,
  formatCategory,
  loadStoredProducts,
  saveStoredProducts,
} from './utils/products.js';

export default function App() {
  const [initialStored] = useState(() => loadStoredProducts());
  const [products, setProducts] = useState(() => initialStored ?? []);
  const [status, setStatus] = useState(() =>
    initialStored === null ? 'loading' : 'success'
  );
  const [error, setError] = useState('');
  const [reloadCount, setReloadCount] = useState(0);
  const shouldFetchRef = useRef(initialStored === null);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [modalState, setModalState] = useState({
    open: false,
    mode: 'add',
    product: null,
  });
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    if (!shouldFetchRef.current) return;

    const controller = new AbortController();

    async function loadFromApi() {
      try {
        const fetched = await fetchProducts({ signal: controller.signal });
        shouldFetchRef.current = false;
        setProducts(fetched);
        saveStoredProducts(fetched);
        setError('');
        setStatus('success');

        if (reloadCount > 0) {
          showToast('Reloaded products from API.');
        }
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError(err.message || 'Unable to load products from the API.');
        setStatus('error');
      }
    }

    loadFromApi();
    return () => controller.abort();
  }, [reloadCount]);

  useEffect(() => {
    if (status === 'success') {
      saveStoredProducts(products);
    }
  }, [products, status]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  function showToast(message, undoAction = null) {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ message, undoAction });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, undoAction ? 5000 : 3000);
  }

  function handleReloadApi() {
    const hasLocalChanges = products.some((p) => p.isCustom || p.isEdited);
    if (
      hasLocalChanges &&
      !window.confirm(
        'Reloading from the API will replace your saved edits and manually added products. Continue?'
      )
    ) {
      return;
    }

    shouldFetchRef.current = true;
    setStatus('loading');
    setError('');
    setCategoryFilter('all');
    setSearch('');
    setReloadCount((count) => count + 1);
  }

  function openAddModal() {
    setModalState({ open: true, mode: 'add', product: null });
  }

  function openEditModal(product) {
    setModalState({ open: true, mode: 'edit', product });
  }

  function closeModal() {
    setModalState((prev) => ({ ...prev, open: false, product: null }));
  }

  function handleSaveProduct(formData) {
    if (modalState.mode === 'add') {
      const newProduct = {
        ...formData,
        id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        rating: null,
        isCustom: true,
        isEdited: false,
      };
      setProducts((prev) => [newProduct, ...prev]);
      setStatus('success');
      closeModal();
      showToast(`Added "${newProduct.title}".`);
      return;
    }

    const targetId = modalState.product.id;
    setProducts((prev) =>
      prev.map((item) =>
        item.id === targetId
          ? { ...item, ...formData, isEdited: !item.isCustom }
          : item
      )
    );
    closeModal();
    showToast(`Updated "${formData.title}".`);
  }

  function handleDeleteProduct(product) {
    const originalIndex = products.findIndex((item) => item.id === product.id);
    if (originalIndex === -1) return;

    setProducts((prev) => prev.filter((item) => item.id !== product.id));
    showToast(`Removed "${product.title}".`, () => {
      setProducts((prev) => {
        if (prev.some((item) => item.id === product.id)) return prev;
        const restored = [...prev];
        restored.splice(Math.min(originalIndex, restored.length), 0, product);
        return restored;
      });
      setToast(null);
    });
  }

  const categories = useMemo(() => {
    const unique = new Set(products.map((p) => p.category).filter(Boolean));
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [products]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => {
      if (categoryFilter !== 'all' && product.category !== categoryFilter) {
        return false;
      }
      if (!query) return true;
      return (
        product.title.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query)
      );
    });
  }, [products, search, categoryFilter]);

  const hasFilters = search.trim() !== '' || categoryFilter !== 'all';

  function clearFilters() {
    setSearch('');
    setCategoryFilter('all');
  }

  return (
    <div className="app-shell">
      <header className="page-header">
        <div className="header-copy">
          <div className="title-row">
            <img
              className="brand-icon"
              src="/app-icon.jpg"
              alt=""
              width="48"
              height="48"
              aria-hidden="true"
            />
            <h1>Products</h1>
            {status === 'success' && (
              <span className="count-tag">{products.length}</span>
            )}
          </div>
          <p className="page-subtitle">
            Fetched from the demo API (30 items) and saved locally in your
            browser
          </p>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleReloadApi}
            disabled={status === 'loading'}
          >
            <RefreshIcon className={status === 'loading' ? 'spin' : ''} />
            Reload API
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={openAddModal}
          >
            <PlusIcon />
            Add product
          </button>
        </div>
      </header>

      <section className="toolbar" aria-label="Search and filter products">
        <div className="toolbar-controls">
          <div className="search-wrap">
            <SearchIcon />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search products"
              aria-label="Search products"
            />
          </div>

          <div className="select-wrap">
            <select
              className="category-select"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              aria-label="Filter by category"
            >
              <option value="all">All categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {formatCategory(category)}
                </option>
              ))}
            </select>
            <ChevronDownIcon className="select-chevron" />
          </div>

          {hasFilters && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={clearFilters}
            >
              Clear filters
            </button>
          )}
        </div>

        {status === 'success' && products.length > 0 && (
          <p className="results-meta">
            {hasFilters
              ? `${filteredProducts.length} of ${products.length} shown`
              : `${products.length} saved locally`}
          </p>
        )}
      </section>

      <main>
        {status === 'loading' && (
          <div
            className="product-grid"
            aria-busy="true"
            aria-label="Loading products"
          >
            {Array.from({ length: 8 }).map((_, index) => (
              <div className="skeleton-card" key={index}>
                <div className="skeleton-media skeleton" />
                <div className="skeleton-body">
                  <div className="skeleton-line short skeleton" />
                  <div className="skeleton-line skeleton" />
                  <div className="skeleton-line medium skeleton" />
                  <div className="skeleton-footer">
                    <div className="skeleton-price skeleton" />
                    <div className="skeleton-btn skeleton" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {status === 'error' && (
          <div className="state-panel" role="alert">
            <h2>Could not fetch products</h2>
            <p>{error}</p>
            <div className="state-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleReloadApi}
              >
                Try again
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={openAddModal}
              >
                Add product manually
              </button>
            </div>
          </div>
        )}

        {status === 'success' && filteredProducts.length === 0 && (
          <div className="state-panel">
            <h2>{hasFilters ? 'No matching products' : 'No products yet'}</h2>
            <p>
              {hasFilters
                ? 'Try adjusting your search query or category filter.'
                : 'Add a product manually or reload the sample catalog from the API.'}
            </p>
            <div className="state-actions">
              {hasFilters ? (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={clearFilters}
                >
                  Clear filters
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={openAddModal}
                >
                  Add product
                </button>
              )}
            </div>
          </div>
        )}

        {status === 'success' && filteredProducts.length > 0 && (
          <div className="product-grid">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onEdit={openEditModal}
                onDelete={handleDeleteProduct}
              />
            ))}
          </div>
        )}
      </main>

      {modalState.open && (
        <ProductModal
          mode={modalState.mode}
          product={modalState.product}
          categories={categories}
          onSave={handleSaveProduct}
          onClose={closeModal}
        />
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <span>{toast.message}</span>
          {toast.undoAction && (
            <button
              type="button"
              className="toast-action"
              onClick={toast.undoAction}
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
