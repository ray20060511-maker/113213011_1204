let draftItems = [];

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function syncCategoryPills(selectedCategory) {
  const pills = document.querySelectorAll("#category-pills .cat-pill");
  pills.forEach((pill) => {
    pill.classList.toggle("is-active", pill.dataset.category === selectedCategory);
  });
}

async function loadProducts() {
  const categorySelect = document.getElementById("category-select");
  const category = categorySelect.value;
  const keyword = document.getElementById("keyword-input").value.trim();

  syncCategoryPills(category);

  const params = new URLSearchParams();
  params.set("active_only", "true");
  if (category && category !== "全部") {
    params.set("category", category);
  }
  if (keyword) {
    params.set("keyword", keyword);
  }

  const grid = document.getElementById("product-grid");
  const resultCount = document.getElementById("result-count");
  const heroTotalCount = document.getElementById("hero-total-count");

  grid.innerHTML = '<div class="grid-state-msg">載入中...</div>';

  try {
    const res = await fetch(`${API_BASE}/api/products?${params.toString()}`);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const products = await res.json();

    if (resultCount) {
      resultCount.textContent = `顯示 ${products.length} 項產品`;
    }
    if (heroTotalCount && category === "全部" && !keyword) {
      heroTotalCount.textContent = String(products.length).padStart(2, "0");
    }

    if (!products.length) {
      grid.innerHTML = '<div class="grid-state-msg">找不到符合條件的產品。</div>';
      return;
    }

    grid.innerHTML = products
      .map((p) => {
        const safeId = escapeHtml(p.id);
        const safeName = escapeHtml(p.name);
        const safeCategory = escapeHtml(p.category);
        const safeSpecs = escapeHtml(p.specs);
        const safeImg = escapeHtml(p.image_url);
        const priceNum = Number(p.price) || 0;

        return `
        <article class="spec-card">
          <div class="spec-card-media">
            <img src="${safeImg}" alt="${safeName}" loading="lazy" />
            <span class="spec-id-tag">${safeId}</span>
            <span class="spec-cat-tag">${safeCategory}</span>
          </div>
          <div class="spec-card-body">
            <h3 class="spec-card-title">${safeName}</h3>
            <p class="spec-card-specs">${safeSpecs}</p>
            <div class="spec-card-footer">
              <div class="spec-price-row">
                <span class="price-label">Unit Price</span>
                <span class="spec-price">NT$ ${priceNum.toLocaleString()}</span>
              </div>
              <div class="spec-actions">
                <button type="button" class="btn-draft" data-id="${safeId}" data-name="${safeName}" data-price="${priceNum}">
                  + 加入暫存清單
                </button>
                <a class="btn-inquiry-link" href="/inquiry.html?product=${encodeURIComponent(p.id)}">
                  <button type="button" class="btn-inquiry">立即詢價</button>
                </a>
              </div>
            </div>
          </div>
        </article>
      `;
      })
      .join("");
  } catch (err) {
    grid.innerHTML = `<div class="grid-state-msg grid-state-error">載入產品失敗：${escapeHtml(err.message)}</div>`;
  }
}

function addToDraft(id, name, price) {
  draftItems.push({ id, name, price: Number(price) || 0 });
  renderDraftList();
}

function removeFromDraft(index) {
  draftItems.splice(index, 1);
  renderDraftList();
}

function clearDraft() {
  draftItems = [];
  renderDraftList();
}

function renderDraftList() {
  const ul = document.getElementById("draft-list");
  const countBadge = document.getElementById("draft-count");
  const totalEl = document.getElementById("draft-total");

  if (countBadge) {
    countBadge.textContent = String(draftItems.length);
  }

  const total = draftItems.reduce((sum, item) => sum + (Number(item.price) || 0), 0);
  if (totalEl) {
    totalEl.textContent = `NT$ ${total.toLocaleString()}`;
  }

  if (!draftItems.length) {
    ul.innerHTML = '<li class="muted">尚未加入任何產品</li>';
    return;
  }

  ul.innerHTML = draftItems
    .map(
      (item, idx) => `
      <li class="draft-item">
        <div class="draft-item-info">
          <span class="draft-item-code">#${idx + 1} · ${escapeHtml(item.id)}</span>
          <span class="draft-item-name">${escapeHtml(item.name)}</span>
          <span class="draft-item-price">NT$ ${(Number(item.price) || 0).toLocaleString()}</span>
        </div>
        <button type="button" class="draft-remove" data-remove-idx="${idx}" title="移除此項目" aria-label="移除 ${escapeHtml(item.name)}">×</button>
      </li>
    `
    )
    .join("");
}

document.addEventListener("DOMContentLoaded", () => {
  renderUserPanel();
  loadProducts();

  document.getElementById("btn-search").addEventListener("click", loadProducts);
  document.getElementById("category-select").addEventListener("change", loadProducts);

  document.getElementById("keyword-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      loadProducts();
    }
  });

  const pillsContainer = document.getElementById("category-pills");
  if (pillsContainer) {
    pillsContainer.addEventListener("click", (e) => {
      const btn = e.target.closest(".cat-pill");
      if (!btn) return;
      document.getElementById("category-select").value = btn.dataset.category;
      loadProducts();
    });
  }

  document.getElementById("product-grid").addEventListener("click", (e) => {
    const btn = e.target.closest(".btn-draft");
    if (!btn) return;
    addToDraft(btn.dataset.id, btn.dataset.name, Number(btn.dataset.price));
  });

  document.getElementById("draft-list").addEventListener("click", (e) => {
    const btn = e.target.closest(".draft-remove");
    if (!btn) return;
    removeFromDraft(Number(btn.dataset.removeIdx));
  });

  const clearBtn = document.getElementById("btn-clear-draft");
  if (clearBtn) {
    clearBtn.addEventListener("click", clearDraft);
  }
});
