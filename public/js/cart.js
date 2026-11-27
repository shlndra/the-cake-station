/**
 * cart.js — Session-based Shopping Cart & Cart Page interactions
 * APIs:
 *  - GET    /api/cart
 *  - POST   /api/cart/add
 *  - PUT    /api/cart/update
 *  - DELETE /api/cart/remove/:productId?flavour=...&weight=...
 */
(function () {
  'use strict';

  function updateCartBadge(count) {
    const safeCount = Number.isFinite(Number(count)) ? Number(count) : 0;
    const selectors = ['#cart-badge', '.cart-badge', '.cart-count', '#cart-count', '[data-cart-count]'];
    document.querySelectorAll(selectors.join(', ')).forEach((el) => {
      el.textContent = String(safeCount);
    });
  }

  function formatINR(amount) {
    return '₹' + Number(amount || 0).toLocaleString('en-IN');
  }

  function calculateTotals(subtotal) {
    const sub = Number(subtotal) || 0;
    const delivery = sub === 0 ? 0 : sub >= 500 ? 0 : 50;
    const total = sub + delivery;
    return { subtotal: sub, delivery, total };
  }

  function notify(message, type = 'success') {
    if (typeof window.showToast === 'function') {
      window.showToast(message, type);
    }
  }

  // Expose helper for product.js / other scripts
  window.updateCartBadge = updateCartBadge;

  // ─── 1. Global ".add-to-cart-btn" Handler (Homepage / Cakes / Category) ───
  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('.add-to-cart-btn');
    if (!btn) return;

    e.preventDefault();

    const productId = parseInt(btn.dataset.id || btn.dataset.productId, 10) || btn.dataset.id;
    const name = btn.dataset.name || 'Cake';
    const price = parseFloat(btn.dataset.price || 0);
    const quantity = parseInt(btn.dataset.quantity || '1', 10) || 1;
    const flavour = btn.dataset.flavour || '';
    const weight = btn.dataset.weight || '';
    const image = btn.dataset.image || '';

    if (!productId || !price) {
      notify('Unable to add item to cart.', 'error');
      return;
    }

    const originalHtml = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Adding...';

    try {
      const res = await fetch('/api/cart/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, name, price, quantity, flavour, weight, image }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to add item to cart.');
      }

      updateCartBadge(data.cartCount);
      notify(`${name} added to cart!`, 'success');
    } catch (err) {
      console.error('Add to cart error:', err);
      notify(err.message || 'Could not add item to cart.', 'error');
    } finally {
      btn.disabled = false;
      btn.innerHTML = originalHtml;
    }
  });

  // ─── 2. Cart Page Interactions & Initial Badge Sync ────────────────────────
  document.addEventListener('DOMContentLoaded', async () => {
    // Sync badge with session cart on load
    try {
      const res = await fetch('/api/cart');
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data && typeof json.data.itemCount === 'number') {
          updateCartBadge(json.data.itemCount);
        }
      }
    } catch (_) {
      // Ignore silent background sync error
    }

    const container = document.getElementById('cart-items-container');
    if (!container || container.dataset.cartBound === 'true') return;
    container.dataset.cartBound = 'true';

    const emptyState = document.getElementById('cart-empty-state');
    const contentLayout = document.getElementById('cart-content-layout');
    const subtotalEl = document.getElementById('cart-subtotal');
    const deliveryEl = document.getElementById('cart-delivery');
    const totalEl = document.getElementById('cart-total');
    const hintEl = document.getElementById('cart-delivery-hint');

    function updateSummaryDOM(subtotal) {
      const { delivery, total } = calculateTotals(subtotal);
      if (subtotalEl) subtotalEl.textContent = formatINR(subtotal);
      if (deliveryEl) deliveryEl.textContent = delivery === 0 ? 'Free' : formatINR(delivery);
      if (totalEl) totalEl.textContent = formatINR(total);
      if (hintEl) {
        hintEl.textContent =
          subtotal >= 500
            ? 'Yay! You unlocked free delivery.'
            : `Add ${formatINR(500 - subtotal)} more for free delivery (free above ₹500).`;
      }
    }

    function escapeHtml(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function renderCartItems(cart, subtotal, cartCount) {
      if (typeof cartCount === 'number') {
        updateCartBadge(cartCount);
      }

      if (!Array.isArray(cart) || cart.length === 0) {
        container.innerHTML = '';
        if (contentLayout) contentLayout.style.display = 'none';
        if (emptyState) emptyState.style.display = '';
        updateSummaryDOM(0);
        return;
      }

      if (emptyState) emptyState.style.display = 'none';
      if (contentLayout) contentLayout.style.display = '';

      container.innerHTML = cart
        .map((item) => {
          const itemSub = Number(item.price) * Number(item.quantity);
          return `
            <article
              class="cart-item-card"
              data-product-id="${escapeHtml(item.productId)}"
              data-flavour="${escapeHtml(item.flavour || '')}"
              data-weight="${escapeHtml(item.weight || '')}"
            >
              <img
                src="${escapeHtml(item.image || '')}"
                alt="${escapeHtml(item.name)}"
                class="cart-item-img"
              >
              <div class="cart-item-info">
                <h3>${escapeHtml(item.name)}</h3>
                <div class="cart-item-meta">
                  ${item.flavour ? `<span class="cart-meta-pill">Flavour: ${escapeHtml(item.flavour)}</span>` : ''}
                  ${item.weight ? `<span class="cart-meta-pill">Weight: ${escapeHtml(item.weight)}</span>` : ''}
                </div>
                <div class="cart-item-unit-price">Unit Price: ${formatINR(item.price)}</div>
              </div>
              <div class="cart-item-actions">
                <div class="qty-controls">
                  <button
                    type="button"
                    class="qty-btn qty-decrease"
                    aria-label="Decrease quantity"
                    data-product-id="${escapeHtml(item.productId)}"
                    data-flavour="${escapeHtml(item.flavour || '')}"
                    data-weight="${escapeHtml(item.weight || '')}"
                    data-delta="-1"
                  >-</button>
                  <span class="qty-value">${item.quantity}</span>
                  <button
                    type="button"
                    class="qty-btn qty-increase"
                    aria-label="Increase quantity"
                    data-product-id="${escapeHtml(item.productId)}"
                    data-flavour="${escapeHtml(item.flavour || '')}"
                    data-weight="${escapeHtml(item.weight || '')}"
                    data-delta="1"
                  >+</button>
                </div>
                <div class="cart-item-subtotal">${formatINR(itemSub)}</div>
                <button
                  type="button"
                  class="remove-item-btn"
                  data-product-id="${escapeHtml(item.productId)}"
                  data-flavour="${escapeHtml(item.flavour || '')}"
                  data-weight="${escapeHtml(item.weight || '')}"
                >Remove</button>
              </div>
            </article>
          `;
        })
        .join('');

      updateSummaryDOM(subtotal);
    }

    container.addEventListener('click', async (e) => {
      const qtyBtn = e.target.closest('.qty-btn');
      const removeBtn = e.target.closest('.remove-item-btn');

      if (qtyBtn) {
        const card = qtyBtn.closest('.cart-item-card');
        if (!card) return;

        const productId = parseInt(qtyBtn.dataset.productId, 10) || qtyBtn.dataset.productId;
        const flavour = qtyBtn.dataset.flavour || '';
        const weight = qtyBtn.dataset.weight || '';
        const delta = parseInt(qtyBtn.dataset.delta || '0', 10);
        const qtyEl = card.querySelector('.qty-value');
        const currentQty = parseInt(qtyEl ? qtyEl.textContent : '1', 10) || 1;
        const nextQty = currentQty + delta;

        qtyBtn.disabled = true;
        try {
          if (nextQty <= 0) {
            const params = new URLSearchParams({ flavour, weight });
            const res = await fetch(`/api/cart/remove/${encodeURIComponent(productId)}?${params.toString()}`, {
              method: 'DELETE',
            });
            const data = await res.json();
            if (!res.ok || !data.success) throw new Error(data.message || 'Failed to remove item.');
            renderCartItems(data.cart, data.subtotal, data.cartCount);
            notify('Item removed from cart.', 'info');
          } else {
            const res = await fetch('/api/cart/update', {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ productId, quantity: nextQty, flavour, weight }),
            });
            const data = await res.json();
            if (!res.ok || !data.success) throw new Error(data.message || 'Failed to update cart.');
            renderCartItems(data.cart, data.subtotal, data.cartCount);
          }
        } catch (err) {
          console.error('Cart quantity update error:', err);
          notify(err.message || 'Could not update cart.', 'error');
        } finally {
          qtyBtn.disabled = false;
        }
      }

      if (removeBtn) {
        const productId = parseInt(removeBtn.dataset.productId, 10) || removeBtn.dataset.productId;
        const flavour = removeBtn.dataset.flavour || '';
        const weight = removeBtn.dataset.weight || '';

        removeBtn.disabled = true;
        try {
          const params = new URLSearchParams({ flavour, weight });
          const res = await fetch(`/api/cart/remove/${encodeURIComponent(productId)}?${params.toString()}`, {
            method: 'DELETE',
          });
          const data = await res.json();
          if (!res.ok || !data.success) throw new Error(data.message || 'Failed to remove item.');
          renderCartItems(data.cart, data.subtotal, data.cartCount);
          notify('Item removed from cart.', 'info');
        } catch (err) {
          console.error('Cart remove error:', err);
          notify(err.message || 'Could not remove item.', 'error');
        } finally {
          removeBtn.disabled = false;
        }
      }
    });
  });
})();
