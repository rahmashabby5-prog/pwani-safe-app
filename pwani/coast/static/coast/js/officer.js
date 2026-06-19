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

    renderHotspotStrip(hotspotStrip, reports);

    if (!window.L) {
        renderStaticMap(fallbackElement, reports);
        return;
    }

    fallbackElement.classList.add('is-hidden');

    const map = L.map(mapElement, {
        zoomControl: true,
        scrollWheelZoom: false,
    }).setView([-4.05, 39.72], 8);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const bounds = [];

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

        const icon = L.divIcon({
            className: '',
            html: `<span class="pollution-marker ${severityClass}" aria-hidden="true"></span>`,
            iconSize: [26, 26],
            iconAnchor: [13, 26],
        });

        const marker = L.marker(coordinates, { icon }).addTo(map);
        marker.bindPopup(`
            <div class="pollution-popup">
                <strong>${escapeHtml(report.case_number)} - ${escapeHtml(report.pollution_type)}</strong>
                <span>${escapeHtml(report.location)}</span>
                <span>Severity: ${escapeHtml(report.severity)}</span>
                <span>Status: ${escapeHtml(report.status)}</span>
            </div>
        `);
        bounds.push(coordinates);
    });

    if (bounds.length > 1) {
        map.fitBounds(bounds, { padding: [32, 32], maxZoom: 11 });
    } else if (bounds.length === 1) {
        map.setView(bounds[0], 12);
    }

    setTimeout(() => map.invalidateSize(), 100);
});

function renderHotspotStrip(container, reports) {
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

        return `<span class="hotspot-chip ${severityClass}">${escapeHtml(label)} - ${escapeHtml(report.severity)}</span>`;
    }).join('');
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
