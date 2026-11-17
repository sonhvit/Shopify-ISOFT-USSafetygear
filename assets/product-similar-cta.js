/**
 * <similar-products-cta>
 * "View Similar Products" button for fully sold-out products.
 * - Hidden by default; shown only once the "You May Also Like" section has product cards.
 * - Smooth-scrolls to that section, offsetting the sticky header.
 */
if (!customElements.get('similar-products-cta')) {
  customElements.define(
    'similar-products-cta',
    class SimilarProductsCta extends HTMLElement {
      constructor() {
        super();
        this.gap = 16;
        this.onLoaded = () => this.toggle(true);
        this.onEmpty = () => this.toggle(false);
        this.onClick = this.scrollToTarget.bind(this);
      }

      connectedCallback() {
        this.button = this.querySelector('[data-similar-cta-button]');
        this.button?.addEventListener('click', this.onClick);

        this.target = document.querySelector(this.dataset.target);
        if (!this.target) return this.toggle(false);

        // Recommendations may already be loaded (e.g. this element was re-rendered on variant change)
        if (this.target.querySelector('.product-card')) {
          this.toggle(true);
        } else {
          this.target.addEventListener('recommendations:loaded', this.onLoaded);
          this.target.addEventListener('recommendations:empty', this.onEmpty);
        }
      }

      disconnectedCallback() {
        this.button?.removeEventListener('click', this.onClick);
        this.target?.removeEventListener('recommendations:loaded', this.onLoaded);
        this.target?.removeEventListener('recommendations:empty', this.onEmpty);
      }

      toggle(show) {
        this.classList.toggle('hidden', !show);
      }

      getHeaderOffset() {
        const header = document.querySelector('.header-section header[is="sticky-header"]');
        // Header only stays visible while scrolling down when it is always sticky
        return header && header.isAlwaysSticky ? Math.round(header.offsetHeight) : 0;
      }

      scrollToTarget() {
        const section = this.target?.closest('.shopify-section') || this.target;
        if (!section || !section.isConnected) return this.toggle(false);

        const top = section.getBoundingClientRect().top + window.scrollY - this.getHeaderOffset() - this.gap;
        window.scrollTo({ top: Math.max(top, 0), behavior: 'smooth' });
      }
    }
  );
}
