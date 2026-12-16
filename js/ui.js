/* =========================================================
   ui.js – Interaksi antarmuka: daftar gedung, filter,
   kartu info (tabel atribut identik dengan popup),
   weather switcher 3D, language switcher (ID/EN), orbit & tur
   ========================================================= */
window.UI = (function () {
  const CFG = window.APP_CONFIG;
  const $ = (id) => document.getElementById(id);

  const I18N = {
    id: {
      appTitle: "WebGIS 3D Gedung UGM",
      appSubtitle: "Sistem Informasi Geografis Bangunan Universitas Gadjah Mada",
      loadingText: "Menyiapkan model 3D kampus Universitas Gadjah Mada…",
      btnList: "Daftar Gedung",
      btnTour: "Tur 3D",
      btnStopTour: "Stop Tur",
      btnAbout: "Tentang",
      sidebarTitle: "Eksplorasi Gedung",
      sidebarCaption: "Pilih bangunan untuk navigasi 3D",
      searchPlaceholder: "Cari nama gedung UGM…",
      filterLabel: "Filter Lantai",
      optAll: "Semua Lantai",
      opt1: "1 Lantai",
      opt2: "2 Lantai",
      opt34: "3–4 Lantai",
      opt5: "≥ 5 Lantai",
      statTotal: "Total Gedung",
      statHeight: "Tertinggi (m)",
      statAvg: "Rata-rata Lt",
      loadingList: "Memuat data gedung…",
      emptyList: "Gedung tidak ditemukan",
      weatherLabel: "Cuaca",
      wSunny: "Cerah",
      wCloudy: "Berawan",
      wRainy: "Hujan",
      wFoggy: "Kabut",
      wNight: "Malam",
      btnReset: "Reset Kamera",
      btnMode2D: "Mode 2D Atas",
      btnMode3D: "Mode 3D Miring",
      btnSpin: "Rotasi Kampus",
      btnZoom: "Fokus Dekat",
      btnOrbit: "Orbit 360°",
      btnStop: "■ Berhenti",
      devBadge: "Identitas Pengembang",
      aboutDesc: "WebGIS Gedung UGM adalah sistem informasi geografis berbasis web 3D interaktif yang menyajikan visualisasi model bangunan dan basis data spasial di lingkungan kampus Universitas Gadjah Mada.",
      guideTitle: "Panduan Navigasi Interaktif",
      guide1: "<strong>Klik kiri + geser</strong>: Menggeser (pan) area peta kampus.",
      guide2: "<strong>Klik kanan + geser</strong>: Memutar (rotate) dan memiringkan (tilt) sudut pandang 3D.",
      guide3: "<strong>Scroll mouse</strong>: Memperbesar atau memperkecil tampilan bangunan.",
      guide4: "<strong>Klik objek gedung</strong>: Menampilkan atribut <code>name</code>, <code>building</code>, <code>Lantai</code>, dan <code>Tinggi</code>.",
      guide5: "<strong>Ganti Cuaca &amp; Bahasa</strong>: Ubah cuaca 3D (Cerah, Berawan, Hujan, Kabut, Malam) dan bahasa (ID/EN)."
    },
    en: {
      appTitle: "UGM 3D Buildings WebGIS",
      appSubtitle: "3D Campus Building Geographic Information System – Universitas Gadjah Mada",
      loadingText: "Preparing 3D campus model of Universitas Gadjah Mada…",
      btnList: "Buildings",
      btnTour: "3D Tour",
      btnStopTour: "Stop Tour",
      btnAbout: "About",
      sidebarTitle: "Explore Buildings",
      sidebarCaption: "Select a building for 3D navigation",
      searchPlaceholder: "Search UGM building name…",
      filterLabel: "Floor Filter",
      optAll: "All Floors",
      opt1: "1 Floor",
      opt2: "2 Floors",
      opt34: "3–4 Floors",
      opt5: "≥ 5 Floors",
      statTotal: "Buildings",
      statHeight: "Tallest (m)",
      statAvg: "Avg Floors",
      loadingList: "Loading building data…",
      emptyList: "No buildings found",
      weatherLabel: "Weather",
      wSunny: "Sunny",
      wCloudy: "Cloudy",
      wRainy: "Rainy",
      wFoggy: "Foggy",
      wNight: "Night",
      btnReset: "Reset View",
      btnMode2D: "2D Top View",
      btnMode3D: "3D Tilt View",
      btnSpin: "Auto Spin",
      btnZoom: "Zoom Close",
      btnOrbit: "360° Orbit",
      btnStop: "■ Stop",
      devBadge: "Developer Identity",
      aboutDesc: "UGM 3D Buildings WebGIS is an interactive 3D web geographic information system presenting building models and spatial attribute databases across Universitas Gadjah Mada campus.",
      guideTitle: "Interactive Navigation Guide",
      guide1: "<strong>Left click + drag</strong>: Pan across the campus map.",
      guide2: "<strong>Right click + drag</strong>: Rotate and tilt the 3D camera angle.",
      guide3: "<strong>Mouse scroll</strong>: Zoom in or out on buildings.",
      guide4: "<strong>Click any building</strong>: Display <code>name</code>, <code>building</code>, <code>Lantai</code>, and <code>Tinggi</code> attributes.",
      guide5: "<strong>Weather &amp; Language Switcher</strong>: Switch 3D weather (Sunny, Cloudy, Rainy, Foggy, Night) and language (ID/EN)."
    }
  };

  const state = {
    view: null,
    layer: null,
    layerView: null,
    fields: {},
    features: [],
    filtered: [],
    selected: null,
    highlight: null,
    tourAbort: null,
    is2DMode: false,
    spinTimer: null,
    lang: "id",
    weather: "sunny"
  };

  /* ---------- Utilitas ---------- */
  function attr(f, key) {
    const field = state.fields[key];
    return field ? f.attributes[field] : null;
  }
  function featureName(f) {
    return attr(f, "name") || (state.lang === "en" ? "Unnamed Building" : "Gedung tanpa nama");
  }
  function getCenter(f) {
    const g = f.geometry;
    if (!g) return null;
    if (g.type === "point") return g;
    return g.centroid || (g.extent && g.extent.center) || g;
  }
  function fmtNumber(v, decimals = 2) {
    if (v === null || v === undefined || v === "") return "–";
    const num = Number(v);
    if (isNaN(num)) return String(v);
    return num.toLocaleString("id-ID", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }
  function fmtInt(v) {
    if (v === null || v === undefined || v === "") return "–";
    const num = Number(v);
    if (isNaN(num)) return String(v);
    return num.toLocaleString("id-ID", { maximumFractionDigits: 1 });
  }
  const sleep = (ms, signal) =>
    new Promise((resolve, reject) => {
      const t = setTimeout(resolve, ms);
      signal && signal.addEventListener("abort", () => { clearTimeout(t); reject(new DOMException("Aborted", "AbortError")); });
    });

  /* ---------- Language Switcher ---------- */
  function setLanguage(lang) {
    state.lang = I18N[lang] ? lang : "id";
    localStorage.setItem("ugm3d-lang", state.lang);
    document.documentElement.lang = state.lang;

    document.querySelectorAll(".lang-switch__btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.lang === state.lang);
    });

    const dict = I18N[state.lang];
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.dataset.i18n;
      if (dict[key]) el.innerHTML = dict[key];
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.dataset.i18nPlaceholder;
      if (dict[key]) el.placeholder = dict[key];
    });

    if ($("tilt-label")) {
      $("tilt-label").textContent = state.is2DMode ? dict.btnMode3D : dict.btnMode2D;
    }
    if (state.features.length) renderList();
  }

  /* ---------- Weather Switcher 3D (ArcGIS SceneView Environment) ---------- */
  function setWeather(mode) {
    state.weather = mode;
    document.querySelectorAll(".w-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.weather === mode);
    });
    if (!state.view) return;

    const env = state.view.environment;
    if (!env) return;

    // Reset ke siang hari kecuali mode night
    if (mode === "night") {
      env.lighting = {
        type: "sun",
        date: new Date("2026-06-15T14:30:00Z"), // 21:30 WIB
        directShadowsEnabled: false
      };
      env.weather = { type: "sunny", cloudCover: 0.15 };
      if (!document.body.classList.contains("dark")) toggleTheme();
      return;
    } else {
      env.lighting = {
        type: "sun",
        date: new Date("2026-06-15T03:00:00Z"), // 10:00 WIB cerah pagi
        directShadowsEnabled: true
      };
    }

    if (mode === "sunny") {
      env.weather = { type: "sunny", cloudCover: 0.15 };
    } else if (mode === "cloudy") {
      env.weather = { type: "cloudy", cloudCover: 0.75 };
    } else if (mode === "rainy") {
      env.weather = { type: "rainy", cloudCover: 0.88, precipitation: 0.75 };
    } else if (mode === "foggy") {
      env.weather = { type: "foggy", fogStrength: 0.65 };
    }
  }

  /* ---------- Inisialisasi ---------- */
  async function init(view, layer, features, fields) {
    state.view = view;
    state.layer = layer;
    state.fields = fields;
    state.features = features.sort((a, b) => featureName(a).localeCompare(featureName(b), "id"));
    state.filtered = state.features;
    try { state.layerView = await view.whenLayerView(layer); } catch (e) { console.warn(e); }

    $("filter-input").addEventListener("input", applyFilter);
    $("filter-lantai").addEventListener("change", applyFilter);
    $("info-zoom").addEventListener("click", () => state.selected && flyTo(state.selected, true));
    $("info-orbit").addEventListener("click", () => state.selected && orbit(state.selected));
    $("tour-stop").addEventListener("click", stopTour);
    $("btn-tour").addEventListener("click", () => (state.tourAbort ? stopTour() : startTour()));

    // Floating camera controls
    const btnReset = $("btn-reset-view");
    if (btnReset) {
      btnReset.addEventListener("click", () => {
        stopTour();
        stopAutoSpin();
        const initVp = view.map.initialViewProperties && view.map.initialViewProperties.viewpoint;
        view.goTo(initVp || CFG.initialCamera, { duration: 1500, easing: "in-out-cubic" });
      });
    }

    const btnTilt = $("btn-tilt-toggle");
    if (btnTilt) {
      btnTilt.addEventListener("click", () => {
        state.is2DMode = !state.is2DMode;
        const targetTilt = state.is2DMode ? 0 : 62;
        const dict = I18N[state.lang];
        $("tilt-label").textContent = state.is2DMode ? dict.btnMode3D : dict.btnMode2D;
        view.goTo({ tilt: targetTilt }, { duration: 1000, easing: "in-out-cubic" });
      });
    }

    const btnSpin = $("btn-auto-spin");
    if (btnSpin) {
      btnSpin.addEventListener("click", () => {
        if (state.spinTimer) stopAutoSpin();
        else startAutoSpin();
      });
    }

    setWeather(state.weather);
    renderStats(state.features);
    renderList();
  }

  function startAutoSpin() {
    stopTour();
    const btn = $("btn-auto-spin");
    if (btn) btn.classList.add("active");
    state.spinTimer = setInterval(() => {
      if (!state.view || state.view.interacting) return;
      const cam = state.view.camera.clone();
      cam.heading = (cam.heading + 0.35) % 360;
      state.view.camera = cam;
    }, 30);
  }

  function stopAutoSpin() {
    if (state.spinTimer) {
      clearInterval(state.spinTimer);
      state.spinTimer = null;
    }
    const btn = $("btn-auto-spin");
    if (btn) btn.classList.remove("active");
  }

  function bindStaticUI() {
    $("btn-list").addEventListener("click", () => $("sidebar").classList.toggle("collapsed"));
    $("btn-close-list").addEventListener("click", () => $("sidebar").classList.add("collapsed"));
    $("btn-about").addEventListener("click", () => $("modal-about").classList.remove("hidden"));
    $("btn-profile-pill")?.addEventListener("click", () => $("modal-about").classList.remove("hidden"));
    $("sidebar-footer-profile")?.addEventListener("click", () => $("modal-about").classList.remove("hidden"));

    document.querySelectorAll("[data-close]").forEach((b) =>
      b.addEventListener("click", () => $(b.dataset.close).classList.add("hidden")));
    $("modal-about").addEventListener("click", (e) => { if (e.target.id === "modal-about") e.target.classList.add("hidden"); });
    $("info-close").addEventListener("click", clearSelection);
    $("btn-theme").addEventListener("click", toggleTheme);

    // Weather switcher listeners
    document.querySelectorAll(".w-btn").forEach((btn) => {
      btn.addEventListener("click", () => setWeather(btn.dataset.weather));
    });

    // Language switcher listeners
    document.querySelectorAll(".lang-switch__btn").forEach((btn) => {
      btn.addEventListener("click", () => setLanguage(btn.dataset.lang));
    });

    const savedLang = localStorage.getItem("ugm3d-lang");
    if (savedLang) setLanguage(savedLang);

    if (localStorage.getItem("ugm3d-theme") === "dark") toggleTheme();
    if (window.innerWidth < 820) $("sidebar").classList.add("collapsed");
  }

  /* ---------- Statistik ---------- */
  function renderStats(list) {
    $("stat-total").textContent = list.length;
    const tinggi = list.map((f) => Number(attr(f, "tinggi"))).filter((v) => !isNaN(v) && v > 0);
    const lantai = list.map((f) => Number(attr(f, "lantai"))).filter((v) => !isNaN(v) && v > 0);
    $("stat-tinggi").textContent = tinggi.length ? fmtInt(Math.max(...tinggi)) : "–";
    $("stat-rata").textContent = lantai.length ? fmtInt(lantai.reduce((a, b) => a + b, 0) / lantai.length) : "–";
  }

  /* ---------- Daftar & filter ---------- */
  function applyFilter() {
    const q = $("filter-input").value.trim().toLowerCase();
    const lv = $("filter-lantai").value;
    state.filtered = state.features.filter((f) => {
      const okName = !q || featureName(f).toLowerCase().includes(q);
      const n = Number(attr(f, "lantai"));
      let okLantai = true;
      if (lv === "1") okLantai = n === 1;
      else if (lv === "2") okLantai = n === 2;
      else if (lv === "3-4") okLantai = n >= 3 && n <= 4;
      else if (lv === "5") okLantai = n >= 5;
      return okName && okLantai;
    });
    renderStats(state.filtered);
    renderList();
    applyLayerFilter();
  }

  function applyLayerFilter() {
    if (!state.layerView || !("filter" in state.layerView)) return;
    const all = state.filtered.length === state.features.length;
    state.layerView.filter = all ? null : {
      objectIds: state.filtered.map((f) => f.attributes[state.fields.oid])
    };
  }

  function renderList() {
    const ul = $("building-list");
    ul.innerHTML = "";
    if (!state.filtered.length) {
      ul.innerHTML = `<li class="building-list__empty">${I18N[state.lang].emptyList}</li>`;
      return;
    }
    const frag = document.createDocumentFragment();
    state.filtered.forEach((f) => {
      const li = document.createElement("li");
      const oid = f.attributes[state.fields.oid];
      li.dataset.oid = oid;
      const nameSpan = document.createElement("span");
      nameSpan.textContent = featureName(f);
      const badge = document.createElement("span");
      badge.className = "badge";
      const n = attr(f, "lantai");
      badge.textContent = n ? `${n} lt` : fmtInt(attr(f, "tinggi")) + " m";
      li.append(nameSpan, badge);
      li.addEventListener("click", () => select(f, true));
      if (state.selected && state.selected.attributes[state.fields.oid] === oid) li.classList.add("active");
      frag.appendChild(li);
    });
    ul.appendChild(frag);
  }

  /* ---------- Seleksi gedung ---------- */
  function findByOid(oid) {
    return state.features.find((f) => f.attributes[state.fields.oid] === oid);
  }

  function select(feature, fly) {
    if (!feature) return;
    stopAutoSpin();
    state.selected = feature;
    const oid = feature.attributes[state.fields.oid];

    if (state.highlight) state.highlight.remove();
    if (state.layerView) state.highlight = state.layerView.highlight(oid);

    document.querySelectorAll("#building-list li").forEach((li) =>
      li.classList.toggle("active", String(li.dataset.oid) === String(oid)));
    const active = document.querySelector("#building-list li.active");
    active && active.scrollIntoView({ block: "nearest", behavior: "smooth" });

    showInfo(feature);
    if (fly) flyTo(feature);
    if (window.innerWidth < 820) $("sidebar").classList.add("collapsed");
  }

  function clearSelection() {
    state.selected = null;
    if (state.highlight) { state.highlight.remove(); state.highlight = null; }
    $("info-card").classList.add("hidden");
    document.querySelectorAll("#building-list li.active").forEach((li) => li.classList.remove("active"));
  }

  /* ---------- Kartu Info (Disamakan persis seperti popup layer: name, building, Lantai, Tinggi) ---------- */
  function showInfo(f) {
    const nama = featureName(f);
    $("info-title").textContent = nama;
    const tbody = $("info-tbody");
    tbody.innerHTML = "";

    // Ambil nilai atribut utama sesuai gambar 3
    const bldgVal = attr(f, "building") || f.attributes["building"] || f.attributes["BUILDING"] || "–";
    const lantaiVal = attr(f, "lantai");
    const tinggiVal = attr(f, "tinggi");

    const rows = [
      ["name", nama],
      ["building", String(bldgVal)],
      ["Lantai", lantaiVal !== null && lantaiVal !== undefined ? fmtNumber(lantaiVal, 2) : "–"],
      ["Tinggi", tinggiVal !== null && tinggiVal !== undefined ? fmtInt(tinggiVal) : "–"]
    ];

    rows.forEach(([k, v]) => {
      const tr = document.createElement("tr");
      const tdKey = document.createElement("td");
      tdKey.className = "attr-key";
      tdKey.textContent = k;
      const tdVal = document.createElement("td");
      tdVal.className = "attr-val";
      tdVal.textContent = v;
      tr.append(tdKey, tdVal);
      tbody.appendChild(tr);
    });

    $("info-card").classList.remove("hidden");
  }

  /* ---------- Kamera ---------- */
  function flyTo(f, close, options) {
    const center = getCenter(f);
    if (!center) return Promise.resolve();
    const h = Number(attr(f, "tinggi")) || 10;
    return state.view.goTo(
      {
        target: f.geometry || center,
        tilt: 65,
        heading: state.view.camera.heading,
        zoom: close ? 19 : 18
      },
      Object.assign({ duration: 2000, easing: "in-out-cubic" }, options)
    ).catch((e) => { if (e.name !== "AbortError") console.warn(e); })
     .then(() => h);
  }

  async function orbit(f, signal) {
    stopAutoSpin();
    const center = getCenter(f);
    if (!center) return;
    let heading = state.view.camera.heading;
    for (let i = 0; i < 4; i++) {
      heading = (heading + 90) % 360;
      await state.view.goTo(
        { target: center, heading, tilt: 65, zoom: 19 },
        { duration: 2200, easing: "linear", signal }
      );
    }
  }

  /* ---------- Tur 3D otomatis ---------- */
  async function startTour() {
    stopAutoSpin();
    const stops = state.features
      .filter((f) => !isNaN(Number(attr(f, "tinggi"))))
      .sort((a, b) => Number(attr(b, "tinggi")) - Number(attr(a, "tinggi")))
      .slice(0, CFG.tour.stops);
    if (!stops.length) return;

    const ctrl = new AbortController();
    state.tourAbort = ctrl;
    $("tour-bar").classList.remove("hidden");
    $("btn-tour").innerHTML = `■ <span>${I18N[state.lang].btnStopTour}</span>`;

    try {
      for (let i = 0; i < stops.length; i++) {
        const f = stops[i];
        $("tour-label").textContent = `${i + 1}/${stops.length} · ${featureName(f)}`;
        $("tour-progress").style.width = `${((i + 1) / stops.length) * 100}%`;
        select(f, false);
        await state.view.goTo(
          { target: f.geometry || getCenter(f), tilt: 65, heading: (i * 45) % 360, zoom: 18.5 },
          { duration: CFG.tour.flyDuration, easing: "in-out-cubic", signal: ctrl.signal }
        );
        await sleep(CFG.tour.pause, ctrl.signal);
      }
    } catch (e) {
      if (e.name !== "AbortError") console.warn(e);
    }
    endTour();
  }

  function stopTour() { state.tourAbort && state.tourAbort.abort(); }

  function endTour() {
    state.tourAbort = null;
    $("tour-bar").classList.add("hidden");
    $("btn-tour").innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg><span>${I18N[state.lang].btnTour}</span>`;
  }

  /* ---------- Tema ---------- */
  function toggleTheme() {
    const dark = document.body.classList.toggle("dark");
    $("btn-theme").textContent = dark ? "☀️" : "🌙";
    $("esri-theme").href = $("esri-theme").href.replace(dark ? "/light/" : "/dark/", dark ? "/dark/" : "/light/");
    localStorage.setItem("ugm3d-theme", dark ? "dark" : "light");
  }

  /* ---------- Loader & koordinat ---------- */
  function hideLoader() {
    $("loader").classList.add("fade");
    setTimeout(() => $("loader").classList.add("hidden"), 600);
  }
  function showError(msg) {
    $("loader").classList.remove("fade", "hidden");
    $("loader").querySelector(".loader__ring").classList.add("hidden");
    $("loader").querySelector(".loader__text").innerHTML =
      `<div class="loader__error"><b>Scene gagal dimuat.</b><br>${msg}</div>`;
  }
  function updateCoords(point, camera) {
    const lat = point ? point.latitude.toFixed(5) : "–";
    const lon = point ? point.longitude.toFixed(5) : "–";
    const z = camera ? Math.round(camera.position.z) : "–";
    $("coords").textContent = `Lat ${lat}, Lon ${lon} | Tinggi kamera ${z} m | © Wahyu Bintara (NIT 24335298)`;
  }

  return {
    init, bindStaticUI, select, clearSelection, findByOid,
    hideLoader, showError, updateCoords, stopTour, stopAutoSpin, state
  };
})();
