/* =========================================================
   config.js – Pengaturan Aplikasi WebGIS 3D Gedung UGM
   ========================================================= */
window.APP_CONFIG = {
  // Identitas Pengembang
  author: {
    name: "Wahyu Bintara",
    nit: "24335298",
    institution: "Sekolah Tinggi Pertanahan Nasional (STPN)"
  },

  // Portal ArcGIS Online organisasi
  portalUrl: "https://labsigsipstpn.maps.arcgis.com",

  // Item ID Web Scene "SCENE_3D_WAHYU BINTARA"
  webSceneId: "1398fb8f45654b629a7e9003ec5ed144",

  // Judul layer gedung di Web Scene
  buildingLayerTitle: "",

  // Kandidat nama field
  fields: {
    name:     ["name", "nama", "nama_gedung", "nama_bgn", "namobj"],
    building: ["building", "jenis", "tipe"],
    lantai:   ["lantai", "building_levels", "levels"],
    tinggi:   ["tinggi", "height", "tinggi_m"]
  },

  // Label field (disamakan dengan popup ArcGIS Online)
  fieldLabels: {
    name: "name",
    building: "building",
    lantai: "Lantai",
    tinggi: "Tinggi"
  },

  // Tampilan awal kamera
  initialCamera: {
    position: { longitude: 110.3775, latitude: -7.7850, z: 1200 },
    heading: 0,
    tilt: 60
  },

  // Tur 3D
  tour: { stops: 8, pause: 3500, flyDuration: 3000 },

  // Basemap alternatif
  nextBasemap: "satellite"
};
