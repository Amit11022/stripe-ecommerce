import { useState } from "react";

export default function Products({
  products = [],
  loading = false,
  error = "",
  onAddToCart,
  searchQuery = "",
  addingSku = ""
}) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortBy, setSortBy] = useState("featured");
  
  // Track selected variant per product: { [productId]: variantSku }
  const [selectedVariants, setSelectedVariants] = useState({});
  // Track quantity per variant: { [sku]: number }
  const [quantities, setQuantities] = useState({});

  // Categories list
  const categories = ["All", "Audio", "Wearables", "Tech", "Accessories", "Apparel"];

  // Helper to get active variant for a product
  const getActiveVariant = (product) => {
    if (!product.variants || product.variants.length === 0) return null;
    const currentSku = selectedVariants[product._id];
    const found = product.variants.find((v) => v.sku === currentSku);
    return found || product.variants[0];
  };

  // Helper to get current quantity for a variant
  const getQuantity = (sku) => {
    return quantities[sku] ?? 1;
  };

  const handleVariantSelect = (productId, sku) => {
    setSelectedVariants((prev) => ({
      ...prev,
      [productId]: sku
    }));
  };

  const handleQuantityChange = (sku, delta, maxStock) => {
    const current = getQuantity(sku);
    const updated = Math.max(1, Math.min(maxStock, current + delta));
    setQuantities((prev) => ({
      ...prev,
      [sku]: updated
    }));
  };

  // Filter products by search and category
  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      !searchQuery ||
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (product.category && product.category.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (product.description && product.description.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCategory =
      selectedCategory === "All" ||
      (product.category && product.category.toLowerCase() === selectedCategory.toLowerCase());

    return matchesSearch && matchesCategory;
  });

  // Sort products
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === "price-low") return a.base_price - b.base_price;
    if (sortBy === "price-high") return b.base_price - a.base_price;
    if (sortBy === "rating") return (b.rating || 0) - (a.rating || 0);
    return 0; // "featured"
  });

  return (
    <div className="store-container">
      {/* Hero Showcase Section */}
      <section className="hero-banner">
        <div className="hero-content">
          <div className="hero-tag">
            <span className="sparkle-icon">✨</span>
            <span>Premium Lifestyle & Tech • Stripe Verified</span>
          </div>
          <h1 className="hero-title">
            Curated Products, <br />
            <span className="gradient-text">Frictionless Stripe Checkout.</span>
          </h1>
          <p className="hero-desc">
            Discover precision-engineered electronics, wearables, and apparel.
            Enjoy real-time cart persistence and instant 1-click payment authorization.
          </p>

          <div className="hero-badges">
            <div className="hero-badge-item">
              <span className="badge-icon">🚀</span>
              <div className="badge-text">
                <strong>Free Delivery</strong>
                <span>Orders over ₹999</span>
              </div>
            </div>
            <div className="hero-badge-item">
              <span className="badge-icon">💳</span>
              <div className="badge-text">
                <strong>Stripe Powered</strong>
                <span>Encrypted 256-bit</span>
              </div>
            </div>
            <div className="hero-badge-item">
              <span className="badge-icon">🛡️</span>
              <div className="badge-text">
                <strong>Satisfaction</strong>
                <span>30-day money back</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Section */}
      <section className="catalog-section" id="catalog">
        <div className="catalog-controls-bar">
          {/* Category Tabs */}
          <div className="category-pill-group">
            {categories.map((cat) => (
              <button
                key={cat}
                className={`category-pill ${selectedCategory === cat ? "active" : ""}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Sort Dropdown & Count */}
          <div className="catalog-sort-group">
            <span className="items-found-tag">
              {sortedProducts.length} {sortedProducts.length === 1 ? "Product" : "Products"}
            </span>
            <div className="sort-dropdown-wrap">
              <label htmlFor="sort-select">Sort by:</label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="sort-select"
              >
                <option value="featured">Featured Picks</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>
          </div>
        </div>

        {/* Loading & Error States */}
        {loading && (
          <div className="catalog-loading">
            <div className="spinner"></div>
            <p>Loading curated catalog...</p>
          </div>
        )}

        {error && (
          <div className="catalog-error">
            <p>{error}</p>
          </div>
        )}

        {/* Empty Catalog State */}
        {!loading && !error && sortedProducts.length === 0 && (
          <div className="catalog-empty">
            <div className="empty-catalog-icon">🔎</div>
            <h3>No products found</h3>
            <p>
              {searchQuery
                ? `No products matched "${searchQuery}". Try a different keyword.`
                : "No products available in this category."}
            </p>
            {!searchQuery && selectedCategory !== "All" && (
              <button
                className="clear-search-btn"
                onClick={() => setSelectedCategory("All")}
              >
                Show All Categories
              </button>
            )}
          </div>
        )}

        {/* Products Grid */}
        <div className="products-grid">
          {sortedProducts.map((product) => {
            const activeVariant = getActiveVariant(product);
            const currentQuantity = activeVariant ? getQuantity(activeVariant.sku) : 1;
            const isOutOfStock = !activeVariant || activeVariant.stock_qty <= 0;
            const isAdding = addingSku === activeVariant?.sku;
            const displayImage = activeVariant?.image_url || product.image_url;

            return (
              <div className="product-card" key={product._id}>
                {/* Image Container with Badges */}
                <div className="card-image-wrap">
                  {displayImage ? (
                    <img
                      src={displayImage}
                      alt={product.name}
                      className="product-img"
                      loading="lazy"
                    />
                  ) : (
                    <div className="card-image-fallback">
                      <span className="fallback-emoji">🛍️</span>
                    </div>
                  )}

                  <div className="card-top-badges">
                    <span className="category-tag">{product.category || "General"}</span>
                    {activeVariant && activeVariant.stock_qty <= 5 && activeVariant.stock_qty > 0 && (
                      <span className="low-stock-tag">Only {activeVariant.stock_qty} left</span>
                    )}
                  </div>
                </div>

                {/* Card Details */}
                <div className="card-body">
                  <div className="card-rating-row">
                    <span className="stars">⭐ {product.rating || "4.8"}</span>
                    <span className="reviews-count">({product.reviews_count || 32} reviews)</span>
                  </div>

                  <h3 className="card-title" title={product.name}>
                    {product.name}
                  </h3>

                  <p className="card-desc" title={product.description}>
                    {product.description || "High performance craftmanship designed for daily excellence."}
                  </p>

                  {/* Variant Selector */}
                  {product.variants && product.variants.length > 0 && (
                    <div className="card-variants-section">
                      <div className="variant-label-row">
                        <span className="label-caption">Select Color / Finish:</span>
                        <strong className="active-color-name">
                          {activeVariant?.color}
                        </strong>
                      </div>

                      <div className="variant-swatch-list">
                        {product.variants.map((v) => {
                          const isSelected = activeVariant?.sku === v.sku;
                          return (
                            <button
                              key={v.sku}
                              type="button"
                              className={`variant-chip ${isSelected ? "selected" : ""}`}
                              onClick={() => handleVariantSelect(product._id, v.sku)}
                              title={`${v.color} - ₹${v.price}`}
                            >
                              <span className="chip-color-bullet"></span>
                              <span className="chip-text">{v.color}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Price & Quantity & Add To Cart */}
                  <div className="card-footer-action">
                    <div className="price-stack">
                      <span className="price-label">Price</span>
                      <strong className="current-price">
                        ₹{activeVariant ? activeVariant.price : product.base_price}
                      </strong>
                    </div>

                    <div className="qty-control-inline">
                      <button
                        type="button"
                        className="qty-btn"
                        onClick={() => handleQuantityChange(activeVariant.sku, -1, activeVariant.stock_qty)}
                        disabled={currentQuantity <= 1 || isOutOfStock}
                      >
                        -
                      </button>
                      <span className="qty-val">{currentQuantity}</span>
                      <button
                        type="button"
                        className="qty-btn"
                        onClick={() => handleQuantityChange(activeVariant.sku, 1, activeVariant.stock_qty)}
                        disabled={currentQuantity >= activeVariant?.stock_qty || isOutOfStock}
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      className={`add-cart-btn ${isOutOfStock ? "disabled" : ""}`}
                      disabled={isOutOfStock || isAdding}
                      onClick={() => onAddToCart(product, activeVariant, currentQuantity)}
                    >
                      {isAdding ? (
                        <span className="adding-text">Adding...</span>
                      ) : isOutOfStock ? (
                        "Out of Stock"
                      ) : (
                        <span>+ Add to Cart</span>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}