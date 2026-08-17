document.addEventListener('DOMContentLoaded', () => {
    const mapElement = document.getElementById('pollutionMap');
    const fallbackElement = document.getElementById('mapFallback');
    const dataElement = document.getElementById('mapReportData');
    const hotspotStrip = document.getElementById('hotspotStrip');

    if (!mapElement || !fallbackElement || !dataElement) {
        return;
    }

    let reports = [];
    try {
        reports = JSON.parse(dataElement.textContent);
    } catch (error) {
        fallbackElement.innerHTML = '<strong>Map data unavailable</strong><span>Please refresh the dashboard.</span>';
        return;
    }

    if (!reports.length) {
        fallbackElement.innerHTML = '<strong>No active hotspots</strong><span>Resolved reports are hidden from live tracking.</span>';
        return;
    }

    const markerRegistry = {};

    if (!window.L) {
        renderStaticMap(fallbackElement, reports);
        return;
    }

    fallbackElement.classList.add('is-hidden');

    // Initialize Map with custom options
    const map = L.map(mapElement, {
        zoomControl: true,
        scrollWheelZoom: false,
    }).setView([-4.05, 39.72], 8);

    // Beautiful base maps (layers)
    const voyager = L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://carto.com/">CARTO</a>'
    });

    const darkMatter = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://carto.com/">CARTO</a>'
    });

    const satellite = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 19,
        attribution: '&copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
    });

    // Add default tile layer
    voyager.addTo(map);

    // Register base maps control
    const baseMaps = {
        "Voyager (Light)": voyager,
        "Dark Matter (Dark)": darkMatter,
        "Satellite View": satellite
    };
    L.control.layers(baseMaps, null, { position: 'topright' }).addTo(map);

    const bounds = [];

    // Helper to select emojis for pollution types
    function getPollutionEmoji(typeLabel) {
        const type = String(typeLabel || '').toLowerCase();
        if (type.includes('oil')) return '🛢️';
        if (type.includes('plastic')) return '🥤';
        if (type.includes('litter') || type.includes('mixed')) return '🚮';
        if (type.includes('fish')) return '🎣';
        if (type.includes('sewage')) return '☣️';
        if (type.includes('chemical')) return '🧪';
        if (type.includes('water')) return '🌊';
        if (type.includes('air')) return '💨';
        if (type.includes('noise')) return '🔊';
        return '⚠️';
    }

    reports.forEach((report) => {
        const coordinates = report.coordinates;
        if (!Array.isArray(coordinates) || coordinates.length !== 2) {
            return;
        }

        const severityClass = report.severity_key === 'critical'
            ? 'critical'
            : report.severity_key === 'high'
                ? 'high'
                : 'active';

        const emoji = getPollutionEmoji(report.pollution_type);

        const icon = L.divIcon({
            className: '',
            html: `
                <div class="custom-marker-container ${severityClass}">
                    <div class="marker-pulse-ring"></div>
                    <div class="custom-marker-pin">
                        <span>${emoji}</span>
                    </div>
                </div>
            `,
            iconSize: [32, 32],
            iconAnchor: [16, 32],
            popupAnchor: [0, -32]
        });

        const marker = L.marker(coordinates, { icon }).addTo(map);
        
        // Prepare Popup content card
        const photoHtml = report.photo_url 
            ? `<img class="map-popup-img" src="${escapeHtml(report.photo_url)}" alt="Pollution incident photo">` 
            : '';
            
        const popupContent = `
            <div class="map-popup-card">
                ${photoHtml}
                <div class="map-popup-header ${severityClass}">
                    <b>#${escapeHtml(report.case_number)}</b>
                    <span>${escapeHtml(report.severity)}</span>
                </div>
                <div class="map-popup-body">
                    <div class="location">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="vertical-align: middle; margin-right: 2px;">
                            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                            <circle cx="12" cy="10" r="3"></circle>
                        </svg>
                        ${escapeHtml(report.display_location || report.location)}
                    </div>
                    <div><b>Type:</b> ${escapeHtml(report.pollution_type)}</div>
                    <div class="details"><b>Status:</b> <span class="status-badge ${escapeHtml(report.status.toLowerCase().replace(' ', '_'))}">${escapeHtml(report.status)}</span></div>
                </div>
            </div>
        `;

        marker.bindPopup(popupContent);
        bounds.push(coordinates);

        // Registry for programmatic actions
        markerRegistry[report.case_number] = marker;
    });

    if (bounds.length > 1) {
        map.fitBounds(bounds, { padding: [32, 32], maxZoom: 11 });
    } else if (bounds.length === 1) {
        map.setView(bounds[0], 12);
    }

    setTimeout(() => map.invalidateSize(), 100);

    // Function to pan/zoom map to specific incident and open popup
    function focusOnIncident(caseNumber) {
        const marker = markerRegistry[caseNumber];
        if (marker) {
            const coords = marker.getLatLng();
            map.flyTo(coords, 13, {
                animate: true,
                duration: 1.2
            });
            marker.openPopup();
        }
    }

    // Render hotspot strip
    renderHotspotStrip(hotspotStrip, reports, focusOnIncident);

    // Bind Locate buttons in the table
    document.querySelectorAll('.locate-map-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const caseNum = btn.getAttribute('data-case');
            focusOnIncident(caseNum);
            
            // Scroll smoothly to map card
            const trackingSection = document.getElementById('tracking');
            if (trackingSection) {
                trackingSection.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });
});

function renderHotspotStrip(container, reports, clickCallback) {
    if (!container) {
        return;
    }

    container.innerHTML = reports.map((report) => {
        const severityClass = report.severity_key === 'critical'
            ? 'critical'
            : report.severity_key === 'high'
                ? 'high'
                : 'active';
        const label = report.display_location || report.location || 'Hotspot';

        return `<span class="hotspot-chip ${severityClass}" data-case="${escapeHtml(report.case_number)}">${escapeHtml(label)} - ${escapeHtml(report.severity)}</span>`;
    }).join('');

    // Attach click listeners to chips
    container.querySelectorAll('.hotspot-chip').forEach(chip => {
        chip.addEventListener('click', () => {
            const caseNum = chip.getAttribute('data-case');
            if (clickCallback) {
                clickCallback(caseNum);
            }
        });
    });
}

function renderStaticMap(container, reports) {
    const validReports = reports.filter((report) => {
        return Array.isArray(report.coordinates) && report.coordinates.length === 2;
    });

    if (!validReports.length) {
        container.innerHTML = '<strong>No mapped hotspots</strong><span>Add GPS coordinates or a known coastal location.</span>';
        return;
    }

    const lats = validReports.map((report) => Number(report.coordinates[0]));
    const lngs = validReports.map((report) => Number(report.coordinates[1]));
    let minLat = Math.min(...lats);
    let maxLat = Math.max(...lats);
    let minLng = Math.min(...lngs);
    let maxLng = Math.max(...lngs);

    if (minLat === maxLat) {
        minLat -= 0.15;
        maxLat += 0.15;
    }
    if (minLng === maxLng) {
        minLng -= 0.15;
        maxLng += 0.15;
    }

    const pins = validReports.map((report) => {
        const lat = Number(report.coordinates[0]);
        const lng = Number(report.coordinates[1]);
        const left = clamp(14 + ((lng - minLng) / (maxLng - minLng)) * 72, 10, 86);
        const top = clamp(86 - ((lat - minLat) / (maxLat - minLat)) * 72, 12, 88);
        const severityClass = report.severity_key === 'critical'
            ? 'critical'
            : report.severity_key === 'high'
                ? 'high'
                : 'active';

        return `
            <button class="fallback-pin ${severityClass}" style="left: ${left}%; top: ${top}%;" aria-label="${escapeHtml(report.case_number)} ${escapeHtml(report.display_location || report.location)}">
                <span class="fallback-tooltip">
                    <b>${escapeHtml(report.case_number)}</b><br>
                    ${escapeHtml(report.pollution_type)}<br>
                    ${escapeHtml(report.display_location || report.location)} - ${escapeHtml(report.severity)}
                </span>
            </button>
        `;
    }).join('');

    container.innerHTML = `<div class="fallback-map">${pins}</div>`;
}

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

function escapeHtml(value) {
    return String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
