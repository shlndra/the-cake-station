/**
 * custom-order.js — Custom Cake Order page interactions
 * - Live image upload preview for reference_image
 * - Live character counter for cake_message
 * - Form submission via fetch('/api/custom-orders', { method: 'POST', body: formData })
 * - Order via WhatsApp button (#whatsapp-custom-btn)
 */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('custom-order-form');
    if (!form) return;

    const statusEl = document.getElementById('custom-order-status');
    const submitBtn = document.getElementById('submit-custom-btn');

    // ─── 1. Live Character Counter for cake_message ───────────────────────────
    const msgInput = document.getElementById('cake_message');
    const msgCount = document.getElementById('cake-message-count');
    if (msgInput && msgCount) {
      const updateCount = () => {
        msgCount.textContent = String(msgInput.value.length);
      };
      msgInput.addEventListener('input', updateCount);
      updateCount();
    }

    // ─── 2. Live Image Upload Preview for reference_image ────────────────────
    const fileInput = document.getElementById('reference_image');
    const previewWrap = document.getElementById('reference-preview-wrap');
    const previewImg = document.getElementById('reference-preview-img');

    if (fileInput && previewWrap && previewImg) {
      fileInput.addEventListener('change', () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) {
          previewWrap.style.display = 'none';
          previewImg.src = '';
          return;
        }
        const reader = new FileReader();
        reader.onload = (ev) => {
          previewImg.src = ev.target.result;
          previewWrap.style.display = 'block';
        };
        reader.readAsDataURL(file);
      });
    }

    // ─── 3. Form Submission (POST /api/custom-orders) ────────────────────────
    function showStatus(message, type) {
      if (statusEl) {
        statusEl.textContent = message;
        statusEl.className = `form-status-msg ${type}`;
        statusEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      if (typeof window.showToast === 'function') {
        window.showToast(message, type);
      }
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const customerName = (document.getElementById('customer_name')?.value || '').trim();
      const customerPhone = (document.getElementById('customer_phone')?.value || '').trim();

      if (!customerName || !customerPhone) {
        showStatus('Please enter your name and mobile number.', 'error');
        return;
      }

      const formData = new FormData(form);
      const originalText = submitBtn ? submitBtn.textContent : 'Submit Custom Order';

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting...';
      }

      try {
        const res = await fetch('/api/custom-orders', {
          method: 'POST',
          body: formData,
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.message || 'Failed to submit custom order.');
        }

        const successMsg = `Custom order submitted! Your reference number is ${data.orderNumber}. We will contact you shortly to confirm details.`;
        showStatus(successMsg, 'success');

        form.reset();
        if (msgCount) msgCount.textContent = '0';
        if (previewWrap && previewImg) {
          previewWrap.style.display = 'none';
          previewImg.src = '';
        }
      } catch (err) {
        console.error('Custom order submission error:', err);
        showStatus(err.message || 'Something went wrong. Please try again.', 'error');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalText;
        }
      }
    });

    // ─── 4. Order via WhatsApp (#whatsapp-custom-btn) ────────────────────────
    const existingWhatsappBtn = document.getElementById('whatsapp-custom-btn');
    if (existingWhatsappBtn && existingWhatsappBtn.parentNode) {
      // Replace node to ensure a single clean click handler
      const whatsappBtn = existingWhatsappBtn.cloneNode(true);
      existingWhatsappBtn.parentNode.replaceChild(whatsappBtn, existingWhatsappBtn);

      whatsappBtn.addEventListener('click', () => {
        const name = (document.getElementById('customer_name')?.value || '').trim();
        const phone = (document.getElementById('customer_phone')?.value || '').trim();
        const flavour = document.getElementById('cake_flavour')?.value || '';
        const weightRadio = document.querySelector('input[name="cake_weight"]:checked');
        const weight = weightRadio ? weightRadio.value : '';
        const design = (document.getElementById('cake_design')?.value || '').trim();
        const message = (document.getElementById('cake_message')?.value || '').trim();
        const date = document.getElementById('delivery_date')?.value || '';
        const address = (document.getElementById('delivery_address')?.value || '').trim();
        const instructions = (document.getElementById('instructions')?.value || '').trim();

        const lines = [
          'Hello The Cake Station! I would like to place a Custom Cake Order:',
          name ? `Name: ${name}` : '',
          phone ? `Mobile: ${phone}` : '',
          flavour ? `Flavour: ${flavour}` : '',
          weight ? `Weight: ${weight}` : '',
          design ? `Design/Theme: ${design}` : '',
          message ? `Message on Cake: ${message}` : '',
          date ? `Delivery Date: ${date}` : '',
          address ? `Delivery Address: ${address}` : '',
          instructions ? `Instructions: ${instructions}` : '',
        ].filter(Boolean);

        const url = `https://wa.me/917982079958?text=${encodeURIComponent(lines.join('\n'))}`;
        window.open(url, '_blank', 'noopener,noreferrer');
      });
    }
  });
})();
