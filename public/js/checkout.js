/**
 * checkout.js — Checkout form validation & order submission
 * - Validates customer name, phone, delivery address, delivery date, payment method
 * - Fetches current cart via GET /api/cart
 * - Calculates subtotal, delivery fee (Free >= ₹500, else ₹50), and total
 * - Submits POST /api/orders and redirects to /order-confirmation/:orderNumber
 */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('checkout-form');
    if (!form) return;

    const errorEl = document.getElementById('checkout-error');
    const placeOrderBtn = document.getElementById('place-order-btn');

    function showError(message) {
      if (errorEl) {
        errorEl.textContent = message;
        errorEl.className = 'checkout-alert error';
        errorEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      if (typeof window.showToast === 'function') {
        window.showToast(message, 'error');
      }
    }

    function clearError() {
      if (errorEl) {
        errorEl.textContent = '';
        errorEl.className = 'checkout-alert';
      }
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearError();

      const customerName = (document.getElementById('customer_name')?.value || '').trim();
      const customerEmail = (document.getElementById('customer_email')?.value || '').trim();
      const customerPhone = (document.getElementById('customer_phone')?.value || '').trim();
      const deliveryDate = (document.getElementById('delivery_date')?.value || '').trim();
      const deliverySlot = (document.getElementById('delivery_slot')?.value || '').trim();
      const deliveryAddress = (document.getElementById('delivery_address')?.value || '').trim();
      const rawNotes = (document.getElementById('notes')?.value || '').trim();
      const paymentRadio = document.querySelector('input[name="payment_method"]:checked');
      const paymentMethod = paymentRadio ? paymentRadio.value : '';

      // Client-side validation
      if (!customerName) {
        showError('Please enter your full name.');
        document.getElementById('customer_name')?.focus();
        return;
      }

      const phoneDigits = customerPhone.replace(/\D/g, '');
      if (!customerPhone || phoneDigits.length < 10) {
        showError('Please enter a valid 10-digit phone number.');
        document.getElementById('customer_phone')?.focus();
        return;
      }

      if (!deliveryDate) {
        showError('Please select a delivery date.');
        document.getElementById('delivery_date')?.focus();
        return;
      }

      if (!deliveryAddress) {
        showError('Please enter your delivery address.');
        document.getElementById('delivery_address')?.focus();
        return;
      }

      if (!paymentMethod) {
        showError('Please select a payment method.');
        return;
      }

      const originalBtnText = placeOrderBtn ? placeOrderBtn.textContent : 'Place Order';
      if (placeOrderBtn) {
        placeOrderBtn.disabled = true;
        placeOrderBtn.textContent = 'Placing Order...';
      }

      try {
        // Fetch current session cart
        const cartRes = await fetch('/api/cart');
        const cartJson = await cartRes.json();

        if (!cartRes.ok || !cartJson.success) {
          throw new Error(cartJson.message || 'Unable to verify your cart.');
        }

        const items = cartJson.data?.items || [];
        if (items.length === 0) {
          throw new Error('Your cart is empty. Please add a cake before checking out.');
        }

        const subtotal = items.reduce(
          (sum, item) => sum + Number(item.price) * Number(item.quantity),
          0
        );
        const deliveryFee = subtotal >= 500 ? 0 : 50;
        const total = subtotal + deliveryFee;

        const combinedNotes = [
          deliverySlot ? `Time Slot: ${deliverySlot}` : '',
          rawNotes,
        ]
          .filter(Boolean)
          .join(' | ');

        const orderRes = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customer_name: customerName,
            customer_email: customerEmail,
            customer_phone: customerPhone,
            delivery_address: deliveryAddress,
            delivery_date: deliveryDate,
            items,
            subtotal,
            delivery_fee: deliveryFee,
            total,
            payment_method: paymentMethod,
            notes: combinedNotes,
          }),
        });

        const orderData = await orderRes.json();
        if (!orderRes.ok || !orderData.success) {
          throw new Error(orderData.message || 'Failed to place order. Please try again.');
        }

        if (typeof window.updateCartBadge === 'function') {
          window.updateCartBadge(0);
        }

        window.location.href = `/order-confirmation/${encodeURIComponent(orderData.orderNumber)}`;
      } catch (err) {
        console.error('Checkout error:', err);
        showError(err.message || 'Failed to place order. Please try again.');
        if (placeOrderBtn) {
          placeOrderBtn.disabled = false;
          placeOrderBtn.textContent = originalBtnText;
        }
      }
    });
  });
})();
