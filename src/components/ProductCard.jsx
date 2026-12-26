import { useState } from 'react';
import { formatCategory, formatPrice } from '../utils/products.js';
import { ImagePlaceholderIcon, StarIcon } from './Icons.jsx';

/**
 * Product card displaying media thumbnail, badges, category, rating, pricing, and actions.
 */
export default function ProductCard({ product, onEdit, onDelete }) {
  const [imgError, setImgError] = useState(false);
  const [prevImage, setPrevImage] = useState(product.image);

  if (product.image !== prevImage) {
    setPrevImage(product.image);
    setImgError(false);
  }

  const hasImage = Boolean(product.image) && !imgError;

  return (
    <article className="product-card">
      <div className="product-media">
        {hasImage ? (
          <img
            src={product.image}
            alt={product.title}
            loading="lazy"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="product-placeholder" aria-hidden="true">
            <ImagePlaceholderIcon />
            <span>No image</span>
          </div>
        )}

        {(product.isCustom || product.isEdited) && (
          <div className="card-badges">
            {product.isCustom ? (
              <span className="badge badge-manual">Manual</span>
            ) : (
              <span className="badge badge-edited">Edited</span>
            )}
          </div>
        )}
      </div>

      <div className="product-body">
        <div className="product-meta">
          <span className="product-category">
            {formatCategory(product.category)}
          </span>

          {product.rating !== null && (
            <span className="product-rating" title="Customer rating">
              <StarIcon />
              {product.rating.toFixed(1)}
            </span>
          )}
        </div>

        <h3 className="product-title">{product.title}</h3>
        <p className="product-description">
          {product.description || 'No description provided.'}
        </p>

        <div className="product-footer">
          <div className="product-pricing">
            <span className="product-price">{formatPrice(product.price)}</span>
            <span className={`product-stock ${product.stock === 0 ? 'out' : ''}`}>
              <span className="status-dot" aria-hidden="true" />
              {product.stock === 0 ? 'Out of stock' : `${product.stock} in stock`}
            </span>
          </div>

          <div className="product-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onEdit(product)}
              aria-label={`Edit ${product.title}`}
            >
              Edit
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm btn-danger-hover"
              onClick={() => onDelete(product)}
              aria-label={`Delete ${product.title}`}
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
