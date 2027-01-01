import type { Locale, PageId } from "../types/domain";

export interface Translations {
  nav: Record<PageId, string>;
  common: {
    illustrative: string;
    illustrativeMode: string;
    noFrontendScience: string;
    defaultHonestyMsg: string;
    backendOffline: string;
    backendNotConnected: string;
    comingNextPhase: string;
    inspect: string;
    close: string;
    copyCite: string;
    copied: string;
    all: string;
    filterPlaceholder: string;
    noMatchingRecords: string;
    adjustFilter: string;
  };
  sidebar: {
    pinOpen: string;
    unpinRail: string;
  };
  topbar: {
    scaffold: string;
    exportCsv: string;
    searchPlaceholder: string;
    switchToLight: string;
    switchToDark: string;
    notificationsDisabled: string;
    openSettings: string;
    switchLanguage: string;
  };
  searchModal: {
    title: string;
    subtitle: string;
    placeholder: string;
    empty: string;
    pageBadge: string;
  };
  exportModal: {
    title: string;
    subtitle: string;
    activeRuntime: string;
    ipcReady: string;
    browserPreview: string;
    userSampleTitle: string;
    userSampleDesc: string;
    userSampleBtn: string;
    literatureTitle: string;
    literatureDesc: string;
    literatureBtn: string;
    illustrativeTitle: string;
    illustrativeDesc: string;
    illustrativeBtn: string;
    exporting: string;
  };
  overview: {
    period7d: string;
    period30d: string;
    period90d: string;
    rustOfflineBadge: string;
    runtimeStatusBtn: string;
    recentMaterialsTitle: string;
    recentMaterialsSub: string;
    openMaterialsBtn: string;
    provenanceTitle: string;
    provenanceSub: string;
    browseLiteratureBtn: string;
    ipcTitle: string;
    ipcSub: string;
    inspectDecisionBtn: string;
    lineChartTitle: string;
    lineChartSub: string;
    barChartTitle: string;
    barChartSub: string;
    metricLabels: {
      records: string;
      pathways: string;
      sources: string;
      contracts: string;
    };
  };
  materials: {
    honestyMsg: string;
    tabRegistry: string;
    tabEntry: string;
    tabProfile: string;
    registryTitle: string;
    registrySub: string;
    searchPlaceholder: string;
    colCode: string;
    colSample: string;
    colFeedType: string;
    colStatus: string;
    colOrigin: string;
    assayContractTitle: string;
    assayContractSub: string;
    phase2Target: string;
    detailNotesTitle: string;
    detailLinkedCite: string;
    detailFeedType: string;
    detailSampleDate: string;
    detailMoistureFe: string;
    detailPh: string;
    formTitle: string;
    formSub: string;
    schemaDraft: string;
    sec1: string;
    sec2: string;
    sampleCode: string;
    displayName: string;
    feedType: string;
    originSite: string;
    sampleDate: string;
    provenanceRef: string;
    notes: string;
    notesPlaceholder: string;
    rustValidates: string;
    clearDraft: string;
    inspectIpc: string;
    submitRust: string;
    modalTitle: string;
    modalSub: string;
  };
  decision: {
    honestyMsg: string;
    boundaryTitle: string;
    boundarySub: string;
    notConnected: string;
    executeBtn: string;
    matrixTitle: string;
    matrixSub: string;
    searchPlaceholder: string;
    colCode: string;
    colPathway: string;
    colWeights: string;
    colVerdict: string;
    colContract: string;
    pendingRust: string;
    awaitingInput: string;
    citationsTitle: string;
    citationsSub: string;
    modalSub: string;
    modalFoot: string;
  };
  plant3d: {
    disclaimerTitle: string;
    disclaimerBody: string;
    illustrativeGeometry: string;
    routeSelectorTitle: string;
    routeSelectorSub: string;
    rustSynced: string;
    backendOffline: string;
    syncRust: string;
    syncing: string;
    balanced: string;
    lowQuality: string;
    pauseFlow: string;
    playFlow: string;
    resetCamera: string;
    enable3d: string;
    fallback2d: string;
    hudHint: string;
    conceptualOnly: string;
    measuringScene: string;
    fallbackTitle: string;
    fallbackBodyOn: string;
    fallbackBodyOff: string;
    unitsLabel: string;
    activeIn: string;
    shared: string;
    inputs: string;
    outputs: string;
    opParams: string;
    opParamsNote: string;
    evidenceSource: string;
    routeEvidence: string;
    routeEvidenceSub: string;
    rustSyncLabel: string;
    checkingIpc: string;
  };
  scenarios: {
    honestyMsg: string;
    tabMatrix: string;
    tabEnvelope: string;
    tabStates: string;
    configureBtn: string;
    runSweepBtn: string;
    matrixTitle: string;
    matrixSub: string;
    searchPlaceholder: string;
    colCode: string;
    colScenario: string;
    colSl: string;
    colTemp: string;
    colRun: string;
    boundaryTitle: string;
    boundarySub: string;
    solverEngine: string;
    clientMath: string;
    disabledLabel: string;
    statesTitle: string;
    statesSub: string;
    emptyTitle: string;
    emptyDesc: string;
    loadingLabel: string;
    errorTitle: string;
    errorDesc: string;
  };
  literature: {
    honestyMsg: string;
    catAll: string;
    catHydro: string;
    catPyro: string;
    catStandards: string;
    catInternal: string;
    importBtn: string;
    searchPlaceholder: string;
    colCode: string;
    colTitle: string;
    colYear: string;
    colCategory: string;
    colStatus: string;
    modalTitleSuffix: string;
    boundModules: string;
    verification: string;
  };
  settings: {
    appearanceTitle: string;
    appearanceSubtitle: string;
    reset: string;
    colorTheme: string;
    dark: string;
    light: string;
    motionPreference: string;
    system: string;
    reduced: string;
    full: string;
    motionActiveReduced: string;
    motionActiveFull: string;
    sidebarBehavior: string;
    sidebarHover: string;
    sidebarExpanded: string;
    sidebarCollapsed: string;
    workspacePrefsTitle: string;
    workspacePrefsSubtitle: string;
    compactTables: string;
    compactTablesDesc: string;
    showIllustrativeBanners: string;
    showIllustrativeBannersDesc: string;
    unitPreset: string;
    unitPresetHint: string;
    interfaceLocale: string;
    interfaceLocaleHint: string;
    runtimeTitle: string;
    runtimeSubtitle: string;
    runtimeEnv: string;
    engineStatus: string;
    colCommand: string;
    colModule: string;
    colResponsibility: string;
    colTarget: string;
  };
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  en: {
    nav: {
      overview: "Overview",
      materials: "Material Analysis",
      decision: "Decision Support",
      plant3d: "3D Plant",
      scenarios: "Scenario Lab",
      literature: "Literature Center",
      settings: "Settings",
    },
    common: {
      illustrative: "illustrative",
      illustrativeMode: "Illustrative mode:",
      noFrontendScience: "No Frontend Science",
      defaultHonestyMsg:
        "Placeholder values shown below are illustrative for layout verification only — never measured or simulated results. All scientific rules and decisions execute in the Rust backend.",
      backendOffline: "Backend Offline",
      backendNotConnected: "Not Connected",
      comingNextPhase: "Coming in next phase",
      inspect: "Inspect",
      close: "Close",
      copyCite: "Copy cite",
      copied: "Copied",
      all: "All",
      filterPlaceholder: "Filter records…",
      noMatchingRecords: "No matching records",
      adjustFilter: "Adjust your search filter or connect the Rust backend to populate entries.",
    },
    sidebar: {
      pinOpen: "Pin open",
      unpinRail: "Unpin rail",
    },
    topbar: {
      scaffold: "Scaffold",
      exportCsv: "Export CSV",
      searchPlaceholder: "Search…",
      switchToLight: "Switch to Light theme",
      switchToDark: "Switch to Dark theme",
      notificationsDisabled: "No live notifications — Rust event bus coming in next phase",
      openSettings: "Workspace Settings",
      switchLanguage: "Switch language to Bahasa Indonesia",
    },
    searchModal: {
      title: "Quick Workspace Jump",
      subtitle: "Navigate pages, illustrative material slots, and citation entries.",
      placeholder: "Search pages, material codes, citations…",
      empty: "No matching workspace entries.",
      pageBadge: "Page",
    },
    exportModal: {
      title: "Export Data as CSV",
      subtitle:
        "Data classes are strictly separated so illustrative placeholders never mix with user samples or literature records.",
      activeRuntime: "Active Runtime",
      ipcReady: "SQLite IPC Ready",
      browserPreview: "Browser Preview",
      userSampleTitle: "User Sample Measurements (user_sample)",
      userSampleDesc:
        "Exports persisted laboratory/plant measurements via Rust command db_export_measurements_csv.",
      userSampleBtn: "Export user_sample CSV",
      literatureTitle: "Literature Records (literature)",
      literatureDesc:
        "Exports persisted literature measurements separately from user samples.",
      literatureBtn: "Export literature CSV",
      illustrativeTitle: "Illustrative Layout Preview (illustrative)",
      illustrativeDesc:
        "Downloads the placeholder material registry with an explicit data_class=illustrative label. Not real measurements.",
      illustrativeBtn: "Download illustrative CSV",
      exporting: "Exporting…",
    },
    overview: {
      period7d: "7 Days",
      period30d: "30 Days",
      period90d: "90 Days",
      rustOfflineBadge: "Rust Backend: Offline (Phase 2+)",
      runtimeStatusBtn: "Runtime Status",
      recentMaterialsTitle: "Recent Material Slots",
      recentMaterialsSub: "Awaiting Rust assay validation",
      openMaterialsBtn: "Open Material Analysis",
      provenanceTitle: "Provenance Sources",
      provenanceSub: "Citation slots linked across modules",
      browseLiteratureBtn: "Browse Literature Center",
      ipcTitle: "Rust IPC Readiness",
      ipcSub: "Planned backend command boundaries",
      inspectDecisionBtn: "Inspect Decision Contracts",
      lineChartTitle: "Process Envelope Index Slot (Illustrative)",
      lineChartSub: "Smooth area spline ready to bind actual Rust time-series output",
      barChartTitle: "Feed Batch Queue Slots (Illustrative)",
      barChartSub: "Placeholder category bars — awaiting backend assay count",
      metricLabels: {
        records: "Material Slots Loaded",
        pathways: "Candidate Pathways",
        sources: "Linked Citations",
        contracts: "IPC Commands Spec'd",
      },
    },
    materials: {
      honestyMsg:
        "Material registry rows and assay chart bars are illustrative layout fixtures. Assay values remain intentionally blank until Rust validate_material_assay executes.",
      tabRegistry: "Material Registry",
      tabEntry: "New Material Entry",
      tabProfile: "Assay Chart Slot",
      registryTitle: "Residue Feed Registry",
      registrySub:
        "Select any row to open the slide-over inspection panel and linked provenance citation.",
      searchPlaceholder: "Search sample code, name, or site…",
      colCode: "Code",
      colSample: "Sample Slot",
      colFeedType: "Feed Type",
      colStatus: "Backend Status",
      colOrigin: "Origin",
      assayContractTitle: "Backend Assay Contract",
      assayContractSub:
        "The frontend chart accepts normalized oxide/element series arrays returned by Rust. It does not normalize, sum, or balance mass in JavaScript.",
      phase2Target: "Integration target: Phase 2",
      detailNotesTitle: "Notes & Backend Status",
      detailLinkedCite: "Linked Provenance Citation",
      detailFeedType: "Feed Type",
      detailSampleDate: "Sample Date",
      detailMoistureFe: "Moisture / Fe₂O₃",
      detailPh: "pH (1:10 slurry)",
      formTitle: "Material Feed Input Draft",
      formSub:
        "Captures raw metadata and unvalidated assay slots. All scientific validation and mass-balance checks execute in the Rust backend.",
      schemaDraft: "Schema Draft v2",
      sec1: "1. Sample Identification",
      sec2: "2. Raw Assay & Physical Slots (Unvalidated by Frontend)",
      sampleCode: "Sample Code",
      displayName: "Display Name",
      feedType: "Feed Type",
      originSite: "Origin Site",
      sampleDate: "Sample Date",
      provenanceRef: "Provenance Reference",
      notes: "Sampling Notes",
      notesPlaceholder:
        "Record chain-of-custody notes, moisture conditioning, or assay lab comments…",
      rustValidates: "Rust validates",
      clearDraft: "Clear Draft",
      inspectIpc: "Inspect IPC Payload",
      submitRust: "Submit to Rust Backend",
      modalTitle: "Serialized Rust IPC Payload",
      modalSub:
        "Preview of unvalidated JSON payload handed to validate_material_assay in Phase 2.",
    },
    decision: {
      honestyMsg:
        "Decision Support contains zero frontend scoring rules, rankings, or feasibility thresholds. All multi-criteria evaluation is reserved for Rust evaluate_decision_matrix.",
      boundaryTitle: "Rust Decision Engine — Phase 3 Boundary",
      boundarySub:
        "Pathway scoring, TRL classification, and trade-off verdicts are strictly disabled in the browser until IPC connects.",
      notConnected: "Not Connected",
      executeBtn: "Execute Evaluation",
      matrixTitle: "Candidate Pathway Matrix",
      matrixSub: "Structural slots for multi-criteria comparison returned by backend",
      searchPlaceholder: "Filter pathway code or class…",
      colCode: "Code",
      colPathway: "Candidate Pathway Slot",
      colWeights: "Criteria Weights",
      colVerdict: "Backend Verdict",
      colContract: "Contract",
      pendingRust: "Pending Rust Engine",
      awaitingInput: "Awaiting Input",
      citationsTitle: "Decision Criteria Citations",
      citationsSub: "Reference slots backing multi-criteria definitions (audit trail)",
      modalSub: "Expected Rust backend IPC specification (no client-side computation).",
      modalFoot:
        "Click-through provenance linking guarantees every industrial decision returned by Rust cites its underlying literature or standard.",
    },
    plant3d: {
      disclaimerTitle:
        "Conceptual 3D Process Layout — Illustrative equipment models, not engineering drawings or a validated process simulation.",
      disclaimerBody:
        "Stream animation illustrates routing only and does not represent kinetics, mass balance, thermodynamics, or predicted Fe recovery.",
      illustrativeGeometry: "Illustrative Geometry",
      routeSelectorTitle: "Shared Plant Route Selection (J1–J5)",
      routeSelectorSub:
        "One unified conceptual plant layout highlights active branch units and material streams for the selected pathway.",
      rustSynced: "Rust Engine Synced",
      backendOffline: "Backend Offline",
      syncRust: "Sync Rust",
      syncing: "Syncing…",
      balanced: "Balanced",
      lowQuality: "Low Quality",
      pauseFlow: "Pause Flow",
      playFlow: "Play Flow",
      resetCamera: "Reset Camera",
      enable3d: "Enable 3D",
      fallback2d: "2D Fallback",
      hudHint: "Drag: Orbit · Scroll: Zoom · Right-drag: Pan",
      conceptualOnly: "Conceptual layout only",
      measuringScene: "Measuring scene…",
      fallbackTitle: "Interactive Unit Selection Remains Fully Usable",
      fallbackBodyOn:
        "The 3D viewport is paused to save GPU/RAM. Select any unit chip below to inspect inputs, outputs, and literature status.",
      fallbackBodyOff:
        "WebGL context is not supported on this device or browser. Use the process unit selector below to inspect the layout.",
      unitsLabel: "Process Units",
      activeIn: "active in",
      shared: "shared",
      inputs: "Conceptual Inputs",
      outputs: "Conceptual Outputs",
      opParams: "Operating Parameters (Temp / Flow / Pressure / Dose)",
      opParamsNote:
        "Not available / unverified in 3D view — conceptual layout does not simulate operating setpoints.",
      evidenceSource: "Evidence & Source",
      routeEvidence: "Route Evidence",
      routeEvidenceSub: "Separates literature references from illustrative spatial layout",
      rustSyncLabel: "Rust Backend Route Sync",
      checkingIpc: "Checking Tauri IPC availability…",
    },
    scenarios: {
      honestyMsg:
        "Scenario Lab performs zero simulations in the frontend. Parameter sweeps and sensitivity calculations execute solely in the Rust backend (run_scenario_sweep).",
      tabMatrix: "Scenario Matrix",
      tabEnvelope: "Comparison Chart Slot",
      tabStates: "UI State Previews",
      configureBtn: "Configure Envelope",
      runSweepBtn: "Run Scenario Sweep",
      matrixTitle: "Scenario Comparison Slots",
      matrixSub: "Draft parameter envelopes awaiting backend simulation runner",
      searchPlaceholder: "Filter scenario code, feed, or pathway…",
      colCode: "Code",
      colScenario: "Scenario Slot",
      colSl: "S/L Ratio",
      colTemp: "Temp Target",
      colRun: "Backend Run",
      boundaryTitle: "Execution Boundary",
      boundarySub:
        "The comparison chart binds directly to generic result series returned by Rust. Sensitivity sweeps will appear here once Phase 3 connects.",
      solverEngine: "Solver Engine",
      clientMath: "Client Math",
      disabledLabel: "Disabled",
      statesTitle: "Shared Feedback State Verification",
      statesSub:
        "Preview how scenario modules render empty, loading, and backend error states using shared components.",
      emptyTitle: "No scenario runs stored",
      emptyDesc:
        "Create a baseline scenario envelope once the Rust simulation runner is enabled in Phase 3.",
      loadingLabel: "Waiting for Rust run_scenario_sweep…",
      errorTitle: "Rust IPC endpoint unreachable",
      errorDesc:
        "Command run_scenario_sweep is not registered yet in src-tauri/src/lib.rs.",
    },
    literature: {
      honestyMsg:
        "Citation records shown here use placeholder metadata and synthetic DOIs solely to verify provenance layout and copy-citation interactions.",
      catAll: "All Sources",
      catHydro: "Hydrometallurgy",
      catPyro: "Pyrometallurgy",
      catStandards: "Standards",
      catInternal: "Internal Docs",
      importBtn: "Import BibTeX / PDF",
      searchPlaceholder: "Search title, code, or author…",
      colCode: "Code",
      colTitle: "Reference Title",
      colYear: "Year",
      colCategory: "Category",
      colStatus: "Status",
      modalTitleSuffix: "Provenance Record",
      boundModules: "Bound Modules",
      verification: "Verification",
    },
    settings: {
      appearanceTitle: "Appearance & Motion",
      appearanceSubtitle: "Persisted locally. Dark charcoal is the default initial theme.",
      reset: "Reset",
      colorTheme: "Color Theme",
      dark: "Dark",
      light: "Light",
      motionPreference: "Motion Preference",
      system: "System",
      reduced: "Reduced",
      full: "Full",
      motionActiveReduced: "Active state: Reduced motion active.",
      motionActiveFull: "Active state: Smooth V45 transitions active.",
      sidebarBehavior: "Sidebar Behavior",
      sidebarHover: "Hover Expand",
      sidebarExpanded: "Pinned Open",
      sidebarCollapsed: "Collapsed Only",
      workspacePrefsTitle: "Workspace Display Preferences",
      workspacePrefsSubtitle: "UI formatting only — unit conversion executes in Rust backend.",
      compactTables: "Compact Data Tables",
      compactTablesDesc: "Tighter row padding for dense industrial datasets",
      showIllustrativeBanners: "Show Illustrative Data Banners",
      showIllustrativeBannersDesc: "Keep honesty notices visible on scaffold placeholder pages",
      unitPreset: "Unit Display Label Preset",
      unitPresetHint: "Display preference only; does not convert numerical values client-side.",
      interfaceLocale: "Interface Language",
      interfaceLocaleHint: "Active language persists locally across sessions.",
      runtimeTitle: "Runtime & Rust Backend Boundary",
      runtimeSubtitle: "Verifies execution context and planned Tauri v2 IPC command surface.",
      runtimeEnv: "Runtime Environment",
      engineStatus: "Scientific Engine Status",
      colCommand: "Planned Rust Command",
      colModule: "Module",
      colResponsibility: "Responsibility",
      colTarget: "Target",
    },
  },
  id: {
    nav: {
      overview: "Ringkasan",
      materials: "Analisis Material",
      decision: "Dukungan Keputusan",
      plant3d: "Pabrik 3D",
      scenarios: "Lab Skenario",
      literature: "Pusat Literatur",
      settings: "Pengaturan",
    },
    common: {
      illustrative: "ilustratif",
      illustrativeMode: "Mode ilustratif:",
      noFrontendScience: "Tanpa Logika Ilmiah FE",
      defaultHonestyMsg:
        "Nilai placeholder di bawah bersifat ilustratif untuk verifikasi tata letak — bukan hasil pengukuran atau simulasi nyata. Seluruh aturan ilmiah dan keputusan dijalankan di backend Rust.",
      backendOffline: "Backend Luring",
      backendNotConnected: "Belum Terhubung",
      comingNextPhase: "Hadir pada fase berikutnya",
      inspect: "Periksa",
      close: "Tutup",
      copyCite: "Salin sitasi",
      copied: "Tersalin",
      all: "Semua",
      filterPlaceholder: "Saring data…",
      noMatchingRecords: "Tidak ada data yang cocok",
      adjustFilter:
        "Ubah filter pencarian atau hubungkan backend Rust untuk memuat entri aktual.",
    },
    sidebar: {
      pinOpen: "Sematkan terbuka",
      unpinRail: "Ciutkan otomatis",
    },
    topbar: {
      scaffold: "Kerangka",
      exportCsv: "Ekspor CSV",
      searchPlaceholder: "Cari…",
      switchToLight: "Ganti ke tema Terang",
      switchToDark: "Ganti ke tema Gelap",
      notificationsDisabled:
        "Belum ada notifikasi langsung — event bus Rust hadir pada fase berikutnya",
      openSettings: "Pengaturan Ruang Kerja",
      switchLanguage: "Ganti bahasa ke English",
    },
    searchModal: {
      title: "Navigasi Cepat Ruang Kerja",
      subtitle: "Pindah antar halaman, slot material ilustratif, dan entri sitasi.",
      placeholder: "Cari halaman, kode material, atau sitasi…",
      empty: "Tidak ada entri yang cocok.",
      pageBadge: "Halaman",
    },
    exportModal: {
      title: "Ekspor Data ke CSV",
      subtitle:
        "Kelas data dipisahkan ketat agar placeholder ilustratif tidak pernah tercampur dengan sampel pengguna atau data literatur.",
      activeRuntime: "Runtime Aktif",
      ipcReady: "IPC SQLite Siap",
      browserPreview: "Pratinjau Browser",
      userSampleTitle: "Pengukuran Sampel Pengguna (user_sample)",
      userSampleDesc:
        "Mengekspor pengukuran laboratorium/pabrik yang tersimpan melalui perintah Rust db_export_measurements_csv.",
      userSampleBtn: "Ekspor CSV user_sample",
      literatureTitle: "Data Literatur (literature)",
      literatureDesc:
        "Mengekspor data pengukuran literatur secara terpisah dari sampel pengguna.",
      literatureBtn: "Ekspor CSV literature",
      illustrativeTitle: "Pratinjau Tata Letak Ilustratif (illustrative)",
      illustrativeDesc:
        "Mengunduh daftar material placeholder dengan label eksplisit data_class=illustrative. Bukan hasil pengukuran nyata.",
      illustrativeBtn: "Unduh CSV illustrative",
      exporting: "Mengekspor…",
    },
    overview: {
      period7d: "7 Hari",
      period30d: "30 Hari",
      period90d: "90 Hari",
      rustOfflineBadge: "Backend Rust: Luring (Fase 2+)",
      runtimeStatusBtn: "Status Runtime",
      recentMaterialsTitle: "Slot Material Terbaru",
      recentMaterialsSub: "Menunggu validasi uji Rust",
      openMaterialsBtn: "Buka Analisis Material",
      provenanceTitle: "Sumber Provenance",
      provenanceSub: "Slot sitasi yang terhubung lintas modul",
      browseLiteratureBtn: "Buka Pusat Literatur",
      ipcTitle: "Kesiapan IPC Rust",
      ipcSub: "Batas kontrak perintah backend yang direncanakan",
      inspectDecisionBtn: "Periksa Kontrak Keputusan",
      lineChartTitle: "Slot Indeks Rentang Proses (Ilustratif)",
      lineChartSub: "Kurva area siap mengikat data deret waktu aktual dari backend Rust",
      barChartTitle: "Slot Antrean Batch Umpan (Ilustratif)",
      barChartSub: "Batang kategori placeholder — menunggu jumlah uji dari backend",
      metricLabels: {
        records: "Slot Material Dimuat",
        pathways: "Kandidat Jalur",
        sources: "Sitasi Terkait",
        contracts: "Kontrak IPC Dispesifikasikan",
      },
    },
    materials: {
      honestyMsg:
        "Baris registri material dan batang grafik bersifat ilustratif untuk pengujian tata letak. Nilai uji sengaja dikosongkan sampai validate_material_assay di Rust dijalankan.",
      tabRegistry: "Registri Material",
      tabEntry: "Input Material Baru",
      tabProfile: "Slot Grafik Uji",
      registryTitle: "Registri Umpan Residu",
      registrySub:
        "Pilih baris mana pun untuk membuka panel detail dan sitasi provenance terkait.",
      searchPlaceholder: "Cari kode sampel, nama, atau lokasi…",
      colCode: "Kode",
      colSample: "Slot Sampel",
      colFeedType: "Jenis Umpan",
      colStatus: "Status Backend",
      colOrigin: "Asal",
      assayContractTitle: "Kontrak Data Uji Backend",
      assayContractSub:
        "Grafik frontend menerima array seri oksida/unsur dari Rust. Tidak melakukan normalisasi, penjumlahan, atau neraca massa di JavaScript.",
      phase2Target: "Target integrasi: Fase 2",
      detailNotesTitle: "Catatan & Status Backend",
      detailLinkedCite: "Sitasi Provenance Terkait",
      detailFeedType: "Jenis Umpan",
      detailSampleDate: "Tanggal Sampel",
      detailMoistureFe: "Kelembapan / Fe₂O₃",
      detailPh: "pH (slurry 1:10)",
      formTitle: "Draf Input Umpan Material",
      formSub:
        "Menangkap metadata mentah dan slot uji belum tervalidasi. Semua validasi ilmiah dan neraca massa dijalankan backend Rust.",
      schemaDraft: "Draf Skema v2",
      sec1: "1. Identifikasi Sampel",
      sec2: "2. Slot Uji & Fisika Mentah (Tidak Divalidasi Frontend)",
      sampleCode: "Kode Sampel",
      displayName: "Nama Tampilan",
      feedType: "Jenis Umpan",
      originSite: "Lokasi Asal",
      sampleDate: "Tanggal Sampel",
      provenanceRef: "Referensi Provenance",
      notes: "Catatan Pengambilan Sampel",
      notesPlaceholder:
        "Catat rantai kustodi, pengondisian kelembapan, atau catatan laboratorium…",
      rustValidates: "Divalidasi Rust",
      clearDraft: "Bersihkan Draf",
      inspectIpc: "Periksa Payload IPC",
      submitRust: "Kirim ke Backend Rust",
      modalTitle: "Payload IPC Rust Terserialisasi",
      modalSub:
        "Pratinjau payload JSON mentah yang dikirim ke validate_material_assay pada Fase 2.",
    },
    decision: {
      honestyMsg:
        "Dukungan Keputusan tidak memiliki aturan skor, peringkat, atau ambang kelayakan di frontend. Evaluasi multikriteria sepenuhnya dijalankan oleh evaluate_decision_matrix di Rust.",
      boundaryTitle: "Mesin Keputusan Rust — Batas Fase 3",
      boundarySub:
        "Penilaian jalur, klasifikasi TRL, dan keputusan trade-off dinonaktifkan di browser sampai IPC terhubung.",
      notConnected: "Belum Terhubung",
      executeBtn: "Jalankan Evaluasi",
      matrixTitle: "Matriks Kandidat Jalur",
      matrixSub: "Slot struktural untuk perbandingan multikriteria dari backend",
      searchPlaceholder: "Saring kode jalur atau kelas proses…",
      colCode: "Kode",
      colPathway: "Slot Kandidat Jalur",
      colWeights: "Bobot Kriteria",
      colVerdict: "Keputusan Backend",
      colContract: "Kontrak",
      pendingRust: "Menunggu Mesin Rust",
      awaitingInput: "Menunggu Input",
      citationsTitle: "Sitasi Kriteria Keputusan",
      citationsSub: "Slot referensi yang mendukung definisi multikriteria (jejak audit)",
      modalSub: "Spesifikasi kontrak IPC backend Rust (tanpa komputasi sisi klien).",
      modalFoot:
        "Tautan provenance memastikan setiap keputusan industri dari Rust merujuk pada literatur atau standar terkait.",
    },
    plant3d: {
      disclaimerTitle:
        "Tata Letak Proses 3D Konseptual — Bukan simulasi proses yang tervalidasi.",
      disclaimerBody:
        "Animasi aliran hanya menggambarkan rute material dan bukan representasi kinetika, neraca massa, termodinamika, atau prediksi recovery Fe.",
      illustrativeGeometry: "Geometri Ilustratif",
      routeSelectorTitle: "Pemilihan Jalur Pabrik Bersama (J1–J5)",
      routeSelectorSub:
        "Satu tata letak pabrik terpadu menyorot unit cabang aktif dan aliran material sesuai jalur yang dipilih.",
      rustSynced: "Mesin Rust Tersinkron",
      backendOffline: "Backend Luring",
      syncRust: "Sinkron Rust",
      syncing: "Menyinkronkan…",
      balanced: "Seimbang",
      lowQuality: "Kualitas Rendah",
      pauseFlow: "Jeda Aliran",
      playFlow: "Putar Aliran",
      resetCamera: "Reset Kamera",
      enable3d: "Aktifkan 3D",
      fallback2d: "Mode 2D",
      hudHint: "Seret: Orbit · Gulir: Zoom · Klik kanan: Geser",
      conceptualOnly: "Hanya tata letak konseptual",
      measuringScene: "Mengukur scene…",
      fallbackTitle: "Pemilihan Unit Interaktif Tetap Berfungsi Penuh",
      fallbackBodyOn:
        "Viewport 3D dijeda untuk menghemat GPU/RAM. Pilih unit di bawah untuk memeriksa input, output, dan status literatur.",
      fallbackBodyOff:
        "WebGL tidak didukung pada perangkat/browser ini. Gunakan daftar unit proses di bawah untuk inspeksi.",
      unitsLabel: "Unit Proses",
      activeIn: "aktif di",
      shared: "bersama",
      inputs: "Input Konseptual",
      outputs: "Output Konseptual",
      opParams: "Parameter Operasi (Suhu / Laju / Tekanan / Dosis)",
      opParamsNote:
        "Belum tersedia / belum terverifikasi pada tampilan 3D — tata letak konseptual tidak mensimulasikan setpoint operasi.",
      evidenceSource: "Bukti & Sumber",
      routeEvidence: "Bukti Jalur",
      routeEvidenceSub:
        "Memisahkan referensi literatur dari tata letak spasial ilustratif",
      rustSyncLabel: "Sinkronisasi Jalur Backend Rust",
      checkingIpc: "Memeriksa ketersediaan IPC Tauri…",
    },
    scenarios: {
      honestyMsg:
        "Lab Skenario tidak menjalankan simulasi di frontend. Sapuan parameter dan sensitivitas hanya dieksekusi di backend Rust (run_scenario_sweep).",
      tabMatrix: "Matriks Skenario",
      tabEnvelope: "Slot Grafik Perbandingan",
      tabStates: "Pratinjau Status UI",
      configureBtn: "Atur Rentang",
      runSweepBtn: "Jalankan Sapuan Skenario",
      matrixTitle: "Slot Perbandingan Skenario",
      matrixSub: "Draf parameter yang menunggu runner simulasi backend",
      searchPlaceholder: "Saring kode skenario, umpan, atau jalur…",
      colCode: "Kode",
      colScenario: "Slot Skenario",
      colSl: "Rasio S/L",
      colTemp: "Target Suhu",
      colRun: "Status Eksekusi",
      boundaryTitle: "Batas Eksekusi",
      boundarySub:
        "Grafik perbandingan mengikat langsung ke seri hasil generik dari Rust. Analisis sensitivitas akan tampil setelah Fase 3 terhubung.",
      solverEngine: "Mesin Solver",
      clientMath: "Matematika Klien",
      disabledLabel: "Dinonaktifkan",
      statesTitle: "Verifikasi Status Umpan Balik",
      statesSub:
        "Pratinjau bagaimana modul skenario menampilkan status kosong, memuat, dan error backend.",
      emptyTitle: "Belum ada eksekusi skenario tersimpan",
      emptyDesc:
        "Buat skenario dasar setelah runner simulasi Rust diaktifkan pada Fase 3.",
      loadingLabel: "Menunggu run_scenario_sweep di Rust…",
      errorTitle: "Endpoint IPC Rust belum tersedia",
      errorDesc:
        "Perintah run_scenario_sweep belum didaftarkan di src-tauri/src/lib.rs.",
    },
    literature: {
      honestyMsg:
        "Entri sitasi di sini menggunakan metadata placeholder dan DOI sintetis hanya untuk menguji tata letak provenance dan salin sitasi.",
      catAll: "Semua Sumber",
      catHydro: "Hidrometalurgi",
      catPyro: "Pirometalurgi",
      catStandards: "Standar",
      catInternal: "Dokumen Internal",
      importBtn: "Impor BibTeX / PDF",
      searchPlaceholder: "Cari judul, kode, atau penulis…",
      colCode: "Kode",
      colTitle: "Judul Referensi",
      colYear: "Tahun",
      colCategory: "Kategori",
      colStatus: "Status",
      modalTitleSuffix: "Catatan Provenance",
      boundModules: "Modul Terkait",
      verification: "Verifikasi",
    },
    settings: {
      appearanceTitle: "Tampilan & Gerakan",
      appearanceSubtitle: "Disimpan secara lokal. Tema gelap charcoal adalah bawaan awal.",
      reset: "Atur Ulang",
      colorTheme: "Tema Warna",
      dark: "Gelap",
      light: "Terang",
      motionPreference: "Preferensi Gerakan",
      system: "Sistem",
      reduced: "Minimal",
      full: "Penuh",
      motionActiveReduced: "Status aktif: Mode gerakan minimal aktif.",
      motionActiveFull: "Status aktif: Transisi halus V45 aktif.",
      sidebarBehavior: "Perilaku Sidebar",
      sidebarHover: "Melebar saat Hover",
      sidebarExpanded: "Disematkan Terbuka",
      sidebarCollapsed: "Selalu Diciutkan",
      workspacePrefsTitle: "Preferensi Tampilan Ruang Kerja",
      workspacePrefsSubtitle:
        "Hanya pemformatan antarmuka — konversi satuan tetap dijalankan backend Rust.",
      compactTables: "Tabel Data Ringkas",
      compactTablesDesc: "Jarak baris lebih rapat untuk dataset industri yang padat",
      showIllustrativeBanners: "Tampilkan Banner Data Ilustratif",
      showIllustrativeBannersDesc:
        "Pertahankan keterangan kejujuran pada halaman placeholder",
      unitPreset: "Preset Label Satuan",
      unitPresetHint:
        "Hanya preferensi tampilan; tidak mengonversi angka di sisi frontend.",
      interfaceLocale: "Bahasa Antarmuka",
      interfaceLocaleHint: "Pilihan bahasa disimpan secara lokal antar sesi.",
      runtimeTitle: "Runtime & Batas Backend Rust",
      runtimeSubtitle:
        "Memeriksa lingkungan eksekusi dan daftar kontrak perintah Tauri v2 IPC.",
      runtimeEnv: "Lingkungan Runtime",
      engineStatus: "Status Mesin Ilmiah",
      colCommand: "Perintah Rust Terencana",
      colModule: "Modul",
      colResponsibility: "Tanggung Jawab",
      colTarget: "Target",
    },
  },
};
