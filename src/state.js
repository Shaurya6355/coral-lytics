// Shared mutable app state. One instance, imported by every module that needs
// to read or update it. Keeping this in its own file (rather than inside
// data.js) avoids circular imports between data.js, map.js, global.js,
// region.js and panel.js.
export const state = {
  // data (set once by data.js loadAll)
  D: null,      // {sites:{...}, samples:{...}, sources:[...]}
  R: null,      // regions array
  SRC: null,    // sources.json
  LAND: null,   // land10.json geojson
  SSTA: null,   // region_hispaniola_2005_ssta.json (offline fallback)
  EV: null,     // event_cane_bay_2005.json (offline fallback)
  DT: null,     // details.json
  by: new Map(), // region id -> sample indexes
  regIdx: [],    // region id -> region object

  // map + mode
  map: null,
  ready: false,
  mode: 'global', // 'global' | 'region'

  // region view
  reg: null,
  ym: null,
  win: null,
  showAll: false,
  tempOn: true,
  markers: [],   // ocean labels + cluster DOM markers
  groups: [],    // current month's grouped survey dots

  // event panel
  selSite: null,
  selSid: null,  // Sample ID of the survey in the panel
  selYM: null,  // month the panel is showing
  curList: [],

  // global (landing) view
  gyear: 2016,
  gmk: new Map(), // region id -> homepage bubble {marker, root, inner, removeTimer, textTimer}
  gtimer: null,
  GY: [],
  TOT: {},
};
