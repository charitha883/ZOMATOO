
// ===== NovaForge Preview Guard =====
const IS_PREVIEW = window.location.protocol === "about:";
if (IS_PREVIEW) {
  console.warn("Preview mode active: backend calls disabled");
}

const restaurants = [
      { id:'r1', name:'Grand Indian', cuisine:'Indian', img:'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1200&q=80', menu:[['Paneer Tikka',8.5],['Butter Chicken',11.2],['Naan Basket',4.0]] },
      { id:'r2', name:'Pizza Avenue', cuisine:'Italian', img:'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=1200&q=80', menu:[['Margherita',9.1],['Farmhouse',10.4],['Garlic Bread',3.8]] },
      { id:'r3', name:'Sushi Spot', cuisine:'Japanese', img:'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1200&q=80', menu:[['California Roll',10.8],['Miso Soup',3.1],['Salmon Nigiri',12.2]] },
      { id:'r4', name:'Burger Foundry', cuisine:'American', img:'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1200&q=80', menu:[['Classic Burger',8.9],['Fries',2.9],['Cola',1.8]] }
    ];

    let selectedRestaurant = null;
    let cart = [];
    let orders = [];
    let currentUser = null;
    const views = Array.from(document.querySelectorAll('.view'));

    function setView(id) {
      views.forEach(v => v.classList.toggle('hidden', v.id !== id));
      if (id === 'home') renderRestaurants();
      if (id === 'menu') renderMenu();
      if (id === 'cart') renderCart();
      if (id === 'orders') renderOrders();
    }

    function escapeHtml(value) {
      return String(value).replace(/[&<>"']/g, (ch) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
    }

    function renderRestaurants() {
      const host = document.getElementById('restaurantGrid');
      host.innerHTML = restaurants.map(r => '<article class="item"><img src="' + r.img + '" alt="' + escapeHtml(r.name) + '"/><div class="meta"><h3>' + escapeHtml(r.name) + '</h3><p class="hint">' + escapeHtml(r.cuisine) + '</p><div class="row"><small>Open now</small><button data-open="' + r.id + '">View Menu</button></div></div></article>').join('');
      host.querySelectorAll('button[data-open]').forEach(btn => {
        btn.addEventListener('click', () => {
          selectedRestaurant = restaurants.find(r => r.id === btn.getAttribute('data-open'));
          setView('menu');
        });
      });
    }

    function renderMenu() {
      const host = document.getElementById('menuGrid');
      if (!selectedRestaurant) {
        host.innerHTML = '<p class="hint">Select a restaurant from Home first.</p>';
        return;
      }
      host.innerHTML = selectedRestaurant.menu.map(([name, price], idx) => '<article class="item"><div class="meta"><h3>' + escapeHtml(name) + '</h3><p class="hint">$' + price.toFixed(2) + '</p><div class="row"><small>Ready in 20 mins</small><button data-add="' + idx + '">Add</button></div></div></article>').join('');
      host.querySelectorAll('button[data-add]').forEach(btn => {
        btn.addEventListener('click', () => {
          const row = selectedRestaurant.menu[Number(btn.getAttribute('data-add'))];
          const id = selectedRestaurant.id + ':' + row[0];
          const hit = cart.find(i => i.id === id);
          if (hit) hit.qty += 1;
          else cart.push({ id, name: row[0], price: row[1], qty: 1 });
          updateCartCount();
        });
      });
    }

    function updateCartCount() {
      const count = cart.reduce((a, b) => a + b.qty, 0);
      document.getElementById('cartCount').textContent = String(count);
    }

    function renderCart() {
      const host = document.getElementById('cartItems');
      if (!cart.length) {
        host.textContent = 'No items yet.';
        document.getElementById('cartTotal').textContent = '0.00';
        return;
      }
      host.innerHTML = cart.map(item => '<div class="row"><span>' + escapeHtml(item.name) + ' x ' + item.qty + '</span><strong>$' + (item.qty * item.price).toFixed(2) + '</strong></div>').join('');
      const total = cart.reduce((a, b) => a + b.qty * b.price, 0);
      document.getElementById('cartTotal').textContent = total.toFixed(2);
    }

    function renderOrders() {
      const host = document.getElementById('orderHistory');
      if (!orders.length) {
        host.textContent = 'No orders yet.';
        return;
      }
      host.innerHTML = orders.map(o => '<div class="card"><strong>' + o.id + '</strong><p class="hint">' + o.date + ' | $' + o.total.toFixed(2) + '</p></div>').join('');
    }

    async function submitAuth(form, endpoint, msgId) {
      const email = form.querySelector('input[name="email"]').value.trim();
      const password = form.querySelector('input[name="password"]').value.trim();
      const msg = document.getElementById(msgId);
      msg.textContent = '';
      if (!email || !password) {
        msg.textContent = 'Email and password are required.';
        return;
      }
      try {
        const res = await fetch('http://localhost:5001' + endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.success) {
          msg.textContent = data.error || 'Authentication failed.';
          return;
        }
        currentUser = { email };
        msg.textContent = endpoint.includes('signup') ? 'Signup successful.' : 'Login successful.';
        syncAuthUI();
        setView('home');
      } catch (err) {
        msg.textContent = 'Backend not reachable. Start backend on port 5001 and try again.';
      }
    }

    function syncAuthUI() {
      const logout = document.getElementById('logoutBtn');
      if (!logout) return;
      const loginBtn = document.querySelector('[data-view="login"]');
      const signupBtn = document.querySelector('[data-view="signup"]');
      const loggedIn = !!currentUser;
      if (loginBtn) loginBtn.classList.toggle('hidden', loggedIn);
      if (signupBtn) signupBtn.classList.toggle('hidden', loggedIn);
      logout.classList.toggle('hidden', !loggedIn);
    }

    document.querySelectorAll('nav button[data-view]').forEach(btn => {
      btn.addEventListener('click', () => setView(btn.getAttribute('data-view')));
    });

    const checkoutBtn = document.getElementById('checkoutBtn');
    if (checkoutBtn) {
      checkoutBtn.addEventListener('click', () => {
        if (!cart.length) return;
        if (!currentUser) {
          alert('Please login first.');
          setView('login');
          return;
        }
        const total = cart.reduce((a, b) => a + b.qty * b.price, 0);
        orders.unshift({ id: 'ORD-' + Date.now(), date: new Date().toLocaleString(), total });
        cart = [];
        updateCartCount();
        setView('orders');
      });
    }

    const signupForm = document.getElementById('signup-form');
    if (signupForm) {
      signupForm.addEventListener('submit', (e) => {
        e.preventDefault();
        submitAuth(signupForm, '/api/auth/signup', 'signup-message');
      });
    }

    const loginForm = document.getElementById('login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        submitAuth(loginForm, '/api/auth/login', 'login-message');
      });
    }

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        currentUser = null;
        syncAuthUI();
        setView('home');
      });
    }

    renderRestaurants();
    updateCartCount();
    syncAuthUI();