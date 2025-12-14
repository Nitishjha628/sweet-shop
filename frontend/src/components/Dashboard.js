import React, { useState, useEffect } from 'react';
import axios from 'axios';

function Dashboard({ user, onLogout }) {
  const [sweets, setSweets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  
  // Search states
  const [searchName, setSearchName] = useState('');
  const [searchCategory, setSearchCategory] = useState('');
  const [searchMinPrice, setSearchMinPrice] = useState('');
  const [searchMaxPrice, setSearchMaxPrice] = useState('');

  // Admin form states
  const [newSweet, setNewSweet] = useState({
    name: '',
    category: '',
    price: '',
    quantity: '',
    description: ''
  });

  const [editingSweet, setEditingSweet] = useState(null);

  const API_URL = 'http://localhost:5000/api';
  const token = localStorage.getItem('token');

  const config = {
    headers: { Authorization: `Bearer ${token}` }
  };

  // Fetch all sweets
  const fetchSweets = async () => {
    try {
      const response = await axios.get(`${API_URL}/sweets`, config);
      setSweets(response.data);
      setLoading(false);
    } catch (error) {
      showMessage('Error fetching sweets: ' + (error.response?.data?.error || error.message), 'error');
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSweets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Show message
  const showMessage = (msg, type = 'success') => {
    setMessage({ text: msg, type });
    setTimeout(() => setMessage(''), 3000);
  };

  // Search sweets
  const handleSearch = async (e) => {
    e.preventDefault();
    try {
      const params = new URLSearchParams();
      if (searchName) params.append('name', searchName);
      if (searchCategory) params.append('category', searchCategory);
      if (searchMinPrice) params.append('minPrice', searchMinPrice);
      if (searchMaxPrice) params.append('maxPrice', searchMaxPrice);

      const response = await axios.get(`${API_URL}/sweets/search?${params}`, config);
      setSweets(response.data);
    } catch (error) {
      showMessage('Error searching sweets', 'error');
    }
  };

  // Clear search
  const clearSearch = () => {
    setSearchName('');
    setSearchCategory('');
    setSearchMinPrice('');
    setSearchMaxPrice('');
    fetchSweets();
  };

  // Add new sweet (Admin)
  const handleAddSweet = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/sweets`, newSweet, config);
      showMessage('Sweet added successfully!');
      setNewSweet({ name: '', category: '', price: '', quantity: '', description: '' });
      fetchSweets();
    } catch (error) {
      showMessage('Error adding sweet: ' + (error.response?.data?.error || error.message), 'error');
    }
  };

  // Update sweet (Admin)
  const handleUpdateSweet = async (id) => {
    try {
      await axios.put(`${API_URL}/sweets/${id}`, editingSweet, config);
      showMessage('Sweet updated successfully!');
      setEditingSweet(null);
      fetchSweets();
    } catch (error) {
      showMessage('Error updating sweet', 'error');
    }
  };

  // Delete sweet (Admin)
  const handleDeleteSweet = async (id) => {
    if (window.confirm('Are you sure you want to delete this sweet?')) {
      try {
        await axios.delete(`${API_URL}/sweets/${id}`, config);
        showMessage('Sweet deleted successfully!');
        fetchSweets();
      } catch (error) {
        showMessage('Error deleting sweet', 'error');
      }
    }
  };

  // Restock sweet (Admin)
  const handleRestock = async (id, name) => {
    const quantity = prompt(`How many ${name} would you like to restock?`, '10');
    if (quantity && parseInt(quantity) > 0) {
      try {
        await axios.post(`${API_URL}/sweets/${id}/restock`, { quantity: parseInt(quantity) }, config);
        showMessage('Restock successful!');
        fetchSweets();
      } catch (error) {
        showMessage('Error restocking', 'error');
      }
    }
  };

  // Add to cart
  const addToCart = (sweet) => {
    if (sweet.quantity === 0) {
      showMessage('This sweet is out of stock!', 'error');
      return;
    }
    const existingItem = cart.find(item => item.id === sweet.id);
    if (existingItem) {
      setCart(cart.map(item => 
        item.id === sweet.id 
          ? { ...item, cartQuantity: item.cartQuantity + 1 }
          : item
      ));
      showMessage(`${sweet.name} quantity increased in cart!`);
    } else {
      setCart([...cart, { ...sweet, cartQuantity: 1 }]);
      showMessage(`${sweet.name} added to cart!`);
    }
  };

  // Remove from cart
  const removeFromCart = (sweetId) => {
    setCart(cart.filter(item => item.id !== sweetId));
    showMessage('Item removed from cart');
  };

  // Update cart quantity
  const updateCartQuantity = (sweetId, newQuantity) => {
    if (newQuantity < 1) {
      removeFromCart(sweetId);
      return;
    }
    setCart(cart.map(item => 
      item.id === sweetId 
        ? { ...item, cartQuantity: newQuantity }
        : item
    ));
  };

  // Calculate total
  const getCartTotal = () => {
    return cart.reduce((total, item) => total + (item.price * item.cartQuantity), 0);
  };

  if (loading) {
    return <div className="loading">Loading sweets...</div>;
  }

  return (
    <div className="dashboard">
      {/* Header */}
      <div className="dashboard-header">
        <h1>🍬 Indian Mithai Shop</h1>
        <div className="user-info">
          <button className="btn-cart" onClick={() => setShowCart(!showCart)}>
            🛒 Cart ({cart.length})
          </button>
          <span>Welcome, {user.username}!</span>
          {user.isAdmin === 1 && <span className="admin-badge">Admin</span>}
          <button className="btn-logout" onClick={onLogout}>Logout</button>
        </div>
      </div>

      <div className="dashboard-content">
        {/* Message */}
        {message && (
          <div className={message.type === 'error' ? 'error-message' : 'success-message'}>
            {message.text}
          </div>
        )}

        {/* Shopping Cart Sidebar */}
        {showCart && (
          <div className="cart-sidebar">
            <div className="cart-header">
              <h3>🛒 Shopping Cart</h3>
              <button onClick={() => setShowCart(false)} className="cart-close">✖</button>
            </div>
            <div className="cart-items">
              {cart.length === 0 ? (
                <p className="empty-cart">Your cart is empty</p>
              ) : (
                <>
                  {cart.map(item => (
                    <div key={item.id} className="cart-item">
                      <div className="cart-item-info">
                        <h4>{item.name}</h4>
                        <p className="cart-item-price">₹{item.price} × {item.cartQuantity}</p>
                      </div>
                      <div className="cart-item-controls">
                        <button onClick={() => updateCartQuantity(item.id, item.cartQuantity - 1)}>-</button>
                        <span>{item.cartQuantity}</span>
                        <button onClick={() => updateCartQuantity(item.id, item.cartQuantity + 1)}>+</button>
                        <button onClick={() => removeFromCart(item.id)} className="cart-remove">🗑️</button>
                      </div>
                      <div className="cart-item-total">₹{(item.price * item.cartQuantity).toFixed(2)}</div>
                    </div>
                  ))}
                  <div className="cart-total">
                    <h3>Total: ₹{getCartTotal().toFixed(2)}</h3>
                    <button className="btn-checkout">Proceed to Checkout</button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Search Section */}
        <div className="search-section">
          <h3>🔍 Search Sweets</h3>
          <form onSubmit={handleSearch} className="search-form">
            <input
              type="text"
              placeholder="Name"
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
            />
            <input
              type="text"
              placeholder="Category"
              value={searchCategory}
              onChange={(e) => setSearchCategory(e.target.value)}
            />
            <input
              type="number"
              placeholder="Min Price"
              value={searchMinPrice}
              onChange={(e) => setSearchMinPrice(e.target.value)}
            />
            <input
              type="number"
              placeholder="Max Price"
              value={searchMaxPrice}
              onChange={(e) => setSearchMaxPrice(e.target.value)}
            />
            <button type="submit" className="btn-search">Search</button>
            <button type="button" className="btn-search" onClick={clearSearch}>Clear</button>
          </form>
        </div>

        {/* Admin Section */}
        {user.isAdmin === 1 && (
          <div className="admin-section">
            <h3>➕ Add New Sweet</h3>
            <form onSubmit={handleAddSweet}>
              <div className="admin-form">
                <input
                  type="text"
                  placeholder="Name"
                  value={newSweet.name}
                  onChange={(e) => setNewSweet({...newSweet, name: e.target.value})}
                  required
                />
                <input
                  type="text"
                  placeholder="Category"
                  value={newSweet.category}
                  onChange={(e) => setNewSweet({...newSweet, category: e.target.value})}
                  required
                />
                <input
                  type="number"
                  step="0.01"
                  placeholder="Price (₹)"
                  value={newSweet.price}
                  onChange={(e) => setNewSweet({...newSweet, price: e.target.value})}
                  required
                />
                <input
                  type="number"
                  placeholder="Quantity"
                  value={newSweet.quantity}
                  onChange={(e) => setNewSweet({...newSweet, quantity: e.target.value})}
                  required
                />
                <textarea
                  placeholder="Description"
                  value={newSweet.description}
                  onChange={(e) => setNewSweet({...newSweet, description: e.target.value})}
                />
              </div>
              <button type="submit" className="btn-add">Add Sweet</button>
            </form>
          </div>
        )}

        {/* Sweets Grid */}
        <div className="sweets-grid">
          {sweets.length === 0 ? (
            <div className="no-sweets">No sweets found</div>
          ) : (
            sweets.map((sweet) => (
              <div key={sweet.id} className="sweet-card">
                {editingSweet && editingSweet.id === sweet.id ? (
                  // Edit Mode
                  <div>
                    <input
                      type="text"
                      value={editingSweet.name}
                      onChange={(e) => setEditingSweet({...editingSweet, name: e.target.value})}
                      style={{width: '100%', marginBottom: '10px', padding: '8px'}}
                    />
                    <input
                      type="text"
                      value={editingSweet.category}
                      onChange={(e) => setEditingSweet({...editingSweet, category: e.target.value})}
                      style={{width: '100%', marginBottom: '10px', padding: '8px'}}
                    />
                    <input
                      type="number"
                      step="0.01"
                      value={editingSweet.price}
                      onChange={(e) => setEditingSweet({...editingSweet, price: e.target.value})}
                      style={{width: '100%', marginBottom: '10px', padding: '8px'}}
                    />
                    <input
                      type="number"
                      value={editingSweet.quantity}
                      onChange={(e) => setEditingSweet({...editingSweet, quantity: e.target.value})}
                      style={{width: '100%', marginBottom: '10px', padding: '8px'}}
                    />
                    <textarea
                      value={editingSweet.description}
                      onChange={(e) => setEditingSweet({...editingSweet, description: e.target.value})}
                      style={{width: '100%', marginBottom: '10px', padding: '8px'}}
                    />
                    <button onClick={() => handleUpdateSweet(sweet.id)} className="btn-add">Save</button>
                    <button onClick={() => setEditingSweet(null)} className="btn-delete" style={{marginLeft: '10px'}}>Cancel</button>
                  </div>
                ) : (
                  // Display Mode
                  <>
                    <h3>{sweet.name}</h3>
                    <span className="sweet-category">{sweet.category}</span>
                    <div className="sweet-price">₹{sweet.price}</div>
                    <div className={sweet.quantity === 0 ? 'sweet-quantity out-of-stock' : 'sweet-quantity'}>
                      {sweet.quantity === 0 ? 'Out of Stock' : `${sweet.quantity} in stock`}
                    </div>
                    {sweet.description && <p className="sweet-description">{sweet.description}</p>}
                    
                    <div className="sweet-actions">
                      <button 
                        className="btn-purchase" 
                        onClick={() => addToCart(sweet)}
                        disabled={sweet.quantity === 0}
                      >
                        Add to Cart
                      </button>
                      
                      {user.isAdmin === 1 && (
                        <>
                          <button className="btn-edit" onClick={() => setEditingSweet(sweet)}>
                            Edit
                          </button>
                          <button className="btn-delete" onClick={() => handleDeleteSweet(sweet.id)}>
                            Delete
                          </button>
                          <button className="btn-restock" onClick={() => handleRestock(sweet.id, sweet.name)}>
                            Restock
                          </button>
                        </>
                      )}
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;