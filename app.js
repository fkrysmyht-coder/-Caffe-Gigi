(() => {
  const DATA = window.GIGI_DATA;
  const state = {
    lang: localStorage.getItem("gigi_lang") || "en",
    cat: "all",
    search: "",
    galCat: "all",
    revTopic: "all",
    surchargeRate: 0,
    cart: JSON.parse(localStorage.getItem("gigi_cart") || "[]"),
    builder: {
      base: DATA.builderBases[0].id,
      milk: DATA.builderMilks[0].id,
      extra: DATA.builderExtras[0].id,
      cupName: ""
    },
    lbIndex: 0,
    lbItems: []
  };

  const t = (key) => (DATA.i18n[state.lang] && DATA.i18n[state.lang][key]) || DATA.i18n.en[key] || key;
  const loc = (obj) => (obj && (obj[state.lang] || obj.en)) || "";
  const aud = (n) => `AU$${Number(n).toFixed(2)}`;

  const toastEl = document.getElementById("toast");
  let toastTimer;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  function applyLang(lang) {
    state.lang = lang;
    localStorage.setItem("gigi_lang", lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.lang === lang);
    });

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      el.innerHTML = t(el.dataset.i18nHtml);
    });

    document.getElementById("menuSearch").placeholder = t("search_ph");
    document.getElementById("cupNameInput").placeholder = t("b_name_ph");
    document.getElementById("newsEmail").placeholder = t("news_ph");

    renderRhythm();
    renderMenuFilters();
    renderMenu();
    renderBuilder();
    renderCrowd();
    renderTips();
    renderGalleryFilters();
    renderGallery();
    renderReviews();
    updateSydneyClock();
    renderCart();
  }

  function updateSydneyClock() {
    try {
      const now = new Date();
      const fmt = new Intl.DateTimeFormat("en-AU", {
        timeZone: "Australia/Sydney",
        hour: "2-digit",
        minute: "2-digit",
        weekday: "short",
        hour12: true
      });
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "Australia/Sydney",
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
      }).formatToParts(now);

      const wd = parts.find((p) => p.type === "weekday")?.value || "Mon";
      const hr = parseInt(parts.find((p) => p.type === "hour")?.value || "10", 10);
      const min = parseInt(parts.find((p) => p.type === "minute")?.value || "0", 10);
      const mins = hr * 60 + min;
      const isWeekend = ["Fri", "Sat", "Sun"].includes(wd);
      const closeMins = isWeekend ? 22 * 60 + 30 : 20 * 60 + 30;
      const isOpen = mins >= 7 * 60 && mins < closeMins;

      document.getElementById("statusDot").classList.toggle("closed", !isOpen);
      document.getElementById("statusText").textContent = isOpen ? t("open_now") : t("closed_now");
      document.getElementById("sydneyClock").textContent = `· ${fmt.format(now)}`;
    } catch {
      document.getElementById("statusText").textContent = t("open_now");
    }
  }

  function renderRhythm() {
    const grid = document.getElementById("rhythmGrid");
    grid.innerHTML = DATA.rhythm
      .map(
        (r) => `
      <article class="rhythm-card">
        <div class="rhythm-img">
          <img src="${r.img}" alt="${loc(r.title)}" loading="lazy" />
          <span class="rhythm-time">${r.time}</span>
        </div>
        <div class="rhythm-body">
          <h3>${loc(r.title)}</h3>
          <p>${loc(r.desc)}</p>
          <div class="rhythm-tags">
            ${r.tags.map((tag) => `<span class="mini-tag">${tag}</span>`).join("")}
          </div>
        </div>
      </article>`
      )
      .join("");
  }

  function renderMenuFilters() {
    const wrap = document.getElementById("menuFilters");
    wrap.innerHTML = DATA.categories
      .map(
        (c) => `<button class="pill-btn ${state.cat === c.id ? "active" : ""}" data-cat="${c.id}">${loc(c)}</button>`
      )
      .join("");
    wrap.querySelectorAll("button").forEach((btn) => {
      btn.onclick = () => {
        state.cat = btn.dataset.cat;
        renderMenuFilters();
        renderMenu();
      };
    });
  }

  function renderMenu() {
    const q = state.search.trim().toLowerCase();
    const items = DATA.menu.filter((item) => {
      if (state.cat !== "all" && item.cat !== state.cat) return false;
      if (!q) return true;
      const hay = `${item.name.en} ${item.name.it} ${item.name.ar} ${item.desc.en} ${item.desc.ar}`.toLowerCase();
      return hay.includes(q);
    });

    const grid = document.getElementById("menuGrid");
    if (!items.length) {
      grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--ink-muted);">No matching items found. Try another search!</div>`;
      return;
    }

    grid.innerHTML = items
      .map(
        (item) => `
      <article class="menu-card">
        <div class="menu-photo">
          <img src="${item.img}" alt="${loc(item.name)}" loading="lazy" />
          ${item.badge ? `<span class="menu-badge">${loc(item.badge)}</span>` : ""}
        </div>
        <div class="menu-body">
          <div class="menu-top">
            <h3>${loc(item.name)}</h3>
            <span class="menu-price">${aud(item.price)}</span>
          </div>
          <p class="menu-desc">${loc(item.desc)}</p>
          <div class="menu-footer">
            <div class="diet-tags">
              ${item.diet.map((d) => `<span class="diet-chip ${d}">${d.toUpperCase()}</span>`).join("")}
            </div>
            <button class="add-btn" data-add="${item.id}">${t("add_btn")}</button>
          </div>
        </div>
      </article>`
      )
      .join("");

    grid.querySelectorAll("[data-add]").forEach((btn) => {
      btn.onclick = () => {
        const found = DATA.menu.find((m) => m.id === btn.dataset.add);
        if (found) addToCart({ id: found.id, name: loc(found.name), note: found.cat.toUpperCase(), price: found.price });
      };
    });
  }

  function renderBuilder() {
    const base = DATA.builderBases.find((b) => b.id === state.builder.base) || DATA.builderBases[0];
    const milk = DATA.builderMilks.find((m) => m.id === state.builder.milk) || DATA.builderMilks[0];
    const extra = DATA.builderExtras.find((e) => e.id === state.builder.extra) || DATA.builderExtras[0];
    const total = base.price + milk.add + extra.add;

    document.getElementById("builderImg").src = base.img;
    document.getElementById("cupTitle").textContent = state.builder.cupName
      ? `${loc(base.label)} — ${state.builder.cupName}`
      : loc(base.label);
    document.getElementById("cupSubtitle").textContent = `${loc(milk.label)} · ${loc(extra.label)}`;
    document.getElementById("builderPrice").textContent = aud(total);

    const baseWrap = document.getElementById("baseChoices");
    baseWrap.innerHTML = DATA.builderBases
      .map(
        (b) => `<button class="choice-chip ${state.builder.base === b.id ? "active" : ""}" data-base="${b.id}">${loc(b.label)} · ${aud(b.price)}</button>`
      )
      .join("");
    baseWrap.querySelectorAll("button").forEach((btn) => {
      btn.onclick = () => {
        state.builder.base = btn.dataset.base;
        renderBuilder();
      };
    });

    const milkWrap = document.getElementById("milkChoices");
    milkWrap.innerHTML = DATA.builderMilks
      .map(
        (m) => `<button class="choice-chip ${state.builder.milk === m.id ? "active" : ""}" data-milk="${m.id}">${loc(m.label)}${m.add ? ` +$${m.add}` : ""}</button>`
      )
      .join("");
    milkWrap.querySelectorAll("button").forEach((btn) => {
      btn.onclick = () => {
        state.builder.milk = btn.dataset.milk;
        renderBuilder();
      };
    });

    const extraWrap = document.getElementById("extraChoices");
    extraWrap.innerHTML = DATA.builderExtras
      .map(
        (e) => `<button class="choice-chip ${state.builder.extra === e.id ? "active" : ""}" data-extra="${e.id}">${loc(e.label)}${e.add ? ` +$${e.add.toFixed(2)}` : ""}</button>`
      )
      .join("");
    extraWrap.querySelectorAll("button").forEach((btn) => {
      btn.onclick = () => {
        state.builder.extra = btn.dataset.extra;
        renderBuilder();
      };
    });
  }

  function renderCrowd() {
    document.getElementById("crowdBars").innerHTML = DATA.crowd
      .map(
        (b) => `
      <div class="bar-col">
        <div class="bar-fill ${b.type}" style="height:${b.pct}%;" title="${b.pct}% busy"></div>
        <span class="bar-label">${b.label}</span>
      </div>`
      )
      .join("");
  }

  function renderTips() {
    document.getElementById("tipsList").innerHTML = DATA.tips
      .map(
        (tip) => `
      <div class="tip-item">
        <span class="tip-emoji" aria-hidden="true">${tip.emoji}</span>
        <div>
          <strong>${loc(tip.title)}</strong>
          <p>${loc(tip.desc)}</p>
        </div>
      </div>`
      )
      .join("");
  }

  function renderGalleryFilters() {
    const wrap = document.getElementById("galleryFilters");
    wrap.innerHTML = DATA.galleryFilters
      .map(
        (f) => `<button class="pill-btn ${state.galCat === f.id ? "active" : ""}" data-gcat="${f.id}">${loc(f)}</button>`
      )
      .join("");
    wrap.querySelectorAll("button").forEach((btn) => {
      btn.onclick = () => {
        state.galCat = btn.dataset.gcat;
        renderGalleryFilters();
        renderGallery();
      };
    });
  }

  function renderGallery() {
    const items = DATA.gallery.filter((g) => state.galCat === "all" || g.cat === state.galCat);
    state.lbItems = items;
    const grid = document.getElementById("galleryGrid");
    grid.innerHTML = items
      .map(
        (g, idx) => `
      <div class="gallery-tile ${g.wide && state.galCat === "all" ? "wide" : ""}" data-idx="${idx}">
        <img src="${g.src}" alt="${loc(g.cap)}" loading="lazy" />
        <div class="gallery-cap">${loc(g.cap)}</div>
      </div>`
      )
      .join("");
    grid.querySelectorAll(".gallery-tile").forEach((tile) => {
      tile.onclick = () => openLightbox(Number(tile.dataset.idx));
    });
  }

  function renderReviews() {
    document.getElementById("reviewDist").innerHTML = DATA.reviewDist
      .map(
        (d) => `
      <div class="dist-row">
        <span>${d.star}★</span>
        <div class="dist-track"><div class="dist-fill" style="width:${d.pct}%"></div></div>
        <span style="text-align:end;">${d.pct}%</span>
      </div>`
      )
      .join("");

    const topicsWrap = document.getElementById("reviewTopics");
    topicsWrap.innerHTML = DATA.reviewTopics
      .map(
        (tp) => `<button class="pill-btn ${state.revTopic === tp.id ? "active" : ""}" data-topic="${tp.id}">${loc(tp)}</button>`
      )
      .join("");
    topicsWrap.querySelectorAll("button").forEach((btn) => {
      btn.onclick = () => {
        state.revTopic = btn.dataset.topic;
        renderReviews();
      };
    });

    const filtered = DATA.reviews.filter(
      (r) => state.revTopic === "all" || r.topics.includes(state.revTopic)
    );
    document.getElementById("reviewList").innerHTML = filtered
      .map(
        (r) => `
      <article class="review-card">
        <div class="review-head">
          <div>
            <div class="reviewer-name">${r.author}</div>
            <div class="reviewer-meta">${r.meta}</div>
          </div>
          <div class="stars">${"★".repeat(r.stars)}${"☆".repeat(5 - r.stars)}</div>
        </div>
        <p class="review-text">${r.text}</p>
        <div class="owner-reply">
          <strong>Reply from Caffe Gigi</strong>
          ${r.reply}
        </div>
      </article>`
      )
      .join("");
  }

  // Cart & Order Bag
  function saveCart() {
    localStorage.setItem("gigi_cart", JSON.stringify(state.cart));
  }

  function addToCart(entry) {
    const existing = state.cart.find((i) => i.id === entry.id && i.note === entry.note);
    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.push({ ...entry, qty: 1 });
    }
    saveCart();
    renderCart();
    showToast(`${t("toast_added")} · ${entry.name}`);
  }

  function renderCart() {
    const count = state.cart.reduce((sum, i) => sum + i.qty, 0);
    document.getElementById("bagCount").textContent = count;

    const list = document.getElementById("cartItems");
    if (!state.cart.length) {
      list.innerHTML = `<div class="cart-empty">${t("drawer_empty")}</div>`;
    } else {
      list.innerHTML = state.cart
        .map(
          (i, idx) => `
        <div class="cart-item">
          <div>
            <strong>${i.name}</strong>
            <small>${i.note || ""}</small>
            <div class="qty-row">
              <button class="qty-btn" data-q="${idx}" data-d="-1">−</button>
              <span>${i.qty}</span>
              <button class="qty-btn" data-q="${idx}" data-d="1">+</button>
            </div>
          </div>
          <div class="cart-price-col">${aud(i.price * i.qty)}</div>
        </div>`
        )
        .join("");

      list.querySelectorAll(".qty-btn").forEach((btn) => {
        btn.onclick = () => {
          const idx = Number(btn.dataset.q);
          const d = Number(btn.dataset.d);
          state.cart[idx].qty += d;
          if (state.cart[idx].qty <= 0) state.cart.splice(idx, 1);
          saveCart();
          renderCart();
        };
      });
    }

    const subtotal = state.cart.reduce((sum, i) => sum + i.price * i.qty, 0);
    const surcharge = subtotal * state.surchargeRate;
    const grand = subtotal + surcharge;
    document.getElementById("subAmt").textContent = aud(subtotal);
    document.getElementById("surAmt").textContent = aud(surcharge);
    document.getElementById("grandAmt").textContent = aud(grand);
  }

  function toggleBag(open) {
    document.getElementById("cartDrawer").classList.toggle("open", open);
    document.getElementById("backdrop").classList.toggle("open", open);
  }

  function openModal(title, html) {
    document.getElementById("modalTitle").textContent = title;
    document.getElementById("modalBody").innerHTML = html;
    document.getElementById("infoModal").classList.add("open");
    document.getElementById("backdrop").classList.add("open");
  }

  function closeOverlays() {
    document.getElementById("cartDrawer").classList.remove("open");
    document.getElementById("infoModal").classList.remove("open");
    document.getElementById("backdrop").classList.remove("open");
  }

  function openLightbox(idx) {
    state.lbIndex = idx;
    const item = state.lbItems[idx];
    if (!item) return;
    document.getElementById("lbImg").src = item.src;
    document.getElementById("lbImg").alt = loc(item.cap);
    document.getElementById("lbCap").textContent = loc(item.cap);
    document.getElementById("lightbox").classList.add("open");
  }

  function shiftLightbox(delta) {
    if (!state.lbItems.length) return;
    state.lbIndex = (state.lbIndex + delta + state.lbItems.length) % state.lbItems.length;
    openLightbox(state.lbIndex);
  }

  // Event bindings
  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.onclick = () => applyLang(btn.dataset.lang);
  });

  document.getElementById("menuToggle").onclick = () => {
    document.getElementById("navLinks").classList.toggle("open");
  };
  document.querySelectorAll(".nav-links a").forEach((a) => {
    a.onclick = () => document.getElementById("navLinks").classList.remove("open");
  });

  document.getElementById("menuSearch").addEventListener("input", (e) => {
    state.search = e.target.value;
    renderMenu();
  });

  document.getElementById("cupNameInput").addEventListener("input", (e) => {
    state.builder.cupName = e.target.value.trim();
    renderBuilder();
  });

  document.getElementById("addCustomDrinkBtn").onclick = () => {
    const base = DATA.builderBases.find((b) => b.id === state.builder.base);
    const milk = DATA.builderMilks.find((m) => m.id === state.builder.milk);
    const extra = DATA.builderExtras.find((e) => e.id === state.builder.extra);
    const total = base.price + milk.add + extra.add;
    const note = `${loc(milk.label)} · ${loc(extra.label)}${state.builder.cupName ? ` · "${state.builder.cupName}"` : ""}`;
    addToCart({ id: `custom-${base.id}-${milk.id}-${extra.id}`, name: loc(base.label), note, price: total });
  };

  document.getElementById("openBagBtn").onclick = () => toggleBag(true);
  document.getElementById("closeBagBtn").onclick = closeOverlays;
  document.getElementById("closeModalBtn").onclick = closeOverlays;
  document.getElementById("backdrop").onclick = closeOverlays;

  document.querySelectorAll(".sur-btn").forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll(".sur-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.surchargeRate = parseFloat(btn.dataset.rate);
      renderCart();
    };
  });

  document.getElementById("checkoutBtn").onclick = () => {
    if (!state.cart.length) {
      showToast(t("drawer_empty"));
      return;
    }
    const subtotal = state.cart.reduce((s, i) => s + i.price * i.qty, 0);
    const total = subtotal * (1 + state.surchargeRate);
    const code = `GIGI-${Math.floor(1000 + Math.random() * 9000)}`;
    state.cart = [];
    saveCart();
    renderCart();
    toggleBag(false);
    openModal(
      t("modal_order_t"),
      `<p style="margin-bottom:14px;">${t("order_msg")}</p>
       <div style="background:var(--bg-blush);border:1.5px dashed var(--pink-deep);padding:16px;border-radius:12px;text-align:center;margin-bottom:14px;">
         <div style="font-size:0.76rem;color:var(--pink-deep);font-weight:700;">KIOSK 1 PICKUP CODE</div>
         <div style="font-size:1.9rem;font-family:var(--font-serif);color:var(--bg-navy);font-weight:700;">${code}</div>
         <div style="font-size:0.86rem;color:var(--ink-soft);">Pay at counter: <strong>${aud(total)}</strong></div>
       </div>
       <p style="font-size:0.8rem;color:var(--ink-muted);">Note: Interactive preview checkout. Connect Square / Stripe / Lightspeed POS for live online payments.</p>`
    );
  };

  document.getElementById("copyAddrBtn").onclick = async () => {
    const addr = "Kiosk 1/14 Circular Quay E, Sydney NSW 2000, Australia";
    try {
      await navigator.clipboard.writeText(addr);
    } catch {}
    showToast(t("toast_copied"));
  };

  document.getElementById("openPolicyBtn").onclick = () => {
    openModal(
      t("modal_info_t"),
      `<ul style="padding-inline-start:18px;display:grid;gap:10px;">
        <li><strong>Walk-ins only:</strong> No reservations needed — every table is outdoors on East Circular Quay.</li>
        <li><strong>Transparent surcharges:</strong> 10% applies on Saturdays &amp; Sundays; 15% on NSW public holidays.</li>
        <li><strong>Tips always optional:</strong> No gratuity is added to bills automatically.</li>
        <li><strong>Weather permitting:</strong> Heavy rain or storms may temporarily adjust opening hours.</li>
        <li><strong>Dietary notes:</strong> Vegetarian (V), Gluten-Free (GF), and Dairy-Free (DF) options are marked clearly; alternative milks +$1.</li>
      </ul>`
    );
  };

  document.getElementById("newsletterForm").addEventListener("submit", (e) => {
    e.preventDefault();
    e.target.reset();
    showToast(t("toast_news"));
  });

  document.getElementById("lbClose").onclick = () => document.getElementById("lightbox").classList.remove("open");
  document.getElementById("lbPrev").onclick = () => shiftLightbox(-1);
  document.getElementById("lbNext").onclick = () => shiftLightbox(1);
  document.getElementById("lightbox").addEventListener("click", (e) => {
    if (e.target.id === "lightbox") document.getElementById("lightbox").classList.remove("open");
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeOverlays();
      document.getElementById("lightbox").classList.remove("open");
    } else if (document.getElementById("lightbox").classList.contains("open")) {
      if (e.key === "ArrowRight") shiftLightbox(1);
      if (e.key === "ArrowLeft") shiftLightbox(-1);
    }
  });

  window.addEventListener("scroll", () => {
    document.getElementById("siteHeader").classList.toggle("scrolled", window.scrollY > 20);
  });

  applyLang(state.lang);
  setInterval(updateSydneyClock, 30000);
})();
