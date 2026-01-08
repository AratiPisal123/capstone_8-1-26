import { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom'
import { logout } from '../redux/slices/authSlice'
import HomePage from './pages/HomePage'
import CataloguePage from './pages/CataloguePage'
import SubscriptionsPage from './pages/SubscriptionsPage'
import OrdersPage from './pages/OrdersPage'
import WishlistPage from './pages/WishlistPage'
import AddressesPage from './pages/AddressesPage'
import SupportPage from './pages/SupportPage'
import OrderDetailsPage from './pages/OrderDetailsPage'
import OrderTrackingPage from './pages/OrderTrackingPage'
import OffersPage from './pages/OffersPage'
import InvoicePage from './pages/InvoicePage'
import ShoppingCartPage from './pages/ShoppingCartPage'
import PrescriptionManagementPage from './pages/PrescriptionManagementPage'
import OrderConfirmationPage from './pages/OrderConfirmationPage'
import CheckoutPage from './pages/CheckoutPage'
import ProfilePage from './pages/ProfilePage'
import ProductDetailPage from './pages/ProductDetailPage'
import './Dashboard.css'
import './DashboardSearch.css'

function Dashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [showSearchResults, setShowSearchResults] = useState(false)
  const [searchResults, setSearchResults] = useState([])
  const [suggestions, setSuggestions] = useState([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const user = useSelector(state => state.auth?.user)
  const dispatch = useDispatch()

  // Debounce function for suggestions
  const debounce = (func, delay) => {
    let timeoutId
    return (...args) => {
      clearTimeout(timeoutId)
      timeoutId = setTimeout(() => func.apply(null, args), delay)
    }
  }

  // Fetch suggestions as user types
  const fetchSuggestions = debounce(async (query) => {
    if (!query.trim() || query.length < 2) {
      setSuggestions([])
      setShowSuggestions(false)
      return
    }

    setIsLoadingSuggestions(true)
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`http://localhost:8081/api/products/search?q=${encodeURIComponent(query)}&sortBy=name&sortOrder=asc&page=1&limit=5`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })
      
      if (response.ok) {
        const data = await response.json()
        setSuggestions(data.products || [])
        setShowSuggestions(true)
        console.log('Search suggestions:', data.products)
      }
    } catch (error) {
      console.error('Suggestions fetch error:', error)
      setSuggestions([])
    } finally {
      setIsLoadingSuggestions(false)
    }
  }, 300)

  const handleSearch = async (query) => {
    setSearchQuery(query)
    setShowSuggestions(false)
    
    if (!query.trim()) {
      setShowSearchResults(false)
      setSearchResults([])
      setSuggestions([])
      return
    }

    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`http://localhost:8081/api/products/search?q=${encodeURIComponent(query)}&sortBy=name&sortOrder=asc&page=1&limit=10`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })
      
      if (response.ok) {
        const data = await response.json()
        setSearchResults(data.products || [])
        setShowSearchResults(true)
        console.log('Search results:', data.products)
      } else {
        console.error('Search failed:', response.status)
      }
    } catch (error) {
      console.error('Search error:', error)
    }
  }

  const handleSuggestionClick = (product) => {
    setSearchQuery(product.name)
    setShowSuggestions(false)
    setSuggestions([])
    handleSearch(product.name)
  }

  const handleSearchInputChange = (value) => {
    setSearchQuery(value)
    fetchSuggestions(value)
  }

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showSuggestions && !event.target.closest('.search-input-wrapper')) {
        setShowSuggestions(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showSuggestions])

  const handleLogout = () => {
    console.log('Logout initiated')
    dispatch(logout())
    navigate('/login')
  }

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen)
  }

  const closeSidebar = () => {
    setSidebarOpen(false)
  }

  const menuItems = [
    { id: 'home', label: 'Home', icon: '🏠', path: '/home' },
    { id: 'catalogue', label: 'Catalogue', icon: '📚', path: '/catalogue' },
    { id: 'subscriptions', label: 'Subscriptions', icon: '🔄', path: '/subscriptions' },
    { id: 'orders', label: 'Orders', icon: '📦', path: '/orders' },
    { id: 'wishlist', label: 'Wishlist', icon: '❤️', path: '/wishlist' },
    { id: 'addresses', label: 'Addresses', icon: '📍', path: '/addresses' },
    { id: 'support', label: 'Support', icon: '💬', path: '/support' },
    { id: 'offers', label: 'Offers', icon: '🏷️', path: '/offers' },
    { id: 'invoices', label: 'Invoices', icon: '📄', path: '/invoices' },
    { id: 'shopping-cart', label: 'Cart', icon: '🛒', path: '/shopping-cart' },
    { id: 'prescriptions', label: 'Prescriptions', icon: '💊', path: '/prescriptions' }
  ]

  const isActive = (path) => {
    return location.pathname === path
  }

  return (
    <div className="dashboard-wrapper">
      <header className="dashboard-header">
        <div className="header-left">
          <button className="menu-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>☰</button>
          <h1 className="header-logo">🏥 Medbudy</h1>
        </div>
        <div className="header-search-container">
          <div className="search-input-wrapper">
            <input 
              type="text" 
              className="header-search" 
              placeholder="Search products..." 
              value={searchQuery}
              onChange={(e) => handleSearchInputChange(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === 'Enter') {
                  handleSearch(e.target.value)
                }
              }}
              onFocus={() => {
                if (searchQuery.length >= 2 && suggestions.length > 0) {
                  setShowSuggestions(true)
                }
              }}
            />
            
            {/* Auto-suggestions Dropdown */}
            {showSuggestions && suggestions.length > 0 && (
              <div className="suggestions-dropdown">
                {isLoadingSuggestions ? (
                  <div className="suggestions-loading">
                    <div className="loading-spinner"></div>
                    <span>Loading suggestions...</span>
                  </div>
                ) : (
                  suggestions.map((product, index) => (
                    <div 
                      key={product.id} 
                      className="suggestion-item"
                      onClick={() => handleSuggestionClick(product)}
                    >
                      <div className="suggestion-image">
                        {product.imageUrl ? (
                          <img src={product.imageUrl} alt={product.name} />
                        ) : (
                          <div className="suggestion-placeholder">💊</div>
                        )}
                      </div>
                      <div className="suggestion-info">
                        <div className="suggestion-name">{product.name}</div>
                        <div className="suggestion-price">₹{product.salePrice || product.mrp}</div>
                        <div className="suggestion-description">{product.description?.substring(0, 60)}...</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
        <div className="header-right">
          <button 
            className={`header-icon-btn ${isActive('/wishlist') ? 'active' : ''}`}
            onClick={() => navigate('/wishlist')}
            title="Wishlist"
          >
            ❤️
          </button>
          <button 
            className={`header-icon-btn ${isActive('/offers') ? 'active' : ''}`}
            onClick={() => navigate('/offers')}
            title="Offers"
          >
            🛍️ Offers
          </button>
          <button 
            className={`header-icon-btn ${isActive('/shopping-cart') ? 'active' : ''}`}
            onClick={() => navigate('/shopping-cart')}
            title="Shopping Cart"
          >
            🛒 Cart (2)
          </button>
        </div>
      </header>

      <div className="dashboard-container">
        <aside className={`dashboard-sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
          <div 
            className="sidebar-user"
            onClick={() => navigate('/profile')}
            style={{ cursor: 'pointer' }}
          >
            <div className="user-avatar">{user?.name?.charAt(0) || 'C'}</div>
            <p className="user-name">{user?.name || 'John Doe'}</p>
            <p className="user-type">B2C Customer</p>
          </div>

          <nav className="sidebar-menu">
            <ul>
              {menuItems.map(item => (
                <li 
                  key={item.id}
                  onClick={() => navigate(item.path)} 
                  className={isActive(item.path) ? 'active' : ''}
                >
                  <span className="menu-icon">{item.icon}</span>
                  <span className="menu-label">{item.label}</span>
                </li>
              ))}
            </ul>
          </nav>

          <button onClick={handleLogout} className="sidebar-logout">Logout</button>
        </aside>

        <main className="dashboard-main">
          <div className="dashboard-content">
            {/* Search Results Overlay */}
            {showSearchResults && (
              <div className="search-results-overlay">
                <div className="search-results-header">
                  <h3>Search Results</h3>
                  <button className="close-search-results" onClick={() => setShowSearchResults(false)}>
                    ✕
                  </button>
                </div>
                <div className="search-results-grid">
                  {searchResults.length > 0 ? (
                    searchResults.map(product => (
                      <div key={product.id} className="search-result-card" onClick={() => {
                        navigate(`/products/${product.id}`)
                        setShowSearchResults(false)
                        setSearchQuery('')
                      }}>
                        <div className="search-result-image">
                          {product.imageUrl ? (
                            <img src={product.imageUrl} alt={product.name} />
                          ) : (
                            <div className="placeholder-icon">💊</div>
                          )}
                        </div>
                        <div className="search-result-info">
                          <h4>{product.name}</h4>
                          <p className="search-result-price">₹{product.salePrice || product.mrp}</p>
                          <p className="search-result-description">{product.description?.substring(0, 100)}...</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="no-search-results">
                      <p>No products found for "{searchQuery}"</p>
                    </div>
                  )}
                </div>
              </div>
            )}
            
            <Routes>
              <Route path="/home" element={<HomePage />} />
              <Route path="/catalogue" element={<CataloguePage />} />
              <Route path="/subscriptions" element={<SubscriptionsPage />} />
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/wishlist" element={<WishlistPage />} />
              <Route path="/addresses" element={<AddressesPage />} />
              <Route path="/support" element={<SupportPage />} />
              <Route path="/order-details/:orderNumber" element={<OrderDetailsPage />} />
              <Route path="/order-tracking" element={<OrderTrackingPage />} />
              <Route path="/offers" element={<OffersPage />} />
              <Route path="/invoices" element={<InvoicePage />} />
              <Route path="/shopping-cart" element={<ShoppingCartPage />} />
              <Route path="/prescriptions" element={<PrescriptionManagementPage />} />
              <Route path="/order-confirmation" element={<OrderConfirmationPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/products/:id" element={<ProductDetailPage />} />
              <Route path="/products/:sku" element={<ProductDetailPage />} />
              <Route path="/products" element={<CataloguePage />} />
              <Route path="/" element={<HomePage />} />
            </Routes>
          </div>
        </main>
      </div>
    </div>
  )
}

export default Dashboard
