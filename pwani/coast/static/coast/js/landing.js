const reportBtn = document.getElementById('reportNowBtn');

if (reportBtn) {
    reportBtn.addEventListener('click', (event) => {
        event.preventDefault();
        window.location.href = '/report/';
    });
}
