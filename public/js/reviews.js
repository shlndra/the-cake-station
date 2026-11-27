/**
 * reviews.js — Customer Reviews page interactions
 * - Interactive 1–5 star rating selector
 * - Submits POST /api/reviews with { customer_name, rating, review_text }
 * - Shows verification-pending confirmation toast
 */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('review-form');
    const starContainer = document.getElementById('star-rating-input');
    const ratingInput = document.getElementById('review-rating');
    const feedbackEl = document.getElementById('review-form-feedback');
    const submitBtn = document.getElementById('submit-review-btn');

    if (!form) return;

    const starBtns = starContainer ? Array.from(starContainer.querySelectorAll('.star-btn')) : [];
    let currentRating = parseInt(ratingInput ? ratingInput.value : '5', 10) || 5;

    function highlightStars(value) {
      starBtns.forEach((btn) => {
        const starVal = parseInt(btn.dataset.rating || '0', 10);
        const isActive = starVal <= value;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-checked', String(starVal === currentRating));
      });
    }

    if (starContainer && starBtns.length > 0) {
      highlightStars(currentRating);

      starBtns.forEach((btn) => {
        btn.addEventListener('mouseenter', () => {
          const hoverVal = parseInt(btn.dataset.rating || '5', 10);
          highlightStars(hoverVal);
        });

        btn.addEventListener('click', () => {
          currentRating = parseInt(btn.dataset.rating || '5', 10);
          if (ratingInput) ratingInput.value = String(currentRating);
          highlightStars(currentRating);
        });
      });

      starContainer.addEventListener('mouseleave', () => {
        highlightStars(currentRating);
      });
    }

    function showFeedback(message, type) {
      if (feedbackEl) {
        feedbackEl.textContent = message;
        feedbackEl.className = `form-feedback ${type}`;
      }
      if (typeof window.showToast === 'function') {
        window.showToast(message, type);
      }
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const customerName = (document.getElementById('reviewer-name')?.value || '').trim();
      const reviewText = (document.getElementById('review-text')?.value || '').trim();
      const rating = parseInt(ratingInput ? ratingInput.value : String(currentRating), 10);

      if (!customerName) {
        showFeedback('Please enter your name.', 'error');
        document.getElementById('reviewer-name')?.focus();
        return;
      }

      if (!rating || rating < 1 || rating > 5) {
        showFeedback('Please select a rating between 1 and 5 stars.', 'error');
        return;
      }

      const originalHtml = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Submitting...';
      }

      try {
        const res = await fetch('/api/reviews', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customer_name: customerName,
            rating,
            review_text: reviewText,
          }),
        });

        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.message || 'Failed to submit review.');
        }

        const msg =
          data.message ||
          'Thank you! Your review has been submitted and is pending verification.';
        showFeedback(msg, 'success');

        form.reset();
        currentRating = 5;
        if (ratingInput) ratingInput.value = '5';
        highlightStars(5);
      } catch (err) {
        console.error('Review submission error:', err);
        showFeedback(err.message || 'Could not submit review. Please try again.', 'error');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalHtml;
        }
      }
    });
  });
})();
