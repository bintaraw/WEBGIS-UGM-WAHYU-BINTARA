/* =========================================================
   app.js – Memuat Web Scene ArcGIS Online, membuat SceneView,
   memasang widget, popup seragam, pencarian, dan klik gedung
   ========================================================= */
require([
  "esri/config",
  "esri/WebScene",
  "esri/views/SceneView",
  "esri/core/reactiveUtils",
  "esri/widgets/Search",
  "esri/widgets/Search/LayerSearchSource",
  "esri/widgets/LayerList",
  "esri/widgets/Legend",
  "esri/widgets/BasemapToggle",
  "esri/widgets/Home",
  "esri/widgets/Expand",
  "esri/widgets/Daylight",
  "esri/widgets/Fullscreen",
  "esri/widgets/DirectLineMeasurement3D"
], function (
  esriConfig, WebScene, SceneView, reactiveUtils,
  Search, LayerSearchSource, LayerList, Legend, BasemapToggle, Home, Expand,
  Daylight, Fullscreen, DirectLineMeasurement3D
) {
  const CFG = window.APP_CONFIG;
  UI.bindStaticUI();

  // 1. Arahkan ke portal organisasi
  esriConfig.portalUrl = CFG.portalUrl;

  // 2. Muat Web Scene berdasarkan Item ID
  const scene = new WebScene({
    portalItem: { id: CFG.webSceneId, portal: { url: CFG.portalUrl } }
  });

  // 3. Buat tampilan 3D
  const view = new SceneView({
    container: "viewDiv",
    map: scene,
    qualityProfile: "high",
    environment: {
      lighting: { type: "sun", directShadowsEnabled: true },
      atmosphereEnabled: true,
      weather: { type: "sunny", cloudCover: 0.15 }
    },
    popup: {
      dockEnabled: true,
      dockOptions: { buttonEnabled: true, breakpoint: false, position: "top-right" }
    }
  });

  view.when(onViewReady, (err) => {
    console.error(err);
    UI.showError(
      "Pastikan Web Scene sudah dibagikan ke <b>Everyone (Publik)</b> " +
      "beserta semua layernya, dan Item ID di <code>js/config.js</code> sudah benar.<br><small>" +
      (err && err.message ? err.message : err) + "</small>"
    );
  });

  async function onViewReady() {
    if (!scene.initialViewProperties || !scene.initialViewProperties.viewpoint) {
      view.camera = CFG.initialCamera;
    }
    addWidgets();
    UI.hideLoader();

    if (scene.portalItem && scene.portalItem.title) {
      document.title = scene.portalItem.title + " | Wahyu Bintara (NIT 24335298)";
    }

    await scene.loadAll().catch(console.warn);
    const found = await findBuildingLayer();
    if (!found) {
      document.getElementById("building-list").innerHTML =
        '<li class="building-list__empty">Layer gedung tidak ditemukan. Atur <code>buildingLayerTitle</code> di config.js</li>';
      return;
    }
    const { layer, fields } = found;
    ensurePopup(layer, fields);
    addLayerSearchSource(layer, fields);

    const queryLayer = layer.type === "scene" && layer.associatedLayer ? layer.associatedLayer : layer;
    const q = queryLayer.createQuery();
    q.where = "1=1";
    q.outFields = ["*"];
    q.returnGeometry = true;
    q.outSpatialReference = { wkid: 4326 };
    try {
      const res = await queryLayer.queryFeatures(q);
      UI.init(view, layer, res.features, fields);
    } catch (e) {
      console.error("Query gagal:", e);
    }
  }

  /* ---------- Menemukan layer gedung ---------- */
  function matchField(layerFields, candidates) {
    const lower = layerFields.map((f) => f.name.toLowerCase());
    for (const c of candidates) {
      const i = lower.indexOf(c.toLowerCase());
      if (i > -1) return layerFields[i].name;
    }
    for (const c of candidates) {
      const i = lower.findIndex((n) => n.includes(c.toLowerCase()));
      if (i > -1) return layerFields[i].name;
    }
    return null;
  }

  async function findBuildingLayer() {
    const layers = scene.allLayers.filter((l) => ["feature", "scene"].includes(l.type)).toArray();
    const ordered = CFG.buildingLayerTitle
      ? layers.filter((l) => l.title === CFG.buildingLayerTitle).concat(layers)
      : layers;
    for (const layer of ordered) {
      try { await layer.load(); } catch (e) { continue; }
      if (!layer.fields) continue;
      const name = matchField(layer.fields, CFG.fields.name);
      if (!name) continue;
      return {
        layer,
        fields: {
          name,
          building: matchField(layer.fields, CFG.fields.building),
          lantai: matchField(layer.fields, CFG.fields.lantai),
          tinggi: matchField(layer.fields, CFG.fields.tinggi),
          oid: layer.objectIdField || (layer.associatedLayer && layer.associatedLayer.objectIdField) || "OBJECTID"
        }
      };
    }
    return null;
  }

  /* ---------- Popup Seragam (name, building, Lantai, Tinggi) ---------- */
  function ensurePopup(layer, f) {
    const fieldInfos = [{ fieldName: f.name, label: "name" }];
    if (f.building) fieldInfos.push({ fieldName: f.building, label: "building" });
    if (f.lantai) fieldInfos.push({ fieldName: f.lantai, label: "Lantai", format: { places: 2, digitSeparator: true } });
    if (f.tinggi) fieldInfos.push({ fieldName: f.tinggi, label: "Tinggi", format: { places: 0, digitSeparator: true } });

    layer.popupEnabled = true;
    layer.popupTemplate = {
      title: `GEDUNG_UGM_WAHYU BINTARA: {${f.name}}`,
      content: [{ type: "fields", fieldInfos }]
    };
  }

  /* ---------- Widget ---------- */
  let searchWidget;

  function addWidgets() {
    searchWidget = new Search({
      view,
      includeDefaultSources: true,
      allPlaceholder: "Cari gedung atau alamat…",
      popupEnabled: true
    });
    view.ui.add(searchWidget, { position: "top-right", index: 0 });

    view.ui.add(new Home({ view }), "top-left");
    view.ui.add(new Fullscreen({ view, element: document.body }), "top-left");

    view.ui.add(new Expand({
      view, expandTooltip: "Daftar Layer", group: "tools",
      content: new LayerList({ view, listItemCreatedFunction: (e) => {
        if (e.item.layer.type !== "group") e.item.panel = { content: "legend", open: false };
      } })
    }), "top-right");

    view.ui.add(new Expand({
      view, expandTooltip: "Legenda", group: "tools",
      content: new Legend({ view })
    }), "top-right");

    view.ui.add(new Expand({
      view, expandTooltip: "Simulasi Cahaya & Bayangan", group: "tools",
      content: new Daylight({ view })
    }), "top-right");

    view.ui.add(new Expand({
      view, expandTooltip: "Ukur Jarak 3D", group: "tools",
      content: new DirectLineMeasurement3D({ view })
    }), "top-right");

    view.ui.add(new BasemapToggle({ view, nextBasemap: CFG.nextBasemap }), "bottom-right");

    view.on("pointer-move", (evt) => {
      const p = view.toMap({ x: evt.x, y: evt.y });
      UI.updateCoords(p, view.camera);
    });
    reactiveUtils.watch(() => view.camera, (cam) => {
      if (cam) UI.updateCoords(view.center, cam);
    });

    view.on("click", async (evt) => {
      const st = UI.state;
      if (!st.layer) return;
      const hit = await view.hitTest(evt, { include: [st.layer] });
      const g = hit.results.length && hit.results[0].graphic;
      if (!g) { UI.clearSelection(); return; }
      const oid = g.attributes && g.attributes[st.fields.oid];
      const f = UI.findByOid(oid);
      if (f) UI.select(f, false);
    });

    view.on("drag", () => { UI.stopTour(); UI.stopAutoSpin(); });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        UI.stopTour();
        UI.stopAutoSpin();
        UI.clearSelection();
        view.closePopup && view.closePopup();
      }
    });
  }

  function addLayerSearchSource(layer, f) {
    const src = new LayerSearchSource({
      layer: layer.type === "scene" && layer.associatedLayer ? layer.associatedLayer : layer,
      searchFields: [f.name],
      displayField: f.name,
      exactMatch: false,
      outFields: ["*"],
      name: "Gedung UGM",
      placeholder: "contoh: Gedung Pusat",
      maxSuggestions: 8,
      suggestionsEnabled: true,
      minSuggestCharacters: 2,
      zoomScale: 1500
    });
    searchWidget.sources.add(src, 0);
    searchWidget.activeSourceIndex = -1;
    searchWidget.on("select-result", (e) => {
      const oid = e.result.feature && e.result.feature.attributes[f.oid];
      const feat = UI.findByOid(oid);
      if (feat) UI.select(feat, false);
    });
  }
});
