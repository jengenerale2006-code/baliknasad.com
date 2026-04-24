/**
 * app.js — MediFind Cebu
 * Core logic: geolocation, search, directions, admin (super + per-pharmacy)
 */

// ═══════════════════════════════════════════════
//  STATE
// ═══════════════════════════════════════════════
let userLat     = null;
let userLng     = null;
let locGranted  = false;
let currentAdmin= null;   // full admin object from ADMINS
let expandMap   = {};
let _fromPage   = "home";

// ═══════════════════════════════════════════════
//  INIT
// ═══════════════════════════════════════════════
document.addEventListener("DOMContentLoaded", () => {
  renderStats();
  renderPharmPreviewGrid();
  renderPharmFullGrid();
  renderMapSidebar();
  goTo("home");

  document.addEventListener("click", e => {
    if (!e.target.closest(".search-input-wrap") &&
        !e.target.closest(".results-search-wrap") &&
        !e.target.closest(".map-search-bar") &&
        !e.target.closest(".inner-search-bar")) closeDropdowns();
  });

  document.getElementById("adminMedFilter").addEventListener("input", renderAdminMedTable);
  document.getElementById("medModal").addEventListener("click", function(e){
    if (e.target === this) closeModal();
  });
});

// ═══════════════════════════════════════════════
//  ROUTING
// ═══════════════════════════════════════════════
function goTo(page) {
  _fromPage = page;
  window._fromPage = page;
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  const el = document.getElementById("page-" + page);
  if (el) el.classList.add("active");

  document.querySelectorAll(".nav-btn[data-page]").forEach(b => b.classList.remove("active"));
  const nb = document.querySelector(`.nav-btn[data-page="${page}"]`);
  if (nb) nb.classList.add("active");

  window.scrollTo({top:0, behavior:"smooth"});
  closeDropdowns();
  document.getElementById("navMenu").classList.remove("open");

  if (page === "admin")        { renderAdminMedTable(); renderAdminPharmTable(); }
  if (page === "map")          { renderMapSidebar(); }
  if (page === "pharmacy")     { renderPharmFullGrid(); }
}

function toggleNav() { document.getElementById("navMenu").classList.toggle("open"); }

function handleAdminNav() {
  if (currentAdmin) goTo("admin");
  else goTo("admin-login");
}

// ═══════════════════════════════════════════════
//  GEOLOCATION
// ═══════════════════════════════════════════════
function requestLocation() {
  if (!navigator.geolocation) {
    setLocStatus("error", "Geolocation not supported by this browser.");
    return;
  }
  setLocStatus("locating", "Getting your location…");
  document.getElementById("homeLocBtn").disabled = true;

  navigator.geolocation.getCurrentPosition(
    pos => {
      userLat    = pos.coords.latitude;
      userLng    = pos.coords.longitude;
      locGranted = true;

      const nearest = nearestPharmacy();
      const distStr = nearest ? nearest.dist.toFixed(1) + " km" : "—";
      setLocStatus("located", `Location found · Nearest: ${nearest ? nearest.p.short : "—"} (${distStr})`);
      document.getElementById("homeLocBtn").style.display = "none";
      document.getElementById("statDist").textContent = distStr;
      updateNavLocation(`Nearest: ${nearest ? nearest.p.short : "—"} (${distStr})`);

      // Refresh all distance-aware views
      renderPharmPreviewGrid();
      renderMapSidebar();

      toast("Location found! Directions will now use your exact position.", "ok");
    },
    err => {
      document.getElementById("homeLocBtn").disabled = false;
      let msg = "Location unavailable.";
      if (err.code === 1) msg = "Location denied. Please allow location in browser settings.";
      if (err.code === 2) msg = "Location unavailable. Check your GPS or network.";
      if (err.code === 3) msg = "Location request timed out.";
      setLocStatus("error", msg);
    },
    { enableHighAccuracy:true, timeout:12000, maximumAge:0 }
  );
}

function setLocStatus(state, msg) {
  const icon = document.getElementById("homeLocIcon");
  const text = document.getElementById("homeLocMsg");
  const st   = document.getElementById("homeLocStatus");
  text.textContent = msg;
  st.className     = "loc-status " + state;
  icon.className   = state === "locating" ? "fa-solid fa-spinner" :
                     state === "located"  ? "fa-solid fa-location-dot" :
                     state === "error"    ? "fa-solid fa-circle-xmark" :
                                           "fa-solid fa-location-crosshairs";
}

function updateNavLocation(msg) {
  document.getElementById("navLocText").textContent = msg;
  document.getElementById("navLocation").classList.add("located");
}

function nearestPharmacy() {
  if (!locGranted) return null;
  let best = null, bestDist = Infinity;
  PHARMACIES.forEach(p => {
    const d = haversineKm(userLat, userLng, p.lat, p.lng);
    if (d < bestDist) { bestDist = d; best = p; }
  });
  return best ? { p:best, dist:bestDist } : null;
}

function sortedByDistance(pharmacies) {
  if (!locGranted) return pharmacies;
  return [...pharmacies].sort((a, b) =>
    haversineKm(userLat, userLng, a.lat, a.lng) -
    haversineKm(userLat, userLng, b.lat, b.lng)
  );
}

function distLabel(p) {
  if (!locGranted) return null;
  const d = haversineKm(userLat, userLng, p.lat, p.lng);
  return d < 1 ? (d * 1000).toFixed(0) + " m away" : d.toFixed(1) + " km away";
}

/**
 * KEY FIX: Directions URL
 * - If user location is known → origin = user's exact GPS → destination = pharmacy GPS
 * - If not → open pharmacy location only (user picks route themselves)
 */
function dirUrl(p) {
  if (locGranted && userLat && userLng) {
    return buildDirectionsUrl(userLat, userLng, p.lat, p.lng);
  }
  // Fallback: open pharmacy on Maps so user can manually choose "Directions"
  return `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`;
}

// ═══════════════════════════════════════════════
//  STATS
// ═══════════════════════════════════════════════
function renderStats() {
  document.getElementById("statMeds").textContent  = MEDICINES.length;
  document.getElementById("statStock").textContent = MEDICINES.filter(m => m.stock > 0).length;
}

// ═══════════════════════════════════════════════
//  SEARCH
// ═══════════════════════════════════════════════
function onSearchType(inputId, dropId) {
  const q  = document.getElementById(inputId).value.trim();
  const dd = document.getElementById(dropId);
  const clrId = inputId.replace("Input","Clear");
  const clr = document.getElementById(clrId);
  if (clr) clr.style.display = q ? "block" : "none";

  if (!q) { dd.innerHTML = ""; dd.classList.remove("open"); return; }
  const ql = q.toLowerCase();

  const pharmHits = PHARMACIES.filter(p =>
    p.name.toLowerCase().includes(ql) || p.short.toLowerCase().includes(ql) || p.area.toLowerCase().includes(ql)
  );
  const medHits = MEDICINES.filter(m =>
    m.name.toLowerCase().includes(ql) || m.category.toLowerCase().includes(ql) || (m.desc||"").toLowerCase().includes(ql)
  );

  let html = "";
  if (pharmHits.length === 0 && medHits.length === 0) {
    html = `<div class="drop-empty"><i class="fa-solid fa-circle-xmark" style="opacity:.3;margin-right:6px"></i>No results for "<strong>${esc(q)}</strong>"</div>`;
    dd.innerHTML = html; dd.classList.add("open"); return;
  }

  if (pharmHits.length > 0) {
    html += `<div class="drop-section"><i class="fa-solid fa-store"></i> Pharmacies</div>`;
    sortedByDistance(pharmHits).slice(0,3).forEach(p => {
      const meds = MEDICINES.filter(m => m.pharmacyId === p.id);
      const ins  = meds.filter(m => m.stock > 0).length;
      const dl   = distLabel(p);
      html += `
        <div class="drop-item" onclick="pickPharmacy('${p.id}','${dropId}')">
          <div class="drop-ico pharmacy"><i class="fa-solid ${p.icon}"></i></div>
          <div class="drop-main">
            <div class="drop-name">${hi(p.name,ql)}</div>
            <div class="drop-sub">${p.area}${dl?" · <strong style='color:var(--green)'>"+dl+"</strong>":""} · ${p.hours}</div>
          </div>
          <span class="drop-badge badge-grey">${ins}/${meds.length} In Stock</span>
        </div>`;
    });
  }

  const seenNames = new Set();
  const uniqueMeds = [];
  medHits.forEach(m => {
    if (!seenNames.has(m.name.toLowerCase())) { seenNames.add(m.name.toLowerCase()); uniqueMeds.push(m); }
  });
  if (uniqueMeds.length > 0) {
    html += `<div class="drop-section"><i class="fa-solid fa-pills"></i> Medicines</div>`;
    uniqueMeds.slice(0,6).forEach(m => {
      const ph = PHARMACIES.find(p => p.id === m.pharmacyId);
      const allVersions = MEDICINES.filter(x => x.name.toLowerCase() === m.name.toLowerCase());
      const inStockAt   = allVersions.filter(x => x.stock > 0);
      const dl = ph ? distLabel(ph) : null;
      html += `
        <div class="drop-item" onclick="doSearch('${esc(m.name)}')">
          <div class="drop-ico ${m.stock>0?'med-in':'med-out'}">
            <i class="fa-solid ${m.stock>0?'fa-pills':'fa-ban'}"></i>
          </div>
          <div class="drop-main">
            <div class="drop-name">${hi(m.name,ql)}</div>
            <div class="drop-sub">${m.category}${inStockAt.length>1?" · available at "+inStockAt.length+" pharmacies":ph?" · "+ph.short:""}</div>
          </div>
          <span class="drop-badge ${m.stock>0?'badge-in':'badge-out'}">${m.stock>0?"In Stock":"Out of Stock"}</span>
        </div>`;
    });
  }

  const total = pharmHits.length + medHits.length;
  html += `<div class="drop-view-all" onclick="doSearch('${esc(q)}')">
    <i class="fa-solid fa-magnifying-glass"></i> View all ${total} results for "<strong>${esc(q)}</strong>"
  </div>`;
  dd.innerHTML = html;
  dd.classList.add("open");
}

function clearSearch(inputId, dropId) {
  document.getElementById(inputId).value = "";
  const dd = document.getElementById(dropId);
  dd.innerHTML = ""; dd.classList.remove("open");
  const clr = document.getElementById(inputId.replace("Input","Clear"));
  if (clr) clr.style.display = "none";
}

function pickPharmacy(pharmId, dropId) {
  closeDropdowns();
  goTo("map");
  setTimeout(() => selectMapPharm(pharmId), 120);
}

// ─── MAIN SEARCH ─────────────────────────────────────────
function doSearch(q) {
  if (!q || !q.trim()) return;
  q = q.trim();
  closeDropdowns();
  window._fromPage = _fromPage;
  const ql = q.toLowerCase();

  const pharmMatches = PHARMACIES.filter(p =>
    p.name.toLowerCase().includes(ql) || p.short.toLowerCase().includes(ql) || p.area.toLowerCase().includes(ql)
  );
  const medMatches = MEDICINES.filter(m =>
    m.name.toLowerCase().includes(ql) || m.category.toLowerCase().includes(ql) || (m.desc||"").toLowerCase().includes(ql)
  );

  const pharmsWithMed = [];
  const seenPharms    = new Set();
  medMatches.forEach(m => {
    if (!seenPharms.has(m.pharmacyId)) {
      seenPharms.add(m.pharmacyId);
      const ph = PHARMACIES.find(p => p.id === m.pharmacyId);
      if (ph) pharmsWithMed.push(ph);
    }
  });
  pharmMatches.forEach(p => {
    if (!seenPharms.has(p.id)) { seenPharms.add(p.id); pharmsWithMed.push(p); }
  });

  const sortedPharms = sortedByDistance(pharmsWithMed);

  document.getElementById("resultsHeadline").innerHTML = `
    <h2>Results for "<em style="color:var(--green)">${esc(q)}</em>"</h2>
    <p>${sortedPharms.length} pharmacies · ${medMatches.length} medicine listings
    ${locGranted
      ? " · <i class='fa-solid fa-location-dot' style='color:var(--green)'></i> Sorted by distance from your location"
      : " · <span style='color:var(--amber)'><i class='fa-solid fa-location-crosshairs'></i> Enable location for distance sorting & exact directions</span>"
    }</p>`;

  document.getElementById("resultsInput").value = q;
  document.getElementById("resultsLocBadge").innerHTML = locGranted
    ? `<i class="fa-solid fa-location-dot"></i> Sorted by nearest`
    : `<i class="fa-solid fa-location-crosshairs" style="color:rgba(255,255,255,.3)"></i> No location`;

  document.getElementById("rtabCount-pharm").textContent = sortedPharms.length;
  document.getElementById("rtabCount-other").textContent  = medMatches.length;

  // ── Panel 1: Pharmacies ──
  const pharmPanel = document.getElementById("panel-pharm");
  if (sortedPharms.length === 0) {
    pharmPanel.innerHTML = `<div class="no-result-box"><i class="fa-solid fa-store-slash"></i><p>No pharmacies found for "<strong>${esc(q)}</strong>"</p></div>`;
  } else {
    pharmPanel.innerHTML = sortedPharms.map((p, idx) => {
      const dist    = locGranted ? haversineKm(userLat, userLng, p.lat, p.lng) : null;
      const distStr = dist !== null ? (dist < 1 ? (dist*1000).toFixed(0)+" m" : dist.toFixed(2)+" km") : null;
      const isNearest = idx === 0 && locGranted;
      const matchedMeds = MEDICINES.filter(m => m.pharmacyId === p.id && (
        m.name.toLowerCase().includes(ql) || m.category.toLowerCase().includes(ql) || (m.desc||"").toLowerCase().includes(ql)
      ));
      const otherMeds = MEDICINES.filter(m =>
        m.pharmacyId === p.id && !matchedMeds.find(x => x.id === m.id) && m.stock > 0
      ).slice(0, 4);
      const dUrl = dirUrl(p);
      const dirLabel = locGranted
        ? `<i class="fa-solid fa-diamond-turn-right"></i> Get Directions (from your location)`
        : `<i class="fa-solid fa-map-location-dot"></i> View on Google Maps`;

      return `
        <div class="pharm-result-card ${isNearest?'nearest':''}">
          ${isNearest ? `<div class="nearest-banner"><i class="fa-solid fa-star"></i> Nearest Pharmacy${distStr ? " — "+distStr+" from your location" : ""}</div>` : ""}
          <div class="prc-header">
            <div class="prc-rank rank-${Math.min(idx+1,3)}">${idx+1}</div>
            <div class="prc-ico"><i class="fa-solid ${p.icon}"></i></div>
            <div class="prc-info">
              <div class="prc-name">${p.name}</div>
              <div class="prc-addr">${p.address}</div>
              <div class="prc-meta">
                <div class="prc-meta-item"><i class="fa-solid fa-clock"></i>${p.hours}</div>
                <div class="prc-meta-item"><i class="fa-solid fa-phone"></i>${p.phone}</div>
                ${distStr?`<div class="prc-meta-item"><i class="fa-solid fa-location-dot"></i>${distStr} away</div>`:""}
              </div>
            </div>
            ${distStr?`<span class="prc-dist-badge ${isNearest?'nearest-badge':''}"><i class="fa-solid fa-location-dot"></i>${distStr}</span>`:""}
          </div>
          <div class="prc-body">
            ${matchedMeds.length > 0 ? `
              <div class="prc-meds-label">
                <span>Medicine matches (${matchedMeds.length})</span>
                <span style="color:var(--text4);font-weight:400">Search result</span>
              </div>
              ${matchedMeds.map(m => `
                <div class="prc-med-found">
                  <div class="prc-med-found-left">
                    <div class="prc-med-name">${hi(m.name,ql)}</div>
                    <div class="prc-med-cat">${m.category}${m.desc?" · "+m.desc:""}</div>
                  </div>
                  <div class="prc-med-found-right">
                    <div class="prc-med-price">₱${(+m.price).toFixed(2)}</div>
                    <span class="stock-badge ${m.stock>0?'sb-in':'sb-out'}">
                      <i class="fa-solid ${m.stock>0?'fa-check':'fa-xmark'}"></i>
                      ${m.stock>0?`In Stock (${m.stock})`:"Out of Stock"}
                    </span>
                  </div>
                </div>`).join("")}` : ""}
            ${otherMeds.length > 0 ? `
              <div class="prc-meds-label" style="margin-top:10px"><span>Also available</span></div>
              <div class="other-meds">${otherMeds.map(m=>`<span class="other-med-tag">${m.name}</span>`).join("")}</div>` : ""}
            <div class="prc-actions">
              <a href="${dUrl}" target="_blank" rel="noopener" class="dir-btn">${dirLabel}</a>
              <button class="map-btn" onclick="pickPharmacy('${p.id}','resultsDrop')">
                <i class="fa-solid fa-map-location-dot"></i> View on Map
              </button>
            </div>
            ${!locGranted ? `<div class="dir-hint"><i class="fa-solid fa-circle-info"></i> Enable your location for turn-by-turn directions from your current position.</div>` : ""}
          </div>
        </div>`;
    }).join("");
  }

  // ── Panel 2: All medicines ──
  const medPanel = document.getElementById("panel-other");
  if (medMatches.length === 0) {
    medPanel.innerHTML = `<div class="no-result-box"><i class="fa-solid fa-pills"></i><p>No medicines found for "<strong>${esc(q)}</strong>"</p></div>`;
  } else {
    const sortedMeds = [...medMatches].sort((a, b) => {
      if (a.stock > 0 && b.stock === 0) return -1;
      if (a.stock === 0 && b.stock > 0) return 1;
      if (locGranted) {
        const pa = PHARMACIES.find(p => p.id === a.pharmacyId);
        const pb = PHARMACIES.find(p => p.id === b.pharmacyId);
        if (pa && pb) return haversineKm(userLat, userLng, pa.lat, pa.lng) - haversineKm(userLat, userLng, pb.lat, pb.lng);
      }
      return 0;
    });
    medPanel.innerHTML = sortedMeds.map(m => {
      const ph    = PHARMACIES.find(p => p.id === m.pharmacyId);
      const dl    = ph ? distLabel(ph) : null;
      const dUrl2 = ph ? dirUrl(ph) : "#";
      return `
        <div class="med-result-card ${m.stock===0?'out':''}">
          <div class="mrc-left">
            <div class="mrc-name">${hi(m.name,ql)}</div>
            <div class="mrc-cat">${m.category}${m.desc?" · "+m.desc:""}</div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:5px">
              ${ph?`<span class="mrc-pharm"><i class="fa-solid fa-store"></i>${ph.short}</span>`:""}
              ${dl?`<span class="mrc-dist"><i class="fa-solid fa-location-dot" style="color:var(--green);font-size:.65rem"></i> ${dl}</span>`:""}
            </div>
          </div>
          <div class="mrc-right">
            <div class="mrc-price">₱${(+m.price).toFixed(2)}</div>
            <span class="stock-badge ${m.stock>0?'sb-in':'sb-out'}">
              <i class="fa-solid ${m.stock>0?'fa-check':'fa-xmark'}"></i>
              ${m.stock>0?`In Stock (${m.stock})`:"Out of Stock"}
            </span>
            ${ph?`<a href="${dUrl2}" target="_blank" rel="noopener" class="mrc-dir-link">
              <i class="fa-solid fa-diamond-turn-right"></i> ${locGranted?"Directions from you":"View on Maps"}
            </a>`:""}
          </div>
        </div>`;
    }).join("");
  }

  switchTab(sortedPharms.length > 0 ? "pharm" : "other");
  goTo("results");
}

function switchTab(name) {
  document.querySelectorAll(".rtab").forEach(b => b.classList.remove("active"));
  document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
  document.getElementById("rtab-" + name).classList.add("active");
  document.getElementById("panel-" + name).classList.add("active");
}

// ═══════════════════════════════════════════════
//  MAP PAGE
// ═══════════════════════════════════════════════
function renderMapSidebar() {
  const list = document.getElementById("mapSidebarList");
  const sorted = sortedByDistance(PHARMACIES);
  list.innerHTML = sorted.map(p => {
    const meds = MEDICINES.filter(m => m.pharmacyId === p.id);
    const ins  = meds.filter(m => m.stock > 0);
    const out  = meds.filter(m => m.stock === 0);
    const dl   = distLabel(p);
    const dUrl = dirUrl(p);
    const btnLabel = locGranted ? "Get Directions (from your location)" : "View on Google Maps";
    return `
      <div class="map-pharm-item" id="mpi-${p.id}" onclick="selectMapPharm('${p.id}')">
        <div class="mpi-row">
          <div class="mpi-ico"><i class="fa-solid ${p.icon}"></i></div>
          <div>
            <div class="mpi-name">${p.name}</div>
            <div class="mpi-area">${p.area}${dl?` · <strong style="color:var(--green)">${dl}</strong>`:""}</div>
          </div>
        </div>
        <div class="mpi-info-row"><i class="fa-solid fa-location-dot"></i>${p.address}</div>
        <div class="mpi-info-row"><i class="fa-solid fa-clock"></i>${p.hours}</div>
        <div class="mpi-info-row"><i class="fa-solid fa-phone"></i>${p.phone}</div>
        <div class="mpi-stock-row">
          ${ins.length>0?`<span class="stock-badge sb-in"><i class="fa-solid fa-check"></i> ${ins.length} In Stock</span>`:""}
          ${out.length>0?`<span class="stock-badge sb-out"><i class="fa-solid fa-xmark"></i> ${out.length} Out of Stock</span>`:""}
        </div>
        <a href="${dUrl}" target="_blank" rel="noopener" class="mpi-dir-btn" onclick="event.stopPropagation()">
          <i class="fa-solid fa-diamond-turn-right"></i> ${btnLabel}
        </a>
      </div>`;
  }).join("");
}

function selectMapPharm(pharmId) {
  const p = PHARMACIES.find(x => x.id === pharmId);
  if (!p) return;
  document.querySelectorAll(".map-pharm-item").forEach(el => el.classList.remove("selected"));
  const item = document.getElementById("mpi-" + pharmId);
  if (item) { item.classList.add("selected"); item.scrollIntoView({behavior:"smooth",block:"nearest"}); }
  document.getElementById("mapIframe").src = p.embedUrl;
  const dl   = distLabel(p);
  const dUrl = dirUrl(p);
  document.getElementById("mapBottomText").innerHTML =
    `<strong>${p.name}</strong> · ${p.address}${dl?" · <strong style='color:var(--green)'>"+dl+"</strong>":""}`;
  const dirLink = document.getElementById("mapDirLink");
  dirLink.href  = dUrl;
  dirLink.textContent = "";
  dirLink.innerHTML = locGranted
    ? `<i class="fa-solid fa-diamond-turn-right"></i> Get Directions from Your Location`
    : `<i class="fa-solid fa-map-location-dot"></i> Open in Google Maps`;
  dirLink.style.display = "flex";
}

// ═══════════════════════════════════════════════
//  PHARMACY PREVIEW (HOME)
// ═══════════════════════════════════════════════
function renderPharmPreviewGrid() {
  const el = document.getElementById("pharmPreviewGrid");
  const sorted = sortedByDistance(PHARMACIES);
  el.innerHTML = sorted.map(p => {
    const meds = MEDICINES.filter(m => m.pharmacyId === p.id);
    const ins  = meds.filter(m => m.stock > 0).length;
    const dl   = distLabel(p);
    return `
      <div class="prev-card" onclick="goTo('pharmacy')">
        <div class="prev-head">
          <div class="prev-ico"><i class="fa-solid ${p.icon}"></i></div>
          <div><div class="prev-name">${p.name}</div><div class="prev-area">${p.area}</div></div>
        </div>
        <div class="prev-tags">
          <span class="tag tag-green">${ins}/${meds.length} In Stock</span>
          <span class="tag tag-amber">${p.hours}</span>
          ${dl?`<span class="tag tag-grey"><i class="fa-solid fa-location-dot"></i> ${dl}</span>`:""}
        </div>
      </div>`;
  }).join("");
}

// ═══════════════════════════════════════════════
//  PHARMACY FULL GRID
// ═══════════════════════════════════════════════
function renderPharmFullGrid() {
  const el = document.getElementById("pharmFullGrid");
  const sorted = sortedByDistance(PHARMACIES);
  el.innerHTML = sorted.map(p => {
    const meds = MEDICINES.filter(m => m.pharmacyId === p.id);
    const ins  = meds.filter(m => m.stock > 0).length;
    const exp  = expandMap[p.id] || false;
    const show = exp ? meds : meds.slice(0, 5);
    const dl   = distLabel(p);
    const dUrl = dirUrl(p);
    const dirLabel = locGranted ? "Get Directions (from your location)" : "View on Google Maps";

    return `
      <div class="pharm-full-card">
        <div class="pfc-head">
          <div class="pfc-ico"><i class="fa-solid ${p.icon}"></i></div>
          <div>
            <div class="pfc-name">${p.name}</div>
            <div class="pfc-area">${p.area}${dl?` · <span style="color:var(--green-xl)">${dl}</span>`:""}</div>
          </div>
        </div>
        <div class="pfc-body">
          <div class="pfc-row"><i class="fa-solid fa-location-dot"></i><span>${p.address}</span></div>
          <div class="pfc-row"><i class="fa-solid fa-phone"></i><span>${p.phone}</span></div>
          <div class="pfc-row"><i class="fa-solid fa-clock"></i><span>${p.hours}</span></div>
          <a href="${dUrl}" target="_blank" rel="noopener" class="pfc-dir-link">
            <i class="fa-solid fa-diamond-turn-right"></i> ${dirLabel}
          </a>
          <div class="pfc-divider"></div>
          <div class="pfc-meds-hd">
            Medicines <span class="pfc-count">${ins} In Stock / ${meds.length} Total</span>
          </div>
          <div>${show.map(m=>`
            <div class="pfc-med-row">
              <div><div class="pfc-med-name">${m.name}</div><div class="pfc-med-cat">${m.category}</div></div>
              <div class="pfc-med-right">
                <div class="pfc-med-price">₱${(+m.price).toFixed(2)}</div>
                <span class="stock-badge ${m.stock>0?'sb-in':'sb-out'}">
                  <i class="fa-solid ${m.stock>0?'fa-check':'fa-xmark'}"></i>
                  ${m.stock>0?`In Stock (${m.stock})`:"Out of Stock"}
                </span>
              </div>
            </div>`).join("")}</div>
          ${meds.length > 5 ? `<button class="pfc-more-btn" onclick="toggleExpand('${p.id}')">
            ${exp?"▲ Show Less":"▼ Show "+(meds.length-5)+" More"}
          </button>` : ""}
        </div>
      </div>`;
  }).join("");
}

function toggleExpand(pharmId) {
  expandMap[pharmId] = !expandMap[pharmId];
  renderPharmFullGrid();
}

// ═══════════════════════════════════════════════
//  ADMIN LOGIN
// ═══════════════════════════════════════════════
function togglePw() {
  const inp = document.getElementById("lgPass");
  const ico = document.getElementById("pwIcon");
  inp.type  = inp.type === "password" ? "text" : "password";
  ico.className = inp.type === "password" ? "fa-solid fa-eye" : "fa-solid fa-eye-slash";
}

function doLogin() {
  const u = document.getElementById("lgUser").value.trim();
  const p = document.getElementById("lgPass").value.trim();
  const found = ADMINS.find(a => a.username === u && a.password === p);
  if (!found) {
    document.getElementById("lgErr").textContent = "❌ Incorrect username or password.";
    return;
  }
  document.getElementById("lgErr").textContent = "";
  currentAdmin = found;
  document.getElementById("adminAvatar").textContent = found.initials;
  document.getElementById("adminName").textContent   = found.name;
  document.getElementById("adminRole").textContent   = found.role;
  document.getElementById("adminNavLabel").textContent = "Dashboard";

  // Show/hide pharmacies tab based on role
  const pharmTab = document.getElementById("adminPharmTab");
  const statsTab = document.getElementById("adminStatsTab");
  if (found.pharmacyId) {
    // Branch admin — hide Pharmacies & Stats tabs, only show their medicines
    if (pharmTab) pharmTab.style.display = "none";
    if (statsTab) statsTab.style.display = "none";
  } else {
    // Super admin — show all tabs
    if (pharmTab) pharmTab.style.display = "";
    if (statsTab) statsTab.style.display = "";
  }

  goTo("admin");
  renderAdminMedTable();
  renderAdminPharmTable();

  const phName = found.pharmacyId
    ? PHARMACIES.find(p2 => p2.id === found.pharmacyId)?.short || ""
    : "All Pharmacies";
  toast(`Welcome, ${found.name}! Managing: ${phName}`, "ok");
}

function doLogout() {
  currentAdmin = null;
  document.getElementById("adminNavLabel").textContent = "Admin";
  ["lgUser","lgPass"].forEach(id => document.getElementById(id).value = "");
  document.getElementById("lgErr").textContent = "";
  goTo("home");
  toast("Logged out successfully.", "ok");
}

// ═══════════════════════════════════════════════
//  ADMIN TABS
// ═══════════════════════════════════════════════
function switchAdminTab(name, btn) {
  document.querySelectorAll(".admin-panel").forEach(p => p.classList.remove("active"));
  document.querySelectorAll(".admin-link").forEach(b => b.classList.remove("active"));
  document.getElementById("apanel-" + name).classList.add("active");
  btn.classList.add("active");
  if (name === "stats") renderAdminStats();
}

// ═══════════════════════════════════════════════
//  ADMIN MED TABLE
//  Branch admins only see/edit their own pharmacy
// ═══════════════════════════════════════════════
function getVisibleMedicines() {
  if (!currentAdmin) return [];
  if (currentAdmin.pharmacyId) {
    // Branch admin: only their store
    return MEDICINES.filter(m => m.pharmacyId === currentAdmin.pharmacyId);
  }
  // Super admin: all
  return MEDICINES;
}

function renderAdminMedTable() {
  const q    = (document.getElementById("adminMedFilter").value || "").toLowerCase();
  const base = getVisibleMedicines();
  const meds = q ? base.filter(m => m.name.toLowerCase().includes(q) || m.category.toLowerCase().includes(q)) : base;
  const ins  = base.filter(m => m.stock > 0).length;

  // Update panel header
  if (currentAdmin && currentAdmin.pharmacyId) {
    const ph = PHARMACIES.find(p => p.id === currentAdmin.pharmacyId);
    document.getElementById("medSummaryLine").textContent =
      `${base.length} medicines at ${ph?.short || ""} · ${ins} in stock`;
    document.getElementById("medPanelTitle").textContent = `Medicine Inventory — ${ph?.short || ""}`;
  } else {
    document.getElementById("medSummaryLine").textContent =
      `${MEDICINES.length} total · ${MEDICINES.filter(m=>m.stock>0).length} in stock · ${MEDICINES.filter(m=>m.stock===0).length} out of stock`;
    document.getElementById("medPanelTitle").textContent = "Medicine Inventory — All Pharmacies";
  }

  document.getElementById("medTableBody").innerHTML = meds.map(m => {
    const ph = PHARMACIES.find(p => p.id === m.pharmacyId);
    return `<tr>
      <td><strong>${m.name}</strong>${m.desc?`<div style="font-size:.72rem;color:var(--text4)">${m.desc}</div>`:""}</td>
      <td>${m.category}</td>
      <td>${ph ? ph.short : "—"}</td>
      <td>₱${(+m.price).toFixed(2)}</td>
      <td><strong>${m.stock}</strong></td>
      <td><span class="stock-badge ${m.stock>0?'sb-in':'sb-out'}">
        <i class="fa-solid ${m.stock>0?'fa-check':'fa-xmark'}"></i>
        ${m.stock>0?"In Stock":"Out of Stock"}
      </span></td>
      <td><div class="tbl-actions">
        <button class="tbl-edit" onclick="openModal('${m.id}')"><i class="fa-solid fa-pen"></i> Edit</button>
        <button class="tbl-del"  onclick="delMed('${m.id}')"><i class="fa-solid fa-trash"></i></button>
      </div></td>
    </tr>`;
  }).join("");
}

// ═══════════════════════════════════════════════
//  ADMIN PHARMACY TABLE (super admin only)
// ═══════════════════════════════════════════════
function renderAdminPharmTable() {
  document.getElementById("pharmTableBody").innerHTML = PHARMACIES.map(p => {
    const cnt = MEDICINES.filter(m => m.pharmacyId === p.id).length;
    const ins  = MEDICINES.filter(m => m.pharmacyId === p.id && m.stock > 0).length;
    const admin = ADMINS.find(a => a.pharmacyId === p.id);
    return `<tr>
      <td><strong>${p.name}</strong></td>
      <td>${p.area}</td>
      <td style="font-size:.77rem">${p.address}</td>
      <td>${p.hours}</td>
      <td>${p.phone}</td>
      <td>
        <span class="stock-badge sb-in">${ins} In Stock</span>
        <span class="stock-badge sb-out" style="margin-left:4px">${cnt-ins} Out</span>
      </td>
      <td style="font-size:.77rem;color:var(--text3)">${admin ? admin.name : "—"}</td>
      <td><a href="${p.directionsUrl}" target="_blank" class="tbl-dir-link"><i class="fa-solid fa-diamond-turn-right"></i> Directions</a></td>
    </tr>`;
  }).join("");
}

// ═══════════════════════════════════════════════
//  ADMIN STATS (super admin)
// ═══════════════════════════════════════════════
function renderAdminStats() {
  const total = MEDICINES.length;
  const ins   = MEDICINES.filter(m => m.stock > 0).length;
  const cats  = {};
  MEDICINES.forEach(m => { cats[m.category] = (cats[m.category]||0)+1; });
  const max = Math.max(...Object.values(cats));

  // Per-pharmacy breakdown
  const pharmBreakdown = PHARMACIES.map(p => {
    const pMeds = MEDICINES.filter(m => m.pharmacyId === p.id);
    const pIns  = pMeds.filter(m => m.stock > 0).length;
    return { name:p.short, total:pMeds.length, ins:pIns };
  });

  document.getElementById("statsCardsGrid").innerHTML = `
    <div class="scard"><div class="scard-label">Total Medicines</div><div class="scard-val">${total}</div><div class="scard-sub">Across all 6 pharmacies</div></div>
    <div class="scard"><div class="scard-label">In Stock</div><div class="scard-val" style="color:var(--green)">${ins}</div><div class="scard-sub">${Math.round(ins/total*100)}% available</div></div>
    <div class="scard"><div class="scard-label">Out of Stock</div><div class="scard-val" style="color:var(--red)">${total-ins}</div><div class="scard-sub">${Math.round((total-ins)/total*100)}% unavailable</div></div>
    <div class="scard"><div class="scard-label">Pharmacies</div><div class="scard-val">${PHARMACIES.length}</div></div>
    <div class="scard"><div class="scard-label">Categories</div><div class="scard-val">${Object.keys(cats).length}</div></div>
    <div class="scard"><div class="scard-label">Avg / Pharmacy</div><div class="scard-val">${Math.round(total/PHARMACIES.length)}</div></div>`;

  document.getElementById("statsChartCard").innerHTML = `
    <h4>Medicines by Category</h4>
    ${Object.entries(cats).sort((a,b)=>b[1]-a[1]).map(([cat,cnt])=>`
      <div class="chart-row">
        <div class="chart-label">${cat}</div>
        <div class="chart-bar-bg"><div class="chart-bar" style="width:${Math.round(cnt/max*100)}%"></div></div>
        <div class="chart-val">${cnt}</div>
      </div>`).join("")}
    <h4 style="margin-top:18px">Stock per Pharmacy</h4>
    ${pharmBreakdown.map(pb => `
      <div class="chart-row">
        <div class="chart-label">${pb.name}</div>
        <div class="chart-bar-bg"><div class="chart-bar" style="width:${Math.round(pb.ins/pb.total*100)}%;background:linear-gradient(90deg,var(--green),var(--green-l))"></div></div>
        <div class="chart-val" style="width:60px;font-size:.72rem">${pb.ins}/${pb.total}</div>
      </div>`).join("")}`;
}

// ═══════════════════════════════════════════════
//  MEDICINE MODAL
// ═══════════════════════════════════════════════
function openModal(medId) {
  const pharmSel = document.getElementById("fPharm");

  // Branch admin can only add to their own pharmacy
  const allowedPharms = currentAdmin && currentAdmin.pharmacyId
    ? PHARMACIES.filter(p => p.id === currentAdmin.pharmacyId)
    : PHARMACIES;

  pharmSel.innerHTML = allowedPharms.map(p => `<option value="${p.id}">${p.name}</option>`).join("");
  pharmSel.disabled  = allowedPharms.length === 1; // lock if branch admin

  if (medId) {
    const m = MEDICINES.find(x => x.id === medId);
    if (!m) return;
    // Branch admin cannot edit other pharmacy's meds
    if (currentAdmin && currentAdmin.pharmacyId && m.pharmacyId !== currentAdmin.pharmacyId) {
      toast("You can only edit medicines in your own pharmacy.", "err"); return;
    }
    document.getElementById("editingId").value = medId;
    document.getElementById("modalTitle").textContent = "Edit Medicine";
    document.getElementById("fName").value  = m.name;
    document.getElementById("fCat").value   = m.category;
    document.getElementById("fPharm").value = m.pharmacyId;
    document.getElementById("fPrice").value = m.price;
    document.getElementById("fQty").value   = m.stock;
    document.getElementById("fDesc").value  = m.desc || "";
  } else {
    document.getElementById("editingId").value = "";
    document.getElementById("modalTitle").textContent = "Add Medicine";
    ["fName","fPrice","fQty","fDesc"].forEach(id => document.getElementById(id).value = "");
    document.getElementById("fCat").value   = "";
    document.getElementById("fPharm").value = allowedPharms[0]?.id || "";
  }
  checkStockAlert();
  document.getElementById("medModal").classList.add("open");
}

function closeModal() { document.getElementById("medModal").classList.remove("open"); }

function checkStockAlert() {
  const qty = parseInt(document.getElementById("fQty").value, 10);
  document.getElementById("stockAlert").style.display = qty === 0 ? "flex" : "none";
}

function saveMedicine() {
  const name  = document.getElementById("fName").value.trim();
  const cat   = document.getElementById("fCat").value;
  const phId  = document.getElementById("fPharm").value;
  const price = parseFloat(document.getElementById("fPrice").value);
  const qty   = parseInt(document.getElementById("fQty").value, 10);
  const desc  = document.getElementById("fDesc").value.trim();
  const eId   = document.getElementById("editingId").value;

  if (!name||!cat||!phId||isNaN(price)||isNaN(qty)) { toast("Please fill all required fields.","err"); return; }
  if (price < 0 || qty < 0) { toast("Price and quantity must be 0 or more.","err"); return; }

  // Branch admin guard
  if (currentAdmin && currentAdmin.pharmacyId && phId !== currentAdmin.pharmacyId) {
    toast("You can only manage medicines for your own pharmacy.", "err"); return;
  }

  if (eId) {
    const i = MEDICINES.findIndex(m => m.id === eId);
    if (i > -1) MEDICINES[i] = {...MEDICINES[i], name, category:cat, pharmacyId:phId, price, stock:qty, desc};
    toast("Medicine updated!", "ok");
  } else {
    MEDICINES.push({ id:genMedId(), name, category:cat, pharmacyId:phId, price, stock:qty, desc });
    toast("Medicine added!", "ok");
  }

  closeModal();
  renderAdminMedTable();
  renderAdminPharmTable();
  renderPharmFullGrid();
  renderPharmPreviewGrid();
  renderMapSidebar();
  renderStats();
}

function delMed(id) {
  const m = MEDICINES.find(x => x.id === id);
  if (!m) return;
  if (currentAdmin && currentAdmin.pharmacyId && m.pharmacyId !== currentAdmin.pharmacyId) {
    toast("You can only delete medicines in your own pharmacy.", "err"); return;
  }
  if (!confirm(`Delete "${m.name}"? This cannot be undone.`)) return;
  MEDICINES = MEDICINES.filter(x => x.id !== id);
  renderAdminMedTable();
  renderPharmFullGrid();
  renderPharmPreviewGrid();
  renderStats();
  toast("Medicine deleted.", "ok");
}

// ═══════════════════════════════════════════════
//  HELPERS
// ═══════════════════════════════════════════════
function closeDropdowns() {
  document.querySelectorAll(".search-dropdown").forEach(d => { d.classList.remove("open"); d.innerHTML = ""; });
}
function esc(s) {
  return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}
function hi(text, q) {
  if (!q) return text;
  return text.replace(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")})`, "gi"), `<mark>$1</mark>`);
}
function toast(msg, type) {
  const box = document.getElementById("toastBox");
  const el  = document.createElement("div");
  el.className  = "toast " + (type||"");
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}
