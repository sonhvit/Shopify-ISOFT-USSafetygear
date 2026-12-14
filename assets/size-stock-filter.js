/**
 * In-stock size filter (collection pages).
 *
 * Shopify's native Size filter matches at product level, so a product with the
 * selected size sold out is still returned. The Liquid in
 * sections/main-collection-product-grid.liquid drops those products when a Size
 * filter value is active (data-size-stock="true" on #ProductsList) and renders up
 * to 50 products per page. This script then:
 *   1. loads the remaining pages and appends their product cards,
 *   2. removes the pagination (all matching products are on one page),
 *   3. updates the product count and shows the empty state when nothing matches.
 *
 * It runs on first load and after every facet update (collection:rerendered).
 */
(() => {
  const LIST_ID = 'ProductsList';
  const COUNT_ID = 'ProductCount';
  let runId = 0;

  const getSectionId = (list) => {
    const section = list.closest('.shopify-section');
    return section ? section.id.replace(/^shopify-section-/, '') : null;
  };

  const setLoading = (isLoading) => {
    document.querySelectorAll('[data-facet-loading]').forEach((el) => {
      el.classList.toggle('btn--loading', isLoading);
    });
  };

  const updateCount = (total) => {
    const countEl = document.getElementById(COUNT_ID);
    if (!countEl) return;
    // Replace the first number: "42 products" / "42 of 190 products".
    countEl.textContent = countEl.textContent.replace(/\d[\d,]*/, String(total));
  };

  const updateEmptyState = (total) => {
    const empty = document.querySelector('[data-size-stock-empty]');
    if (empty) empty.style.display = total === 0 ? '' : 'none';
  };

  const reapplyLayout = () => {
    const layoutSwitcher = document.querySelector('layout-switcher');
    const active = layoutSwitcher && layoutSwitcher.querySelector('.btn--active');
    if (layoutSwitcher && active) layoutSwitcher.onButtonClick(active);
  };

  const fetchPageProducts = async (baseUrl, page, sectionId) => {
    const url = new URL(baseUrl);
    url.searchParams.set('page', page);
    url.searchParams.set('section_id', sectionId);

    const response = await fetch(url.toString());
    if (!response.ok) throw new Error(`Page ${page} failed: ${response.status}`);

    const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
    const list = doc.getElementById(LIST_ID);
    return list ? Array.from(list.querySelectorAll('.product-column')) : [];
  };

  const run = async () => {
    const list = document.getElementById(LIST_ID);
    if (!list || list.dataset.sizeStock !== 'true') return;

    const currentRun = ++runId;
    const totalPages = parseInt(list.dataset.sizeStockPages, 10) || 1;
    const currentPage = parseInt(list.dataset.sizeStockCurrentPage, 10) || 1;
    const sectionId = getSectionId(list);

    // Landed on page 2+ (old link): restart from page 1 so everything is merged.
    if (currentPage > 1) {
      const url = new URL(window.location.href);
      url.searchParams.delete('page');
      window.location.replace(url.toString());
      return;
    }

    if (totalPages > 1 && sectionId) {
      setLoading(true);
      try {
        const baseUrl = window.location.href;
        const pages = [];
        for (let page = 2; page <= totalPages; page += 1) pages.push(page);

        const results = await Promise.all(pages.map((page) => fetchPageProducts(baseUrl, page, sectionId)));

        // A newer filter change replaced the grid while we were loading.
        if (currentRun !== runId || document.getElementById(LIST_ID) !== list) return;

        results.forEach((cards) => cards.forEach((card) => list.appendChild(card)));
      } catch (error) {
        console.error('[size-stock-filter]', error);
      } finally {
        if (currentRun === runId) setLoading(false);
      }
    }

    // Everything matching is now on one page, so pagination is not needed.
    const pagination = document.querySelector('#ProductGridContainer .pagination');
    if (pagination) pagination.remove();

    const total = list.querySelectorAll('.product-column').length;
    updateCount(total);
    updateEmptyState(total);
    reapplyLayout();
  };

  document.addEventListener('collection:rerendered', run);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
})();
