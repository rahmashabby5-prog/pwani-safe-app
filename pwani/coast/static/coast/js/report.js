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

function getCategoryDisplayName(cat) {
    const names = {
        'plastic_waste': 'Plastic Waste',
        'mixed_litter': 'Mixed Beach Litter',
        'fishing_waste': 'Fishing Waste',
        'oil_contamination': 'Oil-like Contamination',
        'sewage_discharge': 'Sewage Discharge',
        'other': 'Other Pollution'
    };
    return names[cat] || cat;
}

aiBtn.addEventListener('click', async () => {
    const photoFile = photoInput.files[0];

    if (!photoFile) {
        alert('Please upload a photo first for AI analysis');
        return;
    }

    aiBtn.disabled = true;
    aiBtn.textContent = 'AI Analyzing...';
    aiResult.style.display = 'none';

    try {
        const formData = new FormData();
        formData.append('photo', photoFile);

        const response = await fetch('/api/analyze-incident-photo/', {
            method: 'POST',
            body: formData,
            headers: {
                // Include CSRF token if available on page
                'X-CSRFToken': document.querySelector('[name=csrfmiddlewaretoken]')?.value || ''
            }
        });

        if (!response.ok) {
            throw new Error('Server responded with an error');
        }

        const data = await response.json();

        if (data.status === 'success') {
            const aiCategoryField = document.getElementById('aiCategory');
            const aiConfidenceField = document.getElementById('aiConfidence');
            const pollutionTypeDropdown = document.getElementById('pollutionType');

            if (aiCategoryField) aiCategoryField.value = data.category;
            if (aiConfidenceField) aiConfidenceField.value = data.confidence;
            if (pollutionTypeDropdown) pollutionTypeDropdown.value = data.category;

            aiText.innerHTML = `
                <strong>Suggested category:</strong> ${getCategoryDisplayName(data.category)}<br>
                <strong>Confidence:</strong> ${data.confidence}%<br>
                <strong>AI Analysis:</strong> ${data.explanation}
                ${data.alternative ? `<br><strong>Alternative:</strong> ${getCategoryDisplayName(data.alternative)}` : ''}
            `;
            aiResult.style.display = 'block';
        } else {
            alert('AI analysis failed: ' + (data.error || 'Unknown error'));
        }
    } catch (error) {
        console.error('Error during AI analysis:', error);
        alert('An error occurred while communicating with the AI service. Please try again.');
    } finally {
        aiBtn.disabled = false;
        aiBtn.textContent = 'AI Suggest Category';
    }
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
