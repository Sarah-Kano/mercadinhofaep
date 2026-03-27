// ============================================
// CART SYSTEM - localStorage based
// ============================================

const Cart = {
  KEY: 'mercadinho_cart',

  getItems() {
    try {
      return JSON.parse(localStorage.getItem(this.KEY)) || [];
    } catch { return []; }
  },

  saveItems(items) {
    localStorage.setItem(this.KEY, JSON.stringify(items));
    this.updateBadge();
  },

  addItem(id, nome, preco, imagem, unidade, qty = 1) {
    const items = this.getItems();
    const existing = items.find(i => i.id === id);
    if (existing) {
      existing.qty += qty;
    } else {
      items.push({ id, nome, preco, imagem, unidade, qty });
    }
    this.saveItems(items);
    showToast(`${nome} adicionado ao carrinho!`);
  },

  removeItem(id) {
    const items = this.getItems().filter(i => i.id !== id);
    this.saveItems(items);
  },

  updateQty(id, qty) {
    const items = this.getItems();
    const item = items.find(i => i.id === id);
    if (item) {
      item.qty = Math.max(1, qty);
      this.saveItems(items);
    }
  },

  clear() {
    localStorage.removeItem(this.KEY);
    this.updateBadge();
  },

  getTotal() {
    return this.getItems().reduce((sum, i) => sum + i.preco * i.qty, 0);
  },

  getCount() {
    return this.getItems().reduce((sum, i) => sum + i.qty, 0);
  },

  updateBadge() {
    const badge = document.getElementById('cartBadge');
    if (badge) {
      const count = this.getCount();
      badge.textContent = count;
      badge.style.display = count > 0 ? 'flex' : 'none';
    }
  }
};

// Global add to cart function
function addToCart(id, nome, preco, imagem, unidade, qty = 1) {
  Cart.addItem(id, nome, preco, imagem, unidade, qty);
}

// Toast notification
function showToast(message, type = 'success') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span>${type === 'success' ? '✅' : '❌'}</span> ${message}`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

// Format price helper
function fmtPrice(v) {
  return parseFloat(v).toFixed(2).replace('.', ',');
}

// Render cart page
function renderCartPage() {
  const items = Cart.getItems();
  const cartEmpty = document.getElementById('cartEmpty');
  const cartContent = document.getElementById('cartContent');
  const cartItems = document.getElementById('cartItems');

  if (!cartEmpty) return;

  if (items.length === 0) {
    cartEmpty.style.display = 'block';
    cartContent.style.display = 'none';
    return;
  }

  cartEmpty.style.display = 'none';
  cartContent.style.display = 'block';

  cartItems.innerHTML = items.map(item => `
    <div class="cart-item">
      <div class="cart-item-img">
        ${item.imagem ? `<img src="${item.imagem}" alt="${item.nome}">` : '<div style="display:flex;align-items:center;justify-content:center;height:100%;font-size:1.5rem;">📷</div>'}
      </div>
      <div class="cart-item-info">
        <div class="cart-item-name">${item.nome}</div>
        <div class="cart-item-price">R$ ${fmtPrice(item.preco)} /${item.unidade}</div>
      </div>
      <div class="cart-item-actions">
        <div class="qty-selector">
          <button class="qty-btn" onclick="updateCartItem(${item.id}, ${item.qty - 1})">−</button>
          <input type="number" value="${item.qty}" min="1" onchange="updateCartItem(${item.id}, parseInt(this.value))" style="width:40px;">
          <button class="qty-btn" onclick="updateCartItem(${item.id}, ${item.qty + 1})">+</button>
        </div>
        <span style="font-weight:700;min-width:80px;text-align:right;">R$ ${fmtPrice(item.preco * item.qty)}</span>
        <button class="cart-item-remove" onclick="removeCartItem(${item.id})" title="Remover">🗑️</button>
      </div>
    </div>
  `).join('');

  const subtotal = Cart.getTotal();
  const delivery = typeof DELIVERY_FEE !== 'undefined' ? DELIVERY_FEE : 5.99;
  const total = subtotal + delivery;

  document.getElementById('cartSubtotal').textContent = `R$ ${fmtPrice(subtotal)}`;
  document.getElementById('cartTotal').textContent = `R$ ${fmtPrice(total)}`;

  const btnCheckout = document.getElementById('btnCheckout');
  const minOrder = typeof MIN_ORDER !== 'undefined' ? MIN_ORDER : 15;
  if (subtotal < minOrder) {
    btnCheckout.disabled = true;
    btnCheckout.textContent = `Pedido mínimo: R$ ${fmtPrice(minOrder)}`;
  } else {
    btnCheckout.disabled = false;
    btnCheckout.textContent = 'Finalizar Pedido';
  }
}

function updateCartItem(id, qty) {
  if (qty < 1) {
    removeCartItem(id);
    return;
  }
  Cart.updateQty(id, qty);
  renderCartPage();
}

function removeCartItem(id) {
  Cart.removeItem(id);
  renderCartPage();
}

function goToCheckout() {
  window.location.href = '/checkout';
}

// Init
document.addEventListener('DOMContentLoaded', () => {
  Cart.updateBadge();
  renderCartPage();
});
