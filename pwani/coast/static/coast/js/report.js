// PwaniSafe reporting form interactions

const photoInput = document.getElementById('photoUpload');
const uploadArea = document.getElementById('photoUploadArea');
const placeholder = document.getElementById('uploadPlaceholder');
const preview = document.getElementById('photoPreview');
const previewImage = document.getElementById('previewImage');
const removePhotoBtn = document.getElementById('removePhoto');
const uploadTrigger = document.getElementById('uploadTrigger');

uploadArea.addEventListener('click', () => {
    photoInput.click();
});

if (uploadTrigger) {
    uploadTrigger.addEventListener('click', () => {
        photoInput.click();
    });
}

photoInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file && (file.type === 'image/jpeg' || file.type === 'image/png')) {
        const reader = new FileReader();
        reader.onload = (event) => {
            previewImage.src = event.target.result;
            placeholder.style.display = 'none';
            preview.style.display = 'inline-block';
        };
        reader.readAsDataURL(file);
    } else {
        alert('Please upload a valid JPG or PNG file');
    }
});

removePhotoBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    photoInput.value = '';
    placeholder.style.display = 'block';
    preview.style.display = 'none';
    previewImage.src = '#';
});

const aiBtn = document.getElementById('aiSuggestBtn');
const aiResult = document.getElementById('aiResult');
const aiText = document.getElementById('aiSuggestionText');

aiBtn.addEventListener('click', async () => {
    const photoFile = photoInput.files[0];

    if (!photoFile) {
        alert('Please upload a photo first for AI analysis');
        return;
    }

    aiBtn.disabled = true;
    aiBtn.textContent = 'AI Analyzing...';

    setTimeout(() => {
        const mockCategories = [
            { category: 'Plastic Waste', confidence: 78, alt: 'Mixed Litter' },
            { category: 'Oil Contamination', confidence: 82, alt: 'Chemical Spill' },
            { category: 'Sewage Discharge', confidence: 75, alt: 'Organic Waste' },
            { category: 'Fishing Waste', confidence: 71, alt: 'Plastic Waste' }
        ];

        const randomResult = mockCategories[Math.floor(Math.random() * mockCategories.length)];

        const categoryMap = {
            'Plastic Waste': 'plastic_waste',
            'Oil Contamination': 'oil_contamination',
            'Sewage Discharge': 'sewage_discharge',
            'Fishing Waste': 'fishing_waste'
        };
        const mappedCategory = categoryMap[randomResult.category] || 'other';

        const aiCategoryField = document.getElementById('aiCategory');
        const aiConfidenceField = document.getElementById('aiConfidence');
        const pollutionTypeDropdown = document.getElementById('pollutionType');

        if (aiCategoryField) aiCategoryField.value = mappedCategory;
        if (aiConfidenceField) aiConfidenceField.value = randomResult.confidence;
        if (pollutionTypeDropdown) pollutionTypeDropdown.value = mappedCategory;

        aiText.innerHTML = `
            <strong>Suggested category:</strong> ${randomResult.category}<br>
            <strong>Confidence:</strong> ${randomResult.confidence}%<br>
            <strong>Alternative:</strong> ${randomResult.alt} (15%)
        `;
        aiResult.style.display = 'block';

        aiBtn.disabled = false;
        aiBtn.textContent = 'AI Suggest Category';
    }, 1500);
});

const locationBtn = document.getElementById('useMyLocationBtn');
const locationInput = document.getElementById('location');

locationBtn.addEventListener('click', () => {
    if (navigator.geolocation) {
        locationBtn.textContent = 'Getting location...';
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const lat = position.coords.latitude.toFixed(6);
                const lng = position.coords.longitude.toFixed(6);
                locationInput.value = `${lat}, ${lng}`;
                locationBtn.textContent = 'Location captured!';
                setTimeout(() => {
                    locationBtn.textContent = 'Use My Location';
                }, 2000);
            },
            () => {
                alert('Unable to get location. Please enter manually.');
                locationBtn.textContent = 'Use My Location';
            }
        );
    } else {
        alert('Geolocation is not supported by your browser');
    }
});

const form = document.getElementById('pollutionReportForm');
const successMsg = document.getElementById('successMessage');
const caseNumberSpan = document.getElementById('caseNumber');

form.addEventListener('submit', async (e) => {
    const pollutionType = document.getElementById('pollutionType').value;
    const location = document.getElementById('location').value;
    const severity = document.querySelector('input[name="severity"]:checked');
    const description = document.getElementById('description').value;
    const reporterType = document.getElementById('reporterType').value;

    if (!pollutionType) {
        e.preventDefault();
        alert('Please select a pollution type');
        return;
    }
    if (!location) {
        e.preventDefault();
        alert('Please provide a location');
        return;
    }
    if (!description) {
        e.preventDefault();
        alert('Please provide a description');
        return;
    }
    if (!severity) {
        e.preventDefault();
        alert('Please select a severity level');
        return;
    }
    if (!reporterType) {
        e.preventDefault();
        alert('Please select your reporter type');
        return;
    }
    if (!photoInput.files[0]) {
        e.preventDefault();
        alert('Please upload a photo');
        return;
    }
});
