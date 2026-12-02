// 1. Initialize the Map (Centered on Cagayan de Oro City)
const map = L.map('map').setView([8.4822, 124.6472], 14);

// Load free OpenStreetMap tiles
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '© OpenStreetMap contributors'
}).addTo(map);

// 2. Simulated Flood & Road Closure Dataset
// (In production, you would fetch this JSON from your backend or TomTom/NWS API)
const floodIncidents = [
  {
    id: 1,
    streetName: "CM Recto Avenue (Limketkai Underpass)",
    keywords: ["recto", "limketkai", "underpass", "cm recto"],
    coords: [8.4846, 124.6562],
    severity: "closed", // 'closed' or 'caution'
    statusLabel: "Impassable / Road Closed",
    waterDepth: "4.5 feet (Waist-to-chest deep)",
    lastUpdated: "4 mins ago",
    detourDescription: "Divert via Rosario Crescent to Julio Pacana St.",
    detourPath: [
      [8.4855, 124.6525],
      [8.4815, 124.6540],
      [8.4818, 124.6590],
      [8.4842, 124.6605]
    ]
  },
  {
    id: 2,
    streetName: "Don Apolinar Velez St (Divisoria Section)",
    keywords: ["velez", "divisoria", "apolinar"],
    coords: [8.4775, 124.6458],
    severity: "caution",
    statusLabel: "Passable with Caution",
    waterDepth: "1.2 feet (Gutter-to-knee deep)",
    lastUpdated: "9 mins ago",
    detourDescription: "Use Corrales Avenue parallel route for lighter vehicles.",
    detourPath: [
      [8.4805, 124.6458],
      [8.4805, 124.6485],
      [8.4745, 124.6485],
      [8.4745, 124.6458]
    ]
  },
  {
    id: 3,
    streetName: "Kauswagan Highway (Near Savemore)",
    keywords: ["kauswagan", "highway", "savemore"],
    coords: [8.4960, 124.6365],
    severity: "closed",
    statusLabel: "Impassable / Road Closed",
    waterDepth: "3.2 feet (Stalled vehicles reported)",
    lastUpdated: "2 mins ago",
    detourDescription: "Take Rodolfo Neri Pelaez Blvd through Carmen bypass.",
    detourPath: [
      [8.4985, 124.6395],
      [8.4940, 124.6320],
      [8.4890, 124.6345]
    ]
  }
];

let activeDetourLine = null;
const markers = {};

// 3. Helper to Create Custom Colored Markers
function createFloodIcon(severity) {
  const color = severity === 'closed' ? '#dc2626' : '#f97316';
  return L.divIcon({
    className: 'custom-flood-pin',
    html: `<div style="
      background-color: ${color};
      width: 24px;
      height: 24px;
      border-radius: 50%;
      border: 3px solid white;
      box-shadow: 0 2px 6px rgba(0,0,0,0.4);
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-weight: bold;
      font-size: 14px;
    ">!</div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12]
  });
}

// 4. Plot Flood Markers on the Map
floodIncidents.forEach((incident) => {
  const marker = L.marker(incident.coords, {
    icon: createFloodIcon(incident.severity)
  }).addTo(map);

  // Acceptance Criteria 2: Click/Tap Warning Icon -> Show Summary Card
  marker.on('click', () => {
    selectIncident(incident);
  });

  markers[incident.id] = marker;
});

// 5. Render Summary Card & Handle Detour Highlighting
function selectIncident(incident) {
  // Center map on the selected flooded area
  map.flyTo(incident.coords, 16, { duration: 0.8 });

  // Remove any previously drawn detour line
  if (activeDetourLine) {
    map.removeLayer(activeDetourLine);
    activeDetourLine = null;
  }

  const detailsPanel = document.getElementById('details-panel');
  detailsPanel.classList.remove('empty-state');

  const badgeClass = incident.severity === 'closed' ? 'status-closed' : 'status-caution';

  detailsPanel.innerHTML = `
    <span class="status-tag ${badgeClass}">${incident.statusLabel}</span>
    <h2>${incident.streetName}</h2>
    <div class="meta-row"><strong>Est. Water Depth:</strong> ${incident.waterDepth}</div>
    <div class="meta-row"><strong>Last Updated:</strong> ${incident.lastUpdated}</div>
    
    <div class="detour-box">
      <div class="meta-row"><strong>Safe Alternative:</strong> ${incident.detourDescription}</div>
      <button id="show-detour-btn" class="btn-detour">Highlight Safe Detour on Map</button>
    </div>
  `;

  // Acceptance Criteria 3: Highlight Safe Alternative Detour
  document.getElementById('show-detour-btn').addEventListener('click', () => {
    highlightDetour(incident.detourPath);
  });
}

function highlightDetour(latLngArray) {
  if (activeDetourLine) {
    map.removeLayer(activeDetourLine);
  }

  activeDetourLine = L.polyline(latLngArray, {
    color: '#16a34a',
    weight: 6,
    opacity: 0.9,
    dashArray: '10, 6'
  }).addTo(map);

  // Zoom map to fit the entire detour route clearly
  map.fitBounds(activeDetourLine.getBounds(), { padding: [50, 50] });
}

// 6. Acceptance Criteria 1: Search Bar Functionality
function handleSearch(queryText) {
  const cleanQuery = queryText.trim().toLowerCase();
  if (!cleanQuery) return;

  const match = floodIncidents.find((item) =>
    item.streetName.toLowerCase().includes(cleanQuery) ||
    item.keywords.some((kw) => kw.includes(cleanQuery))
  );

  if (match) {
    selectIncident(match);
  } else {
    const detailsPanel = document.getElementById('details-panel');
    detailsPanel.classList.remove('empty-state');
    detailsPanel.innerHTML = `
      <span class="status-tag" style="background:#dcfce7; color:#166534;">No Active Flood Reports</span>
      <h2>"${queryText}"</h2>
      <p style="font-size:0.88rem; color:#475569; margin-top:6px;">
        No severe flooding or road closures are currently reported for this search. Exercise normal wet-weather caution.
      </p>
    `;
  }
}

// Form submit listener
document.getElementById('search-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const inputVal = document.getElementById('route-search').value;
  handleSearch(inputVal);
});

// Quick filter chip buttons
document.querySelectorAll('.chip').forEach((button) => {
  button.addEventListener('click', () => {
    const query = button.getAttribute('data-query');
    document.getElementById('route-search').value = query;
    handleSearch(query);
  });
});