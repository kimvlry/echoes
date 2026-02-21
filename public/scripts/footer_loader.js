document.addEventListener('DOMContentLoaded', () => {
    const footerContainer = document.getElementById('site-footer');
    if (!footerContainer) return;
    const isInPagesFolder = window.location.pathname.includes('/pages/');
    const basePath = isInPagesFolder ? '..' : '.';
    fetch(`${basePath}/common/footer.html`)
        .then(response => response.text())
        .then(html => {
            footerContainer.innerHTML = html;
        });
});
