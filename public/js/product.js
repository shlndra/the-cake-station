/**
 * product.js — Product detail page interactions
 * - Flavour pill selection
 * - Weight pill selection with price scaling:
 *     0.5 kg = 1x, 1 kg = 1.8x, 1.5 kg = 2.6x, 2 kg = 3.4x, 3 kg = 5x
 *     Box / Pack sizes stay at 1x
 * - Quantity - / + buttons
 * - Add to Cart (POST /api/cart/add)
 * - Order via WhatsApp (https://wa.me/91XXXXXXXXXX?text=...)
 */
(function () {
  'use strict';

  const WEIGHT_MULTIPLIERS = {
    '0.5 kg': 1,
    '1 kg': 1.8,
    '1.5 kg': 2.6,
    '2 kg': 3.4,
    '3 kg': 5,
  };

  function getWeightMultiplier(weightText, explicitMultiplier) {
    const normalized = String(weightText || '').trim().toLowerCase();
    if (Object.prototype.hasOwnProperty.call(WEIGHT_MULTIPLIERS, normalized)) {
      return WEIGHT_MULTIPLIERS[normalized];
    }
    if (normalized.includes('box') || normalized.includes('pack')) {
      return 1;
    }
    const parsedExplicit = parseFloat(explicitMultiplier);
    if (!Number.isNaN(parsedExplicit) && parsedExplicit > 0) {
      return parsedExplicit;
    }
    return 1;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const detailRoot = document.getElementById('product-detail');
    if (!detailRoot) return;

    const basePrice = parseFloat(detailRoot.dataset.basePrice || '0') || 0;
    const priceEl = document.getElementById('product-price');
    const flavourPills = document.querySelectorAll('#flavour-options .option-pill');
    const weightPills = document.querySelectorAll('#weight-options .option-pill');
    const customNoteInput = document.getElementById('custom-note');
    const qtyInput = document.getElementById('qty-input');
    const qtyMinus = document.getElementById('qty-minus');
    const qtyPlus = document.getElementById('qty-plus');
    const addToCartBtn = document.getElementById('product-add-to-cart');
    const whatsappBtn = document.getElementById('whatsapp-order-btn');

    let selectedFlavour = '';
    let selectedWeight = '';
    let selectedMultiplier = 1;

    // Initialize defaults from active pills
    const activeFlavour = document.querySelector('#flavour-options .option-pill.active');
    if (activeFlavour) {
      selectedFlavour = activeFlavour.dataset.flavour || activeFlavour.textContent.trim();
    }

    const activeWeight = document.querySelector('#weight-options .option-pill.active');
    if (activeWeight) {
      selectedWeight = activeWeight.dataset.weight || activeWeight.textContent.trim();
      selectedMultiplier = getWeightMultiplier(selectedWeight, activeWeight.dataset.multiplier);
    }

    function getUnitPrice() {
      return Math.round(basePrice * selectedMultiplier);
    }

    function getQuantity() {
      const val = parseInt(qtyInput ? qtyInput.value : '1', 10);
      return Number.isNaN(val) || val < 1 ? 1 : val;
    }

    function updatePriceAndWhatsApp() {
      const unitPrice = getUnitPrice();
      const qty = getQuantity();
      const totalPrice = unitPrice * qty;

      if (priceEl) {
        priceEl.textContent = '₹' + unitPrice.toLocaleString('en-IN');
      }

      if (whatsappBtn && addToCartBtn) {
        const productName = addToCartBtn.dataset.name || 'Cake';
        const note = customNoteInput ? customNoteInput.value.trim() : '';
        const lines = [
          'Hi The Cake Station! I would like to order:',
          `Product: ${productName}`,
          selectedFlavour ? `Flavour: ${selectedFlavour}` : '',
          selectedWeight ? `Weight: ${selectedWeight}` : '',
          `Quantity: ${qty}`,
          `Estimated Price: ₹${totalPrice.toLocaleString('en-IN')}`,
          note ? `Message / Note: ${note}` : '',
        ].filter(Boolean);

        whatsappBtn.href = `https://wa.me/917982079958?text=${encodeURIComponent(lines.join('\n'))}`;
      }
    }

    // Flavour selection
    flavourPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        flavourPills.forEach((p) => p.classList.remove('active'));
        pill.classList.add('active');
        selectedFlavour = pill.dataset.flavour || pill.textContent.trim();
        updatePriceAndWhatsApp();
      });
    });

    // Weight selection
    weightPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        weightPills.forEach((p) => p.classList.remove('active'));
        pill.classList.add('active');
        selectedWeight = pill.dataset.weight || pill.textContent.trim();
        selectedMultiplier = getWeightMultiplier(selectedWeight, pill.dataset.multiplier);
        updatePriceAndWhatsApp();
      });
    });

    // Quantity controls
    if (qtyMinus && qtyInput) {
      qtyMinus.addEventListener('click', () => {
        const current = getQuantity();
        if (current > 1) {
          qtyInput.value = String(current - 1);
          updatePriceAndWhatsApp();
        }
      });
    }

    if (qtyPlus && qtyInput) {
      qtyPlus.addEventListener('click', () => {
        const current = getQuantity();
        const max = parseInt(qtyInput.getAttribute('max') || '20', 10);
        if (current < max) {
          qtyInput.value = String(current + 1);
          updatePriceAndWhatsApp();
        }
      });
    }

    if (customNoteInput) {
      customNoteInput.addEventListener('input', updatePriceAndWhatsApp);
    }

    // Add to Cart
    if (addToCartBtn) {
      addToCartBtn.addEventListener('click', async () => {
        const productId = parseInt(addToCartBtn.dataset.id || detailRoot.dataset.productId, 10);
        const name = addToCartBtn.dataset.name || 'Cake';
        const image = addToCartBtn.dataset.image || '';
        const price = getUnitPrice();
        const quantity = getQuantity();

        const originalHtml = addToCartBtn.innerHTML;
        addToCartBtn.disabled = true;
        addToCartBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Adding...';

        try {
          const res = await fetch('/api/cart/add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              productId,
              name,
              price,
              quantity,
              flavour: selectedFlavour,
              weight: selectedWeight,
              image,
            }),
          });

          const data = await res.json();
          if (!res.ok || !data.success) {
            throw new Error(data.message || 'Failed to add item to cart.');
          }

          if (typeof window.updateCartBadge === 'function') {
            window.updateCartBadge(data.cartCount);
          } else {
            const badge = document.getElementById('cart-badge');
            if (badge) badge.textContent = String(data.cartCount);
          }

          if (typeof window.showToast === 'function') {
            window.showToast(`${name} added to cart!`, 'success');
          }
        } catch (err) {
          console.error('Product add to cart error:', err);
          if (typeof window.showToast === 'function') {
            window.showToast(err.message || 'Could not add to cart.', 'error');
          }
        } finally {
          addToCartBtn.disabled = false;
          addToCartBtn.innerHTML = originalHtml;
        }
      });
    }

    // Initial sync
    updatePriceAndWhatsApp();
  });
})();
