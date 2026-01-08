import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { apiRequest } from '../../utils/api'
import './catalogue-page.css'
import './CatalogueFilters.css'

function CataloguePage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [showFilters, setShowFilters] = useState(false)
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [brands, setBrands] = useState([])
  const [dosageForms, setDosageForms] = useState([])
  const [wishlist, setWishlist] = useState([])
  const [loading, setLoading] = useState(true)
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0
  })
  
  // Initialize filters from URL params
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    categoryId: searchParams.get('categoryId') || '',
    brandId: searchParams.get('brandId') || '',
    prescriptionRequired: searchParams.get('prescriptionRequired') || '',
    dosageForm: searchParams.get('dosageForm') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    sortBy: searchParams.get('sortBy') || 'name',
    sortOrder: searchParams.get('sortOrder') || 'asc'
  })
  const [message, setMessage] = useState('')

  useEffect(() => {
    fetchWishlist()
    fetchCategories()
    fetchBrands()
    fetchDosageForms()
  }, [])
  
  // Update URL when filters change
  useEffect(() => {
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([key, value]) => {
      if (value && value !== '') {
        params.set(key, value)
      }
    })
    setSearchParams(params)
  }, [filters, setSearchParams])
  
  // Fetch products when filters or pagination change
  useEffect(() => {
    fetchProducts()
  }, [filters, pagination.page])

  const fetchWishlist = async () => {
    try {
      const token = localStorage.getItem('token')
      if (!token) {
        setWishlist([])
        return
      }

      const response = await apiRequest('/api/wishlist')
      setWishlist(Array.isArray(response) ? response : [])
    } catch (error) {
      console.error('Failed to fetch wishlist:', error)
      setWishlist([])
    }
  }

  const fetchProducts = async () => {
    try {
      setLoading(true)
      
      // Build query parameters
      const params = new URLSearchParams()
      
      if (filters.search) params.set('q', filters.search)
      if (filters.categoryId) params.set('categoryId', filters.categoryId)
      if (filters.brandId) params.set('brandId', filters.brandId)
      if (filters.prescriptionRequired) params.set('prescriptionRequired', filters.prescriptionRequired === 'true')
      if (filters.dosageForm) params.set('dosageForm', filters.dosageForm)
      if (filters.minPrice) params.set('minPrice', filters.minPrice)
      if (filters.maxPrice) params.set('maxPrice', filters.maxPrice)
      if (filters.sortBy) params.set('sortBy', filters.sortBy)
      if (filters.sortOrder) params.set('sortOrder', filters.sortOrder)
      params.set('page', pagination.page.toString())
      params.set('limit', pagination.limit.toString())
      
      const response = await apiRequest(`/api/products/search?${params.toString()}`)
      
      setProducts(response.products || [])
      setPagination({
        page: response.page || 1,
        limit: response.limit || 20,
        total: response.totalCount || 0,
        totalPages: response.totalPages || 0
      })
    } catch (error) {
      console.error('Failed to fetch products:', error)
      showMessage('Failed to load products', 'error')
    } finally {
      setLoading(false)
    }
  }

  const fetchCategories = async () => {
    try {
      const response = await apiRequest('/api/products/categories')
      setCategories(response || [])
    } catch (error) {
      console.error('Failed to fetch categories:', error)
      setCategories([])
    }
  }

  const fetchBrands = async () => {
    try {
      const response = await apiRequest('/api/products/brands')
      setBrands(response || [])
    } catch (error) {
      console.error('Failed to fetch brands:', error)
      setBrands([])
    }
  }

  const fetchDosageForms = async () => {
    try {
      const response = await apiRequest('/api/products/dosage-forms')
      setDosageForms(response || [])
    } catch (error) {
      console.error('Failed to fetch dosage forms:', error)
      setDosageForms([])
    }
  }

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }))
    setPagination(prev => ({ ...prev, page: 1 })) // Reset to first page when filters change
  }
  
  const handleSearchChange = (value) => {
    handleFilterChange('search', value)
  }
  
  const handleSortChange = (value) => {
    if (value.includes('price-low')) {
      setFilters(prev => ({ ...prev, sortBy: 'price-low', sortOrder: 'asc' }))
    } else if (value.includes('price-high')) {
      setFilters(prev => ({ ...prev, sortBy: 'price-high', sortOrder: 'desc' }))
    } else if (value.includes('name')) {
      const [sortBy, sortOrder] = value.split('-')
      setFilters(prev => ({ ...prev, sortBy: 'name', sortOrder }))
    }
  }
  
  const handlePageChange = (page) => {
    setPagination(prev => ({ ...prev, page }))
  }

  const handleAddToCart = async (product) => {
    try {
      const cartItem = {
        productId: product.id || product.sku,
        quantity: 1,
        unitPrice: product.currentPrice || product.mrp
      }
      
      await apiRequest('/api/cart/items', {
        method: 'POST',
        body: JSON.stringify(cartItem)
      })
      
      showMessage(`${product.name} added to cart`, 'success')
    } catch (error) {
      console.error('Failed to add to cart:', error)
      showMessage('Failed to add to cart', 'error')
    }
  }

  const handleViewDetails = (product) => {
    // Navigate to product details page using React Router with product ID
    navigate(`/products/${product.id}`)
  }

  const showMessage = (text, type = 'success') => {
    setMessage({ text, type })
    setTimeout(() => setMessage(''), 3000)
  }

  const toggleCategoryExpansion = async (categoryId) => {
    const newExpanded = new Set(expandedCategories)
    if (newExpanded.has(categoryId)) {
      newExpanded.delete(categoryId)
    } else {
      newExpanded.add(categoryId)
      // Fetch sub-categories if not already loaded
      const subCategories = categories.filter(cat => cat.parentId === categoryId)
      if (subCategories.length === 0) {
        try {
          const response = await apiRequest(`/api/categories/${categoryId}/subcategories`)
          setCategories(prev => [...prev, ...response])
        } catch (error) {
          console.error('Failed to fetch sub-categories:', error)
        }
      }
    }
    setExpandedCategories(newExpanded)
  }

  const toggleBrandExpansion = async (brandId) => {
    const newExpanded = new Set(expandedBrands)
    if (newExpanded.has(brandId)) {
      newExpanded.delete(brandId)
    } else {
      newExpanded.add(brandId)
      // Fetch sub-brands if not already loaded
      const subBrands = brands.filter(brand => brand.parentId === brandId)
      if (subBrands.length === 0) {
        try {
          const response = await apiRequest(`/api/brands/${brandId}/subbrands`)
          setBrands(prev => [...prev, ...response])
        } catch (error) {
          console.error('Failed to fetch sub-brands:', error)
        }
      }
    }
    setExpandedBrands(newExpanded)
  }

  const clearFilters = () => {
    setFilters({
      search: '',
      categoryId: '',
      brandId: '',
      prescriptionRequired: '',
      dosageForm: '',
      minPrice: '',
      maxPrice: '',
      sortBy: 'name',
      sortOrder: 'asc'
    })
    setPagination(prev => ({ ...prev, page: 1 }))
  }

  const closeFilters = () => {
    setShowFilters(false)
  }

  const handleAddToWishlist = (product) => {
    const token = localStorage.getItem('token')
    if (!token) {
      showMessage('Please login to use wishlist', 'error')
      return
    }

    const isInWishlist = wishlist.some(item => item.id === product.id)

    if (isInWishlist) {
      apiRequest(`/api/wishlist/${product.id}`, { method: 'DELETE' })
        .then(() => {
          setWishlist(prev => prev.filter(item => item.id !== product.id))
          showMessage('Removed from wishlist', 'success')
        })
        .catch((error) => {
          console.error('Failed to remove from wishlist:', error)
          showMessage('Failed to update wishlist', 'error')
        })
      return
    }

    apiRequest('/api/wishlist', {
      method: 'POST',
      body: JSON.stringify({ productId: product.id })
    })
      .then(() => {
        setWishlist(prev => [...prev, product])
        showMessage('Added to wishlist', 'success')
      })
      .catch((error) => {
        console.error('Failed to add to wishlist:', error)
        showMessage('Failed to update wishlist', 'error')
      })
  }

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(price)
  }

  return (
    <div className="catalogue-page">
      {/* Message Display */}
      {message && (
        <div className="message-display">
          <div className={`message ${message.type || 'success'}`}>
            {message.text || message}
            <button className="message-close" onClick={() => setMessage('')}>×</button>
          </div>
        </div>
      )}
      
      <div className="catalogue-header">
        <h2>Medicine Catalogue</h2>
        <div className="catalogue-controls">
          <div className="search-bar">
            <input
              type="text"
              placeholder="Search products..."
              value={filters.search}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="search-input"
            />
            <button className="search-btn" onClick={() => handleSearchChange(filters.search)}>
              Search
            </button>
          </div>
          
          <button className="filter-toggle-btn" onClick={() => setShowFilters(!showFilters)}>
            <span className="filter-icon">☰</span> Filters
            {Object.values(filters).some(val => val && val !== '') && (
              <span className="filter-indicator">●</span>
            )}
          </button>
          
          <div className="sort">
            <label>Sort: 
              <select value={filters.sortBy === 'price-low' ? 'price-low-asc' : filters.sortBy === 'price-high' ? 'price-high-desc' : `${filters.sortBy}-${filters.sortOrder}`} onChange={(e) => handleSortChange(e.target.value)}>
                <option value="name-asc">Name: A to Z</option>
                <option value="name-desc">Name: Z to A</option>
                <option value="price-low-asc">Price: Low to High</option>
                <option value="price-high-desc">Price: High to Low</option>
              </select>
            </label>
          </div>
        </div>
      </div>

      <div className="catalogue-wrapper">
        {/* Filter overlay for mobile */}
        {showFilters && <div className="filter-overlay active" onClick={closeFilters}></div>}
        
        <aside className={`catalogue-filters ${showFilters ? 'open' : 'closed'}`}>
          <div className="filters-header">
            <h3>Filters</h3>
            <button className="close-filters-btn" onClick={closeFilters}>✕</button>
          </div>

          {/* Categories */}
          <div className="filter-section">
            <h3>Categories</h3>
            <div className="filter-item">
              <select 
                value={filters.categoryId} 
                onChange={(e) => handleFilterChange('categoryId', e.target.value)}
                className="filter-select"
              >
                <option value="">All Categories</option>
                {categories.map(category => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Brands */}
          <div className="filter-section">
            <h3>Brands</h3>
            <div className="filter-item">
              <select 
                value={filters.brandId} 
                onChange={(e) => handleFilterChange('brandId', e.target.value)}
                className="filter-select"
              >
                <option value="">All Brands</option>
                {brands.map(brand => (
                  <option key={brand.id} value={brand.id}>
                    {brand.manufacturerName || brand.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Price Range */}
          <div className="filter-section">
            <h3>Price Range</h3>
            <div className="price-range-inputs">
              <input
                type="number"
                placeholder="Min Price"
                value={filters.minPrice}
                onChange={(e) => handleFilterChange('minPrice', e.target.value)}
                className="price-input"
              />
              <span>-</span>
              <input
                type="number"
                placeholder="Max Price"
                value={filters.maxPrice}
                onChange={(e) => handleFilterChange('maxPrice', e.target.value)}
                className="price-input"
              />
            </div>
          </div>

          {/* Prescription Required */}
          <div className="filter-section">
            <h3>Prescription</h3>
            <div className="filter-item">
              <select 
                value={filters.prescriptionRequired} 
                onChange={(e) => handleFilterChange('prescriptionRequired', e.target.value)}
                className="filter-select"
              >
                <option value="">All Products</option>
                <option value="true">Prescription Required</option>
                <option value="false">No Prescription Required</option>
              </select>
            </div>
          </div>

          {/* Dosage Form */}
          <div className="filter-section">
            <h3>Dosage Form</h3>
            <div className="filter-item">
              <select 
                value={filters.dosageForm} 
                onChange={(e) => handleFilterChange('dosageForm', e.target.value)}
                className="filter-select"
              >
                <option value="">All Forms</option>
                {dosageForms.map(form => (
                  <option key={form} value={form}>
                    {form.charAt(0) + form.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Clear Filters */}
          <button className="clear-filters-btn" onClick={clearFilters}>
            Clear All Filters
          </button>
        </aside>

        <div className="products-section">
          {loading ? (
            <div className="loading-spinner">Loading products...</div>
          ) : (
            <>
              <div className="products-count">
                Showing {products.length} of {pagination.total} products
              </div>
              <div className="products-grid">
                {products.map(product => (
                  <div key={product.id} className="product-card">
                    <div className="product-image-container">
                      {product.imageUrl ? (
                        <img 
                          src={product.imageUrl} 
                          alt={product.altText || product.name}
                          className="product-image"
                        />
                      ) : (
                        <div className="product-image-placeholder">
                          <div className="placeholder-icon">💊</div>
                          <span>No Image</span>
                        </div>
                      )}
                      {product.prescriptionRequired && (
                        <div className="prescription-badge">Rx</div>
                      )}
                      {!product.inStock && (
                        <div className="out-of-stock-overlay">
                          <span>Out of Stock</span>
                        </div>
                      )}
                      <button 
                        className={`wishlist-btn ${wishlist.some(item => item.id === product.id) ? 'active' : ''}`}
                        onClick={() => handleAddToWishlist(product)}
                        title="Add to Wishlist"
                      >
                        <span className="heart-icon">❤️</span>
                      </button>
                    </div>
                    
                    <div className="product-info">
                      <div className="product-header">
                        <h3 className="product-name">{product.name}</h3>
                      </div>
                      
                      <div className="product-pricing">
                        <div className="price-row">
                          <span className="current-price">₹{product.salePrice || product.mrp || product.currentPrice}</span>
                          {product.hasDiscount && (
                            <span className="discount-badge">-{product.discountPercentage}%</span>
                          )}
                        </div>
                        {product.mrp && product.salePrice && product.mrp > product.salePrice && (
                          <div className="original-price">₹{product.mrp}</div>
                        )}
                      </div>
                      
                      <div className="product-stock">
                        <span className={`stock-status ${product.inStock ? 'in-stock' : 'out-of-stock'}`}>
                          {product.inStock ? `${product.totalStock} in stock` : 'Out of Stock'}
                        </span>
                      </div>
                      
                      <div className="product-actions">
                        <button 
                          className={`action-btn add-to-cart ${!product.inStock ? 'disabled' : ''}`}
                          disabled={!product.inStock}
                          onClick={() => handleAddToCart(product)}
                        >
                          Add to Cart
                        </button>
                        <button 
                          className="action-btn view-details"
                          onClick={() => handleViewDetails(product)}
                        >
                          Details
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              
              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="pagination">
                  <button 
                    className="pagination-btn" 
                    disabled={pagination.page === 1}
                    onClick={() => handlePageChange(pagination.page - 1)}
                  >
                    Previous
                  </button>
                  
                  <div className="pagination-numbers">
                    {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                      let pageNum
                      if (pagination.totalPages <= 5) {
                        pageNum = i + 1
                      } else if (pagination.page <= 3) {
                        pageNum = i + 1
                      } else if (pagination.page >= pagination.totalPages - 2) {
                        pageNum = pagination.totalPages - 4 + i
                      } else {
                        pageNum = pagination.page - 2 + i
                      }
                      
                      return (
                        <button
                          key={pageNum}
                          className={`pagination-number ${pagination.page === pageNum ? 'active' : ''}`}
                          onClick={() => handlePageChange(pageNum)}
                        >
                          {pageNum}
                        </button>
                      )
                    })}
                  </div>
                  
                  <button 
                    className="pagination-btn" 
                    disabled={pagination.page === pagination.totalPages}
                    onClick={() => handlePageChange(pagination.page + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
              
              {products.length === 0 && (
                <div className="no-products">
                  <h3>No products found</h3>
                  <p>Try adjusting your filters or search terms</p>
                  <button onClick={clearFilters}>Clear Filters</button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default CataloguePage
