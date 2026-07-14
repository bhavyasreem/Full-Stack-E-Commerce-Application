const API_BASE = 'http://127.0.0.1:8000';

// Global State
let currentUser = null;
let cartItems = [];

// Helper: Format currency
function formatCurrency(amount) {
    return Number(amount).toLocaleString('en-IN');
}

// Helper: Show notifications
function showNotification(message, type = 'success') {
    const toast = document.createElement('div');
    toast.style.position = 'fixed';
    toast.style.bottom = '20px';
    toast.style.right = '20px';
    toast.style.padding = '1rem 2rem';
    toast.style.borderRadius = '8px';
    toast.style.color = '#fff';
    toast.style.fontWeight = 'bold';
    toast.style.zIndex = '9999';
    toast.style.boxShadow = '0 4px 12px rgba(0,0,0,0.3)';
    toast.style.transition = 'all 0.3s ease';
    toast.style.transform = 'translateY(100px)';
    toast.style.opacity = '0';

    if (type === 'success') {
        toast.style.background = 'linear-gradient(135deg, #00f2fe 0%, #4facfe 100%)';
    } else {
        toast.style.background = 'linear-gradient(135deg, #ff007a 0%, #7900f2 100%)';
    }

    toast.textContent = message;
    document.body.appendChild(toast);

    // Animate in
    setTimeout(() => {
        toast.style.transform = 'translateY(0)';
        toast.style.opacity = '1';
    }, 100);

    // Animate out
    setTimeout(() => {
        toast.style.transform = 'translateY(100px)';
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    loadUserState();
    updateCartBadge();
    
    // Page-specific initializations
    initNavbar();
    
    if (document.getElementById('home-hero')) initHomePage();
    if (document.getElementById('login-form')) initLoginPage();
    if (document.getElementById('register-form')) initRegisterPage();
    if (document.getElementById('catalog-products')) initProductsPage();
    if (document.getElementById('cart-page')) initCartPage();
    if (document.getElementById('checkout-form')) initCheckoutPage();
    if (document.getElementById('orders-list')) initOrdersPage();
    if (document.getElementById('dashboard-page')) initDashboardPage();
});

// Load User from LocalStorage
function loadUserState() {
    const userStr = localStorage.getItem('ecommerce_user');
    if (userStr) {
        currentUser = JSON.parse(userStr);
    }
}

// Update Cart Badge count
async function updateCartBadge() {
    const badge = document.querySelector('.cart-badge');
    if (!badge) return;
    
    if (currentUser) {
        try {
            const res = await fetch(`${API_BASE}/cart/?customer_name=${encodeURIComponent(currentUser.full_name)}`);
            if (res.ok) {
                const items = await res.json();
                cartItems = items;
                const totalCount = items.reduce((acc, item) => acc + item.quantity, 0);
                badge.textContent = totalCount;
                badge.style.display = totalCount > 0 ? 'flex' : 'none';
            }
        } catch (e) {
            console.error("Error updating cart badge:", e);
        }
    } else {
        // Fallback local cart count
        const localCart = JSON.parse(localStorage.getItem('local_cart') || '[]');
        const totalCount = localCart.reduce((acc, item) => acc + item.quantity, 0);
        badge.textContent = totalCount;
        badge.style.display = totalCount > 0 ? 'flex' : 'none';
    }
}

// Set up Navbar User Displays
function initNavbar() {
    const userMenu = document.getElementById('navbar-user-menu');
    if (!userMenu) return;
    
    userMenu.innerHTML = '';
    
    if (currentUser) {
        userMenu.innerHTML = `
            <div class="user-info-badge">
                <div class="user-avatar">${currentUser.full_name.charAt(0).toUpperCase()}</div>
                <span class="user-name">${currentUser.full_name}</span>
            </div>
            ${currentUser.is_admin ? '<a href="dashboard.html" style="font-weight:700; color:var(--secondary);">Admin</a>' : '<a href="dashboard.html">Dashboard</a>'}
            <button class="btn-logout" id="logout-btn">Logout</button>
        `;
        
        document.getElementById('logout-btn').addEventListener('click', () => {
            localStorage.removeItem('ecommerce_user');
            currentUser = null;
            showNotification("Logged out successfully");
            setTimeout(() => window.location.href = 'index.html', 1000);
        });
    } else {
        userMenu.innerHTML = `
            <a href="login.html" class="btn-login">Login</a>
            <a href="register.html" class="btn-register">Register</a>
        `;
    }
}

// =====================================================================
// HOME PAGE LOGIC
// =====================================================================
async function initHomePage() {
    // Load category categories sliders
    const catGrid = document.getElementById('home-categories');
    const prodGrid = document.getElementById('featured-products');
    
    if (catGrid) {
        try {
            const res = await fetch(`${API_BASE}/categories/`);
            if (res.ok) {
                const categories = await res.json();
                catGrid.innerHTML = categories.map(cat => `
                    <div class="glass-container category-card" onclick="window.location.href='products.html?category=${encodeURIComponent(cat.category_name)}'">
                        <h3>${cat.category_name}</h3>
                        <p>${cat.description || 'Quality selections available.'}</p>
                    </div>
                `).join('');
            }
        } catch (e) {
            console.error(e);
        }
    }
    
    if (prodGrid) {
        try {
            const res = await fetch(`${API_BASE}/products/`);
            if (res.ok) {
                const products = await res.json();
                // Pick first 4 products
                const featured = products.slice(0, 4);
                prodGrid.innerHTML = featured.map(prod => renderProductCard(prod)).join('');
            }
        } catch (e) {
            console.error(e);
        }
    }
}

function renderProductCard(prod) {
    const ratingVal = prod.rating || 0.0;
    const isWishlisted = currentUser && currentUser.wishlist && currentUser.wishlist.includes(prod.product_id);
    
    return `
        <div class="glass-container product-card">
            <div class="product-image-wrap">
                <img src="${prod.image_url}" alt="${prod.product_name}">
                <button class="wishlist-btn ${isWishlisted ? 'active' : ''}" onclick="toggleWishlist(${prod.product_id}, this)">
                    ❤️
                </button>
                <div class="product-badge">${prod.stock > 0 ? 'In Stock' : 'Out of Stock'}</div>
            </div>
            <div class="product-body">
                <span class="product-category">${prod.category}</span>
                <h3 class="product-title" onclick="viewProductDetails(${prod.product_id})">${prod.product_name}</h3>
                <div class="product-rating">
                    <span class="rating-stars">${'★'.repeat(Math.round(ratingVal))}${'☆'.repeat(5 - Math.round(ratingVal))}</span>
                    <span class="rating-value">${ratingVal}</span>
                    <span class="rating-count">(${prod.reviews ? prod.reviews.length : 0} reviews)</span>
                </div>
                <div class="product-footer">
                    <span class="product-price">${formatCurrency(prod.price)}</span>
                    <button class="btn-add-cart" onclick="addToCart(${prod.product_id})" ${prod.stock <= 0 ? 'disabled' : ''}>
                        🛒
                    </button>
                </div>
            </div>
        </div>
    `;
}

// Toggle Wishlist (Bonus Feature 2)
async function toggleWishlist(productId, btn) {
    if (!currentUser) {
        showNotification("Please login to manage wishlist", "error");
        return;
    }
    
    let wishlist = currentUser.wishlist || [];
    const index = wishlist.indexOf(productId);
    if (index > -1) {
        wishlist.splice(index, 1);
        btn.classList.remove('active');
        showNotification("Removed from wishlist");
    } else {
        wishlist.push(productId);
        btn.classList.add('active');
        showNotification("Added to wishlist");
    }
    
    currentUser.wishlist = wishlist;
    localStorage.setItem('ecommerce_user', JSON.stringify(currentUser));
    
    // Sync with database
    try {
        await fetch(`${API_BASE}/customers/update/${currentUser.customer_id}/`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ wishlist: wishlist })
        });
    } catch (e) {
        console.error("Error updating wishlist in DB:", e);
    }
}

// View Details Modal (Bonus Feature 3)
async function viewProductDetails(productId) {
    try {
        const res = await fetch(`${API_BASE}/products/`);
        if (res.ok) {
            const products = await res.json();
            const prod = products.find(p => p.product_id === productId);
            if (!prod) return;
            
            // Create details modal dynamically
            const modal = document.createElement('div');
            modal.className = 'modal-overlay open';
            modal.innerHTML = `
                <div class="glass-container modal-card" style="max-height: 90vh; overflow-y: auto;">
                    <div class="modal-header">
                        <h3>Product Details</h3>
                        <button class="btn-close-modal" onclick="this.closest('.modal-overlay').remove()">×</button>
                    </div>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; margin-bottom: 2rem;">
                        <img src="${prod.image_url}" style="width:100%; border-radius:12px; height: 240px; object-fit: cover;">
                        <div>
                            <span style="color:var(--secondary); font-weight:700; text-transform:uppercase; font-size:0.8rem;">${prod.brand}</span>
                            <h2 style="margin: 0.5rem 0 1rem 0;">${prod.product_name}</h2>
                            <p style="color:var(--text-muted); font-size:0.92rem; line-height:1.5; margin-bottom:1.5rem;">${prod.description || 'No description available.'}</p>
                            <h3 style="color:var(--text-main); font-size:1.6rem; margin-bottom:1rem;">₹${formatCurrency(prod.price)}</h3>
                            <button class="btn-primary" onclick="addToCart(${prod.product_id}); this.closest('.modal-overlay').remove();" ${prod.stock <= 0 ? 'disabled' : ''} style="width:100%;">
                                Add to Cart 🛒
                            </button>
                        </div>
                    </div>
                    
                    <!-- Review Section (Bonus Feature 3) -->
                    <div style="border-top: 1px solid var(--border-color); padding-top: 1.5rem;">
                        <h4>Reviews & Ratings</h4>
                        <div id="modal-reviews-list" style="margin-top: 1rem; display:flex; flex-direction:column; gap: 1rem;">
                            ${prod.reviews && prod.reviews.length > 0 ? prod.reviews.map(rev => `
                                <div style="background:rgba(255,255,255,0.02); padding:1rem; border-radius:8px; border:1px solid var(--border-color)">
                                    <div style="display:flex; justify-content:space-between; margin-bottom:0.4rem;">
                                        <strong>${rev.customer_name}</strong>
                                        <span style="color:#ffb800;">${'★'.repeat(rev.rating)}${'☆'.repeat(5 - rev.rating)}</span>
                                    </div>
                                    <p style="font-size:0.9rem; color:var(--text-muted);">${rev.comment}</p>
                                </div>
                            `).join('') : '<p style="color:var(--text-muted);">No reviews yet. Be the first to review!</p>'}
                        </div>
                        
                        <!-- Add Review Form -->
                        ${currentUser ? `
                            <form id="add-review-form" style="margin-top: 1.5rem; display:flex; flex-direction:column; gap:1rem;">
                                <h5>Add Your Review</h5>
                                <div style="display:flex; align-items:center; gap:1rem;">
                                    <label>Rating:</label>
                                    <select class="form-control" name="rating" style="width: 80px; padding:0.4rem;">
                                        <option value="5">5 ★</option>
                                        <option value="4">4 ★</option>
                                        <option value="3">3 ★</option>
                                        <option value="2">2 ★</option>
                                        <option value="1">1 ★</option>
                                    </select>
                                </div>
                                <textarea class="form-control" name="comment" placeholder="Write your review here..." rows="3" required></textarea>
                                <button type="submit" class="btn-secondary" style="align-self:flex-start; padding: 0.6rem 1.2rem;">Submit Review</button>
                            </form>
                        ` : '<p style="margin-top:1.5rem; color:var(--text-muted);">Log in to write a review.</p>'}
                    </div>
                </div>
            `;
            
            document.body.appendChild(modal);
            
            // Handle review submission
            const form = modal.querySelector('#add-review-form');
            if (form) {
                form.addEventListener('submit', async (e) => {
                    e.preventDefault();
                    const rating = form.rating.value;
                    const comment = form.comment.value;
                    
                    try {
                        const reviewRes = await fetch(`${API_BASE}/products/${productId}/reviews/`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                customer_name: currentUser.full_name,
                                rating: rating,
                                comment: comment
                            })
                        });
                        
                        if (reviewRes.ok) {
                            showNotification("Review added successfully");
                            modal.remove();
                            // Refresh list if applicable
                            if (document.getElementById('catalog-products')) loadCatalogProducts();
                        }
                    } catch (e) {
                        console.error(e);
                    }
                });
            }
        }
    } catch (e) {
        console.error(e);
    }
}

// Add to Cart action
async function addToCart(productId) {
    if (!currentUser) {
        showNotification("Please login to add products to the cart", "error");
        setTimeout(() => window.location.href = 'login.html', 1000);
        return;
    }
    
    try {
        const prodRes = await fetch(`${API_BASE}/products/`);
        if (prodRes.ok) {
            const products = await prodRes.json();
            const prod = products.find(p => p.product_id === productId);
            if (!prod) return;
            
            // Call API
            const cartRes = await fetch(`${API_BASE}/cart/add/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    customer_name: currentUser.full_name,
                    product_name: prod.product_name,
                    quantity: 1,
                    price: prod.price,
                    total_price: prod.price,
                    image_url: prod.image_url
                })
            });
            
            if (cartRes.ok) {
                showNotification("Product added to cart!");
                updateCartBadge();
            } else {
                const err = await cartRes.json();
                showNotification(err.error || "Failed to add to cart", "error");
            }
        }
    } catch (e) {
        console.error("Cart error:", e);
    }
}

// =====================================================================
// AUTHENTICATION PAGES (LOGIN/REGISTER)
// =====================================================================
function initLoginPage() {
    const form = document.getElementById('login-form');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = form.email.value.trim();
        const password = form.password.value.trim();
        
        try {
            const res = await fetch(`${API_BASE}/customers/login/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            
            if (res.ok) {
                const user = await res.json();
                localStorage.setItem('ecommerce_user', JSON.stringify(user));
                showNotification("Welcome back, " + user.full_name + "!");
                setTimeout(() => window.location.href = user.is_admin ? 'dashboard.html' : 'index.html', 1200);
            } else {
                const err = await res.json();
                showNotification(err.error || "Invalid Credentials", "error");
            }
        } catch (err) {
            showNotification("Server error, try again", "error");
        }
    });
}

function initRegisterPage() {
    const form = document.getElementById('register-form');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fullName = form.full_name.value.trim();
        const email = form.email.value.trim();
        const phone = form.phone.value.trim();
        const address = form.address.value.trim();
        const password = form.password.value.trim();
        
        try {
            const res = await fetch(`${API_BASE}/customers/add/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    full_name: fullName,
                    email: email,
                    phone: phone,
                    address: address,
                    password: password
                })
            });
            
            if (res.ok) {
                showNotification("Registration successful! Please log in.");
                setTimeout(() => window.location.href = 'login.html', 1500);
            } else {
                const err = await res.json();
                showNotification(err.error || "Registration failed", "error");
            }
        } catch (err) {
            showNotification("Server error, try again", "error");
        }
    });
}

// =====================================================================
// PRODUCTS CATALOG PAGE LOGIC
// =====================================================================
let currentFilters = {
    search: '',
    category: '',
    brand: '',
    min_price: '',
    max_price: ''
};

async function initProductsPage() {
    // Check URL parameters for initial category filter
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.has('category')) {
        currentFilters.category = urlParams.get('category');
    }
    
    // Load categories list in sidebar
    await loadSidebarCategories();
    
    // Add event listeners for filters
    const searchInp = document.getElementById('search-input');
    if (searchInp) {
        searchInp.value = urlParams.get('search') || '';
        currentFilters.search = searchInp.value;
        
        searchInp.addEventListener('input', (e) => {
            currentFilters.search = e.target.value;
            loadCatalogProducts();
        });
    }
    
    const minPrice = document.getElementById('price-min');
    const maxPrice = document.getElementById('price-max');
    if (minPrice && maxPrice) {
        minPrice.addEventListener('input', (e) => {
            currentFilters.min_price = e.target.value;
            loadCatalogProducts();
        });
        maxPrice.addEventListener('input', (e) => {
            currentFilters.max_price = e.target.value;
            loadCatalogProducts();
        });
    }
    
    loadCatalogProducts();
}

async function loadSidebarCategories() {
    const list = document.getElementById('sidebar-categories-list');
    if (!list) return;
    
    try {
        const res = await fetch(`${API_BASE}/categories/`);
        if (res.ok) {
            const categories = await res.json();
            
            let html = `
                <label class="checkbox-label">
                    <input type="radio" name="category_filter" value="" ${currentFilters.category === '' ? 'checked' : ''}>
                    All Categories
                </label>
            `;
            
            categories.forEach(cat => {
                html += `
                    <label class="checkbox-label">
                        <input type="radio" name="category_filter" value="${cat.category_name}" ${currentFilters.category === cat.category_name ? 'checked' : ''}>
                        ${cat.category_name}
                    </label>
                `;
            });
            
            list.innerHTML = html;
            
            // Attach event change listener
            list.querySelectorAll('input[type="radio"]').forEach(radio => {
                radio.addEventListener('change', (e) => {
                    currentFilters.category = e.target.value;
                    loadCatalogProducts();
                });
            });
        }
    } catch (e) {
        console.error(e);
    }
}

async function loadCatalogProducts() {
    const grid = document.getElementById('catalog-products');
    const statsText = document.getElementById('catalog-stats-text');
    if (!grid) return;
    
    grid.innerHTML = '<p style="color:var(--text-muted);">Loading products...</p>';
    
    // Construct query parameters
    let params = new URLSearchParams();
    if (currentFilters.search) params.append('search', currentFilters.search);
    if (currentFilters.category) params.append('category', currentFilters.category);
    if (currentFilters.brand) params.append('brand', currentFilters.brand);
    if (currentFilters.min_price) params.append('min_price', currentFilters.min_price);
    if (currentFilters.max_price) params.append('max_price', currentFilters.max_price);
    
    try {
        const res = await fetch(`${API_BASE}/products/?${params.toString()}`);
        if (res.ok) {
            const products = await res.json();
            
            if (statsText) {
                statsText.textContent = `Showing ${products.length} products`;
            }
            
            if (products.length === 0) {
                grid.innerHTML = '<p style="color:var(--text-muted); grid-column: span 3; text-align:center; padding: 3rem 0;">No products match your criteria.</p>';
                return;
            }
            
            grid.innerHTML = products.map(prod => renderProductCard(prod)).join('');
        }
    } catch (e) {
        grid.innerHTML = '<p style="color:var(--accent);">Error loading products from server.</p>';
    }
}

// =====================================================================
// SHOPPING CART PAGE LOGIC
// =====================================================================
async function initCartPage() {
    if (!currentUser) {
        showNotification("Please login to see your cart", "error");
        setTimeout(() => window.location.href = 'login.html', 1000);
        return;
    }
    
    loadCartList();
}

async function loadCartList() {
    const list = document.getElementById('cart-items-list');
    const subtotalText = document.getElementById('cart-subtotal');
    const taxText = document.getElementById('cart-tax');
    const totalText = document.getElementById('cart-total');
    
    if (!list) return;
    
    list.innerHTML = '<p style="color:var(--text-muted);">Loading cart items...</p>';
    
    try {
        const res = await fetch(`${API_BASE}/cart/?customer_name=${encodeURIComponent(currentUser.full_name)}`);
        if (res.ok) {
            const items = await res.json();
            cartItems = items;
            
            if (items.length === 0) {
                list.innerHTML = '<p style="color:var(--text-muted); text-align:center; padding:3rem 0;">Your cart is empty. <a href="products.html" style="color:var(--secondary); font-weight:700;">Shop Now</a></p>';
                if (subtotalText) subtotalText.textContent = '₹0';
                if (taxText) taxText.textContent = '₹0';
                if (totalText) totalText.textContent = '₹0';
                const checkoutBtn = document.getElementById('cart-checkout-btn');
                if (checkoutBtn) checkoutBtn.style.display = 'none';
                return;
            }
            
            list.innerHTML = items.map(item => `
                <div class="glass-container cart-item">
                    <img src="${item.image_url || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=100'}" class="cart-item-img" alt="${item.product_name}">
                    <div class="cart-item-details">
                        <h4>${item.product_name}</h4>
                        <p>Unit Price: ₹${formatCurrency(item.price)}</p>
                    </div>
                    <div class="cart-qty-control">
                        <button class="qty-btn" onclick="updateCartQty(${item.cart_id}, ${item.quantity - 1})">-</button>
                        <span class="qty-value">${item.quantity}</span>
                        <button class="qty-btn" onclick="updateCartQty(${item.cart_id}, ${item.quantity + 1})">+</button>
                    </div>
                    <div class="cart-item-total">${formatCurrency(item.total_price)}</div>
                    <button class="cart-item-remove" onclick="removeCartItem(${item.cart_id})">🗑️</button>
                </div>
            `).join('');
            
            // Calculate totals
            const subtotal = items.reduce((acc, i) => acc + i.total_price, 0);
            const tax = Math.round(subtotal * 0.18); // 18% standard tax
            const grandTotal = subtotal + tax;
            
            if (subtotalText) subtotalText.textContent = '₹' + formatCurrency(subtotal);
            if (taxText) taxText.textContent = '₹' + formatCurrency(tax);
            if (totalText) totalText.textContent = '₹' + formatCurrency(grandTotal);
            
            const checkoutBtn = document.getElementById('cart-checkout-btn');
            if (checkoutBtn) {
                checkoutBtn.style.display = 'block';
                checkoutBtn.onclick = () => window.location.href = 'checkout.html';
            }
        }
    } catch (e) {
        list.innerHTML = '<p style="color:var(--accent);">Error loading cart items.</p>';
    }
}

async function updateCartQty(cartId, newQty) {
    if (newQty <= 0) {
        removeCartItem(cartId);
        return;
    }
    
    try {
        const res = await fetch(`${API_BASE}/cart/update/${cartId}/`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ quantity: newQty })
        });
        
        if (res.ok) {
            loadCartList();
            updateCartBadge();
        }
    } catch (e) {
        console.error(e);
    }
}

async function removeCartItem(cartId) {
    try {
        const res = await fetch(`${API_BASE}/cart/delete/${cartId}/`, {
            method: 'DELETE'
        });
        
        if (res.ok) {
            showNotification("Item removed from cart");
            loadCartList();
            updateCartBadge();
        }
    } catch (e) {
        console.error(e);
    }
}

// =====================================================================
// CHECKOUT PAGE LOGIC
// =====================================================================
async function initCheckoutPage() {
    if (!currentUser) {
        showNotification("Please login to proceed", "error");
        setTimeout(() => window.location.href = 'login.html', 1000);
        return;
    }
    
    // Fill pre-saved address
    const addr = document.getElementById('shipping-address');
    if (addr) addr.value = currentUser.address || '';
    
    // Set up payment method selection click events
    const options = document.querySelectorAll('.payment-radio-label');
    options.forEach(opt => {
        const input = opt.querySelector('input[type="radio"]');
        opt.addEventListener('click', () => {
            options.forEach(o => o.classList.remove('selected'));
            opt.classList.add('selected');
            input.checked = true;
        });
    });
    
    // Load summary list
    loadCheckoutSummary();
    
    const form = document.getElementById('checkout-form');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const address = form.address.value.trim();
        const pMethod = form.payment_method.value;
        
        if (!address) {
            showNotification("Please enter delivery address", "error");
            return;
        }
        
        // Calculate totals from global state cartItems
        const subtotal = cartItems.reduce((acc, i) => acc + i.total_price, 0);
        const tax = Math.round(subtotal * 0.18);
        const totalAmount = subtotal + tax;
        
        // Items payload
        const itemsList = cartItems.map(i => ({
            product_name: i.product_name,
            quantity: i.quantity,
            price: i.price,
            total_price: i.total_price
        }));
        
        try {
            const res = await fetch(`${API_BASE}/orders/add/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    customer_name: currentUser.full_name,
                    total_amount: totalAmount,
                    payment_method: pMethod,
                    payment_status: pMethod === 'Cash on Delivery' ? 'Pending' : 'Paid',
                    delivery_status: 'Processing',
                    shipping_address: address,
                    items: itemsList
                })
            });
            
            if (res.ok) {
                const order = await res.json();
                showNotification("Order placed successfully!");
                // Redirect to orders tracking page after short delay
                setTimeout(() => window.location.href = `orders.html?track=${order.order_id}`, 1500);
            } else {
                const err = await res.json();
                showNotification(err.error || "Order failed", "error");
            }
        } catch (e) {
            showNotification("Error connecting to server", "error");
        }
    });
}

async function loadCheckoutSummary() {
    const list = document.getElementById('checkout-items-summary');
    const totalText = document.getElementById('checkout-grand-total');
    if (!list) return;
    
    try {
        const res = await fetch(`${API_BASE}/cart/?customer_name=${encodeURIComponent(currentUser.full_name)}`);
        if (res.ok) {
            const items = await res.json();
            cartItems = items;
            
            list.innerHTML = items.map(item => `
                <div class="order-item-row" style="margin-bottom:0.8rem; color:var(--text-muted);">
                    <span>${item.product_name} x ${item.quantity}</span>
                    <span>₹${formatCurrency(item.total_price)}</span>
                </div>
            `).join('');
            
            const subtotal = items.reduce((acc, i) => acc + i.total_price, 0);
            const tax = Math.round(subtotal * 0.18);
            const grandTotal = subtotal + tax;
            
            if (totalText) totalText.textContent = '₹' + formatCurrency(grandTotal);
        }
    } catch (e) {
        console.error(e);
    }
}

// =====================================================================
// ORDERS HISTORY & TRACKING TIMELINE
// =====================================================================
async function initOrdersPage() {
    if (!currentUser) {
        showNotification("Please login to see orders", "error");
        setTimeout(() => window.location.href = 'login.html', 1000);
        return;
    }
    
    // Load Orders List
    await loadOrderHistory();
}

async function loadOrderHistory() {
    const list = document.getElementById('orders-list');
    if (!list) return;
    
    list.innerHTML = '<p style="color:var(--text-muted);">Loading orders history...</p>';
    
    try {
        const res = await fetch(`${API_BASE}/orders/?customer_name=${encodeURIComponent(currentUser.full_name)}`);
        if (res.ok) {
            const orders = await res.json();
            
            if (orders.length === 0) {
                list.innerHTML = '<p style="color:var(--text-muted); text-align:center; padding:3rem 0;">No orders found.</p>';
                return;
            }
            
            // Sort by order_id desc
            orders.sort((a,b) => b.order_id - a.order_id);
            
            list.innerHTML = orders.map(ord => `
                <div class="glass-container order-history-card">
                    <div class="order-card-header">
                        <h3>Order #${ord.order_id}</h3>
                        <div style="display:flex; gap: 1rem;">
                            <span class="status-badge paid">${ord.payment_status}</span>
                            <span class="status-badge processing">${ord.delivery_status}</span>
                        </div>
                    </div>
                    
                    <div class="order-meta-info" style="margin-top: 1rem; margin-bottom:1.5rem;">
                        <div class="order-meta-item">Order Date <span>${ord.order_date}</span></div>
                        <div class="order-meta-item">Payment Method <span>${ord.payment_method}</span></div>
                        <div class="order-meta-item">Total Amount <span>₹${formatCurrency(ord.total_amount)}</span></div>
                        <div class="order-meta-item">Shipping Address <span>${ord.shipping_address || 'None'}</span></div>
                    </div>
                    
                    <div class="order-items-preview" style="background:rgba(255,255,255,0.01); padding:1rem; border-radius:8px; border:1px solid var(--border-color)">
                        ${ord.items && ord.items.length > 0 ? ord.items.map(item => `
                            <div class="order-item-row">
                                <span>${item.product_name} x ${item.quantity}</span>
                                <span>₹${formatCurrency(item.total_price)}</span>
                            </div>
                        `).join('') : '<p style="font-size:0.9rem;">Standard Order Pack</p>'}
                    </div>
                    
                    <!-- Tracking Timeline (Bonus Feature 4) -->
                    ${renderOrderTimeline(ord.delivery_status)}
                </div>
            `).join('');
        }
    } catch (e) {
        list.innerHTML = '<p style="color:var(--accent);">Error loading orders list.</p>';
    }
}

function renderOrderTimeline(status) {
    const steps = ["Processing", "Packed", "Shipped", "Out for Delivery", "Delivered"];
    
    if (status === "Cancelled") {
        return `
            <div style="margin-top: 1.5rem; text-align: center; color: var(--accent); font-weight:700;">
                ⚠️ This order was cancelled.
            </div>
        `;
    }
    
    let activeIndex = steps.indexOf(status);
    if (activeIndex === -1) activeIndex = 0; // fallback
    
    // Calculate progress line percentage width
    let progressWidth = (activeIndex / (steps.length - 1)) * 92;
    
    return `
        <div class="timeline-container">
            <div class="timeline-line"></div>
            <div class="timeline-progress" style="width: ${progressWidth}%;"></div>
            <div class="timeline-steps">
                ${steps.map((step, idx) => {
                    let cls = "";
                    if (idx < activeIndex) cls = "completed";
                    else if (idx === activeIndex) cls = "active";
                    
                    let icon = "✓";
                    if (idx === activeIndex) icon = "⌛";
                    if (idx > activeIndex) icon = idx + 1;
                    
                    return `
                        <div class="timeline-step ${cls}">
                            <div class="step-node">${icon}</div>
                            <div class="step-label">${step}</div>
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `;
}

// =====================================================================
// DUAL DASHBOARD VIEW
// =====================================================================
let adminCurrentTab = 'customers'; // customers, categories, products, orders, cart

async function initDashboardPage() {
    if (!currentUser) {
        showNotification("Please login to see your dashboard", "error");
        setTimeout(() => window.location.href = 'login.html', 1000);
        return;
    }
    
    const pageTitle = document.getElementById('dash-welcome');
    if (pageTitle) pageTitle.textContent = `Welcome back, ${currentUser.full_name}!`;
    
    // Toggle displays for customer vs admin
    const customerView = document.getElementById('customer-dashboard-view');
    const adminView = document.getElementById('admin-dashboard-view');
    const tabsMenu = document.getElementById('dash-admin-tabs-nav');
    
    if (currentUser.is_admin) {
        if (adminView) adminView.style.display = 'block';
        if (customerView) customerView.style.display = 'none';
        if (tabsMenu) tabsMenu.style.display = 'flex';
        
        // Setup Tab Toggles
        const btns = document.querySelectorAll('.dash-tab-btn');
        btns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                btns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                adminCurrentTab = btn.dataset.tab;
                loadAdminPanelData();
            });
        });
        
        loadAdminPanelData();
    } else {
        if (adminView) adminView.style.display = 'none';
        if (customerView) customerView.style.display = 'block';
        if (tabsMenu) tabsMenu.style.display = 'none';
        
        loadCustomerDashboardData();
    }
}

// Customer Dashboard Metrics & Wishlist View
async function loadCustomerDashboardData() {
    const totOrdersVal = document.getElementById('cust-stat-total-orders');
    const actOrdersVal = document.getElementById('cust-stat-active-orders');
    const delOrdersVal = document.getElementById('cust-stat-delivered-orders');
    const wishlistGrid = document.getElementById('cust-wishlist-grid');
    
    try {
        // Fetch Orders for statistics
        const orderRes = await fetch(`${API_BASE}/orders/?customer_name=${encodeURIComponent(currentUser.full_name)}`);
        if (orderRes.ok) {
            const orders = await orderRes.json();
            
            const total = orders.length;
            const active = orders.filter(o => o.delivery_status !== 'Delivered' && o.delivery_status !== 'Cancelled').length;
            const delivered = orders.filter(o => o.delivery_status === 'Delivered').length;
            
            if (totOrdersVal) totOrdersVal.textContent = total;
            if (actOrdersVal) actOrdersVal.textContent = active;
            if (delOrdersVal) delOrdersVal.textContent = delivered;
        }
        
        // Fetch Wishlist Items
        if (wishlistGrid) {
            wishlistGrid.innerHTML = '';
            const wishlist = currentUser.wishlist || [];
            
            if (wishlist.length === 0) {
                wishlistGrid.innerHTML = '<p style="color:var(--text-muted); grid-column: span 3; text-align:center;">Your wishlist is empty.</p>';
                return;
            }
            
            // Get all products to resolve wishlisted ones
            const prodRes = await fetch(`${API_BASE}/products/`);
            if (prodRes.ok) {
                const products = await prodRes.json();
                const matched = products.filter(p => wishlist.includes(p.product_id));
                
                wishlistGrid.innerHTML = matched.map(prod => renderProductCard(prod)).join('');
            }
        }
    } catch (e) {
        console.error(e);
    }
}

// Admin Panels Loading
async function loadAdminPanelData() {
    const area = document.getElementById('admin-panels-container');
    if (!area) return;
    
    area.innerHTML = '<p style="color:var(--text-muted);">Loading admin logs...</p>';
    
    try {
        switch (adminCurrentTab) {
            case 'customers':
                await renderAdminCustomers(area);
                break;
            case 'categories':
                await renderAdminCategories(area);
                break;
            case 'products':
                await renderAdminProducts(area);
                break;
            case 'orders':
                await renderAdminOrders(area);
                break;
            case 'cart':
                await renderAdminCarts(area);
                break;
        }
    } catch (e) {
        area.innerHTML = '<p style="color:var(--accent);">Error loading dashboard panel.</p>';
    }
}

// ---------------------- ADMIN PANEL RENDERERS ------------------------

// A. CUSTOMERS PANEL
async function renderAdminCustomers(container) {
    const res = await fetch(`${API_BASE}/customers/`);
    if (!res.ok) return;
    const customers = await res.json();
    
    container.innerHTML = `
        <div class="admin-panel">
            <div class="panel-header">
                <h3>Manage Customers</h3>
                <button class="btn-panel-add" onclick="showAddCustomerModal()">+ Add Customer</button>
            </div>
            <div class="table-wrapper">
                <table class="admin-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Full Name</th>
                            <th>Email</th>
                            <th>Phone</th>
                            <th>Address</th>
                            <th>Role</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${customers.map(c => `
                            <tr>
                                <td>${c.customer_id}</td>
                                <td><strong>${c.full_name}</strong></td>
                                <td>${c.email}</td>
                                <td>${c.phone}</td>
                                <td>${c.address}</td>
                                <td>${c.is_admin ? '<span style="color:var(--secondary); font-weight:700;">Admin</span>' : 'Customer'}</td>
                                <td>
                                    <div class="action-buttons">
                                        <button class="btn-icon edit" onclick="showEditCustomerModal(${c.customer_id})">✏️</button>
                                        <button class="btn-icon delete" onclick="deleteCustomer(${c.customer_id})">🗑️</button>
                                    </div>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

// B. CATEGORIES PANEL
async function renderAdminCategories(container) {
    const res = await fetch(`${API_BASE}/categories/`);
    if (!res.ok) return;
    const categories = await res.json();
    
    container.innerHTML = `
        <div class="admin-panel">
            <div class="panel-header">
                <h3>Manage Categories</h3>
                <button class="btn-panel-add" onclick="showAddCategoryModal()">+ Add Category</button>
            </div>
            <div class="table-wrapper">
                <table class="admin-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Category Name</th>
                            <th>Description</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${categories.map(c => `
                            <tr>
                                <td>${c.category_id}</td>
                                <td><strong>${c.category_name}</strong></td>
                                <td>${c.description || 'N/A'}</td>
                                <td>
                                    <div class="action-buttons">
                                        <button class="btn-icon edit" onclick="showEditCategoryModal(${c.category_id})">✏️</button>
                                        <button class="btn-icon delete" onclick="deleteCategory(${c.category_id})">🗑️</button>
                                    </div>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

// C. PRODUCTS PANEL
async function renderAdminProducts(container) {
    const res = await fetch(`${API_BASE}/products/`);
    if (!res.ok) return;
    const products = await res.json();
    
    container.innerHTML = `
        <div class="admin-panel">
            <div class="panel-header">
                <h3>Manage Products</h3>
                <button class="btn-panel-add" onclick="showAddProductModal()">+ Add Product</button>
            </div>
            <div class="table-wrapper">
                <table class="admin-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Image</th>
                            <th>Product Name</th>
                            <th>Category</th>
                            <th>Brand</th>
                            <th>Price</th>
                            <th>Stock</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${products.map(p => `
                            <tr>
                                <td>${p.product_id}</td>
                                <td><img src="${p.image_url}" style="width:40px; height:40px; border-radius:6px; object-fit:cover;"></td>
                                <td><strong>${p.product_name}</strong></td>
                                <td>${p.category}</td>
                                <td>${p.brand}</td>
                                <td>₹${formatCurrency(p.price)}</td>
                                <td style="color:${p.stock < 10 ? 'var(--accent)' : 'inherit'}; font-weight:${p.stock < 10 ? 'bold' : 'normal'}">${p.stock} units</td>
                                <td>
                                    <div class="action-buttons">
                                        <button class="btn-icon edit" onclick="showEditProductModal(${p.product_id})">✏️</button>
                                        <button class="btn-icon delete" onclick="deleteProduct(${p.product_id})">🗑️</button>
                                    </div>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

// D. ORDERS PANEL
async function renderAdminOrders(container) {
    const res = await fetch(`${API_BASE}/orders/`);
    if (!res.ok) return;
    const orders = await res.json();
    
    // Sort desc
    orders.sort((a,b) => b.order_id - a.order_id);
    
    container.innerHTML = `
        <div class="admin-panel">
            <div class="panel-header">
                <h3>Manage Orders</h3>
            </div>
            <div class="table-wrapper">
                <table class="admin-table">
                    <thead>
                        <tr>
                            <th>Order ID</th>
                            <th>Customer Name</th>
                            <th>Date</th>
                            <th>Total Amount</th>
                            <th>Payment Status</th>
                            <th>Delivery Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${orders.map(o => `
                            <tr>
                                <td>#${o.order_id}</td>
                                <td><strong>${o.customer_name}</strong></td>
                                <td>${o.order_date}</td>
                                <td>₹${formatCurrency(o.total_amount)}</td>
                                <td>
                                    <select class="form-control" onchange="updateAdminOrderStatus(${o.order_id}, 'payment_status', this.value)" style="padding:0.4rem; font-size:0.8rem; width:120px;">
                                        <option value="Pending" ${o.payment_status === 'Pending' ? 'selected' : ''}>Pending</option>
                                        <option value="Paid" ${o.payment_status === 'Paid' ? 'selected' : ''}>Paid</option>
                                        <option value="Failed" ${o.payment_status === 'Failed' ? 'selected' : ''}>Failed</option>
                                    </select>
                                </td>
                                <td>
                                    <select class="form-control" onchange="updateAdminOrderStatus(${o.order_id}, 'delivery_status', this.value)" style="padding:0.4rem; font-size:0.8rem; width:140px;">
                                        <option value="Processing" ${o.delivery_status === 'Processing' ? 'selected' : ''}>Processing</option>
                                        <option value="Packed" ${o.delivery_status === 'Packed' ? 'selected' : ''}>Packed</option>
                                        <option value="Shipped" ${o.delivery_status === 'Shipped' ? 'selected' : ''}>Shipped</option>
                                        <option value="Out for Delivery" ${o.delivery_status === 'Out for Delivery' ? 'selected' : ''}>Out for Delivery</option>
                                        <option value="Delivered" ${o.delivery_status === 'Delivered' ? 'selected' : ''}>Delivered</option>
                                        <option value="Cancelled" ${o.delivery_status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
                                    </select>
                                </td>
                                <td>
                                    <div class="action-buttons">
                                        <button class="btn-icon delete" onclick="deleteOrder(${o.order_id})">🗑️</button>
                                    </div>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

// E. CART ITEMS PANEL
async function renderAdminCarts(container) {
    const res = await fetch(`${API_BASE}/cart/`);
    if (!res.ok) return;
    const carts = await res.json();
    
    container.innerHTML = `
        <div class="admin-panel">
            <div class="panel-header">
                <h3>View Active Shopping Carts</h3>
            </div>
            <div class="table-wrapper">
                <table class="admin-table">
                    <thead>
                        <tr>
                            <th>Cart ID</th>
                            <th>Customer Name</th>
                            <th>Product Name</th>
                            <th>Quantity</th>
                            <th>Price</th>
                            <th>Total Price</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${carts.map(c => `
                            <tr>
                                <td>${c.cart_id}</td>
                                <td><strong>${c.customer_name}</strong></td>
                                <td>${c.product_name}</td>
                                <td>${c.quantity}</td>
                                <td>₹${formatCurrency(c.price)}</td>
                                <td>₹${formatCurrency(c.total_price)}</td>
                                <td>
                                    <button class="btn-icon delete" onclick="deleteCartItemAdmin(${c.cart_id})">🗑️</button>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}


// ----------------------- CRUD ACTIONS AND MODALS ---------------------

// Helper: Open Modal overlay
function openModal(title, formHtml) {
    // Remove existing if any
    const existing = document.querySelector('.modal-overlay');
    if (existing) existing.remove();
    
    const modal = document.createElement('div');
    modal.className = 'modal-overlay open';
    modal.innerHTML = `
        <div class="glass-container modal-card">
            <div class="modal-header">
                <h3>${title}</h3>
                <button class="btn-close-modal" onclick="this.closest('.modal-overlay').remove()">×</button>
            </div>
            ${formHtml}
        </div>
    `;
    document.body.appendChild(modal);
}

// CUSTOMERS CRUD
function showAddCustomerModal() {
    const html = `
        <form id="admin-add-cust-form">
            <div class="form-group">
                <label>Full Name</label>
                <input type="text" class="form-control" name="full_name" required>
            </div>
            <div class="form-group">
                <label>Email</label>
                <input type="email" class="form-control" name="email" required>
            </div>
            <div class="form-group">
                <label>Phone</label>
                <input type="text" class="form-control" name="phone" required>
            </div>
            <div class="form-group">
                <label>Address</label>
                <input type="text" class="form-control" name="address" required>
            </div>
            <div class="form-group">
                <label>Password</label>
                <input type="password" class="form-control" name="password" required>
            </div>
            <div class="form-group" style="display:flex; align-items:center; gap:0.5rem;">
                <input type="checkbox" name="is_admin" value="true">
                <label style="margin-bottom:0;">Register as Administrator</label>
            </div>
            <button type="submit" class="btn-submit">Add Customer</button>
        </form>
    `;
    openModal("Add New Customer", html);
    
    document.getElementById('admin-add-cust-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const f = e.target;
        
        try {
            const res = await fetch(`${API_BASE}/customers/add/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    full_name: f.full_name.value,
                    email: f.email.value,
                    phone: f.phone.value,
                    address: f.address.value,
                    password: f.password.value,
                    is_admin: f.is_admin.checked
                })
            });
            if (res.ok) {
                showNotification("Customer added successfully");
                document.querySelector('.modal-overlay').remove();
                loadAdminPanelData();
            } else {
                const err = await res.json();
                showNotification(err.error || "Failed to add", "error");
            }
        } catch (e) {
            console.error(e);
        }
    });
}

async function showEditCustomerModal(id) {
    const custRes = await fetch(`${API_BASE}/customers/`);
    if (!custRes.ok) return;
    const list = await custRes.json();
    const cust = list.find(c => c.customer_id === id);
    if (!cust) return;
    
    const html = `
        <form id="admin-edit-cust-form">
            <div class="form-group">
                <label>Full Name</label>
                <input type="text" class="form-control" name="full_name" value="${cust.full_name}" required>
            </div>
            <div class="form-group">
                <label>Email</label>
                <input type="email" class="form-control" name="email" value="${cust.email}" required>
            </div>
            <div class="form-group">
                <label>Phone</label>
                <input type="text" class="form-control" name="phone" value="${cust.phone}" required>
            </div>
            <div class="form-group">
                <label>Address</label>
                <input type="text" class="form-control" name="address" value="${cust.address}" required>
            </div>
            <div class="form-group">
                <label>Password</label>
                <input type="password" class="form-control" name="password" value="${cust.password}" required>
            </div>
            <div class="form-group" style="display:flex; align-items:center; gap:0.5rem;">
                <input type="checkbox" name="is_admin" value="true" ${cust.is_admin ? 'checked' : ''}>
                <label style="margin-bottom:0;">Administrator Role</label>
            </div>
            <button type="submit" class="btn-submit">Save Changes</button>
        </form>
    `;
    openModal("Edit Customer details", html);
    
    document.getElementById('admin-edit-cust-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const f = e.target;
        
        try {
            const res = await fetch(`${API_BASE}/customers/update/${id}/`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    full_name: f.full_name.value,
                    email: f.email.value,
                    phone: f.phone.value,
                    address: f.address.value,
                    password: f.password.value,
                    is_admin: f.is_admin.checked
                })
            });
            if (res.ok) {
                showNotification("Customer updated successfully");
                document.querySelector('.modal-overlay').remove();
                
                // If currently logged-in admin updated themselves, sync state
                if (currentUser.customer_id === id) {
                    currentUser = await res.json();
                    localStorage.setItem('ecommerce_user', JSON.stringify(currentUser));
                    initNavbar();
                }
                
                loadAdminPanelData();
            } else {
                const err = await res.json();
                showNotification(err.error || "Failed to update", "error");
            }
        } catch (e) {
            console.error(e);
        }
    });
}

async function deleteCustomer(id) {
    if (confirm("Are you sure you want to delete this customer?")) {
        try {
            const res = await fetch(`${API_BASE}/customers/delete/${id}/`, { method: 'DELETE' });
            if (res.ok) {
                showNotification("Customer deleted successfully");
                loadAdminPanelData();
            }
        } catch (e) {
            console.error(e);
        }
    }
}

// CATEGORIES CRUD
function showAddCategoryModal() {
    const html = `
        <form id="admin-add-cat-form">
            <div class="form-group">
                <label>Category Name</label>
                <input type="text" class="form-control" name="category_name" required>
            </div>
            <div class="form-group">
                <label>Description</label>
                <textarea class="form-control" name="description" rows="3" required></textarea>
            </div>
            <button type="submit" class="btn-submit">Add Category</button>
        </form>
    `;
    openModal("Add New Category", html);
    
    document.getElementById('admin-add-cat-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const f = e.target;
        
        try {
            const res = await fetch(`${API_BASE}/categories/add/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    category_name: f.category_name.value,
                    description: f.description.value
                })
            });
            if (res.ok) {
                showNotification("Category added successfully");
                document.querySelector('.modal-overlay').remove();
                loadAdminPanelData();
            } else {
                const err = await res.json();
                showNotification(err.error || "Failed to add", "error");
            }
        } catch (e) {
            console.error(e);
        }
    });
}

async function showEditCategoryModal(id) {
    const catRes = await fetch(`${API_BASE}/categories/`);
    if (!catRes.ok) return;
    const list = await catRes.json();
    const cat = list.find(c => c.category_id === id);
    if (!cat) return;
    
    const html = `
        <form id="admin-edit-cat-form">
            <div class="form-group">
                <label>Category Name</label>
                <input type="text" class="form-control" name="category_name" value="${cat.category_name}" required>
            </div>
            <div class="form-group">
                <label>Description</label>
                <textarea class="form-control" name="description" rows="3" required>${cat.description || ''}</textarea>
            </div>
            <button type="submit" class="btn-submit">Save Changes</button>
        </form>
    `;
    openModal("Edit Category details", html);
    
    document.getElementById('admin-edit-cat-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const f = e.target;
        
        try {
            const res = await fetch(`${API_BASE}/categories/update/${id}/`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    category_name: f.category_name.value,
                    description: f.description.value
                })
            });
            if (res.ok) {
                showNotification("Category updated successfully");
                document.querySelector('.modal-overlay').remove();
                loadAdminPanelData();
            } else {
                const err = await res.json();
                showNotification(err.error || "Failed to update", "error");
            }
        } catch (e) {
            console.error(e);
        }
    });
}

async function deleteCategory(id) {
    if (confirm("Are you sure you want to delete this category?")) {
        try {
            const res = await fetch(`${API_BASE}/categories/delete/${id}/`, { method: 'DELETE' });
            if (res.ok) {
                showNotification("Category deleted successfully");
                loadAdminPanelData();
            }
        } catch (e) {
            console.error(e);
        }
    }
}

// PRODUCTS CRUD
async function showAddProductModal() {
    // Need categories list
    const catRes = await fetch(`${API_BASE}/categories/`);
    if (!catRes.ok) return;
    const categories = await catRes.json();
    
    const html = `
        <form id="admin-add-prod-form">
            <div class="form-group">
                <label>Product Name</label>
                <input type="text" class="form-control" name="product_name" required>
            </div>
            <div class="form-group">
                <label>Category</label>
                <select class="form-control" name="category" required>
                    ${categories.map(c => `<option value="${c.category_name}">${c.category_name}</option>`).join('')}
                </select>
            </div>
            <div class="form-group">
                <label>Brand</label>
                <input type="text" class="form-control" name="brand" required>
            </div>
            <div class="form-group">
                <label>Price (₹)</label>
                <input type="number" class="form-control" name="price" required>
            </div>
            <div class="form-group">
                <label>Stock Quantity</label>
                <input type="number" class="form-control" name="stock" required>
            </div>
            <div class="form-group">
                <label>Image URL</label>
                <input type="text" class="form-control" name="image_url" placeholder="https://images.unsplash.com/...">
            </div>
            <div class="form-group">
                <label>Description</label>
                <textarea class="form-control" name="description" rows="3"></textarea>
            </div>
            <button type="submit" class="btn-submit">Add Product</button>
        </form>
    `;
    openModal("Add New Product", html);
    
    document.getElementById('admin-add-prod-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const f = e.target;
        
        try {
            const res = await fetch(`${API_BASE}/products/add/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    product_name: f.product_name.value,
                    category: f.category.value,
                    brand: f.brand.value,
                    price: f.price.value,
                    stock: f.stock.value,
                    image_url: f.image_url.value,
                    description: f.description.value
                })
            });
            if (res.ok) {
                showNotification("Product added successfully");
                document.querySelector('.modal-overlay').remove();
                loadAdminPanelData();
            } else {
                const err = await res.json();
                showNotification(err.error || "Failed to add", "error");
            }
        } catch (e) {
            console.error(e);
        }
    });
}

async function showEditProductModal(id) {
    const [catRes, prodRes] = await Promise.all([
        fetch(`${API_BASE}/categories/`),
        fetch(`${API_BASE}/products/`)
    ]);
    if (!catRes.ok || !prodRes.ok) return;
    const categories = await catRes.json();
    const products = await prodRes.json();
    const prod = products.find(p => p.product_id === id);
    if (!prod) return;
    
    const html = `
        <form id="admin-edit-prod-form">
            <div class="form-group">
                <label>Product Name</label>
                <input type="text" class="form-control" name="product_name" value="${prod.product_name}" required>
            </div>
            <div class="form-group">
                <label>Category</label>
                <select class="form-control" name="category" required>
                    ${categories.map(c => `<option value="${c.category_name}" ${c.category_name === prod.category ? 'selected' : ''}>${c.category_name}</option>`).join('')}
                </select>
            </div>
            <div class="form-group">
                <label>Brand</label>
                <input type="text" class="form-control" name="brand" value="${prod.brand}" required>
            </div>
            <div class="form-group">
                <label>Price (₹)</label>
                <input type="number" class="form-control" name="price" value="${prod.price}" required>
            </div>
            <div class="form-group">
                <label>Stock Quantity</label>
                <input type="number" class="form-control" name="stock" value="${prod.stock}" required>
            </div>
            <div class="form-group">
                <label>Image URL</label>
                <input type="text" class="form-control" name="image_url" value="${prod.image_url}">
            </div>
            <div class="form-group">
                <label>Description</label>
                <textarea class="form-control" name="description" rows="3">${prod.description || ''}</textarea>
            </div>
            <button type="submit" class="btn-submit">Save Changes</button>
        </form>
    `;
    openModal("Edit Product details", html);
    
    document.getElementById('admin-edit-prod-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const f = e.target;
        
        try {
            const res = await fetch(`${API_BASE}/products/update/${id}/`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    product_name: f.product_name.value,
                    category: f.category.value,
                    brand: f.brand.value,
                    price: f.price.value,
                    stock: f.stock.value,
                    image_url: f.image_url.value,
                    description: f.description.value
                })
            });
            if (res.ok) {
                showNotification("Product updated successfully");
                document.querySelector('.modal-overlay').remove();
                loadAdminPanelData();
            } else {
                const err = await res.json();
                showNotification(err.error || "Failed to update", "error");
            }
        } catch (e) {
            console.error(e);
        }
    });
}

async function deleteProduct(id) {
    if (confirm("Are you sure you want to delete this product?")) {
        try {
            const res = await fetch(`${API_BASE}/products/delete/${id}/`, { method: 'DELETE' });
            if (res.ok) {
                showNotification("Product deleted successfully");
                loadAdminPanelData();
            }
        } catch (e) {
            console.error(e);
        }
    }
}

// ORDERS CRUD
async function updateAdminOrderStatus(orderId, field, value) {
    try {
        const payload = {};
        payload[field] = value;
        
        const res = await fetch(`${API_BASE}/orders/update/${orderId}/`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        
        if (res.ok) {
            showNotification(`Order status updated successfully`);
            loadAdminPanelData();
        }
    } catch (e) {
        console.error(e);
    }
}

async function deleteOrder(id) {
    if (confirm("Are you sure you want to delete this order record?")) {
        try {
            const res = await fetch(`${API_BASE}/orders/delete/${id}/`, { method: 'DELETE' });
            if (res.ok) {
                showNotification("Order deleted successfully");
                loadAdminPanelData();
            }
        } catch (e) {
            console.error(e);
        }
    }
}

// CARTS CRUD (Admin)
async function deleteCartItemAdmin(id) {
    if (confirm("Are you sure you want to remove this active cart item?")) {
        try {
            const res = await fetch(`${API_BASE}/cart/delete/${id}/`, { method: 'DELETE' });
            if (res.ok) {
                showNotification("Active cart item deleted");
                loadAdminPanelData();
            }
        } catch (e) {
            console.error(e);
        }
    }
}
