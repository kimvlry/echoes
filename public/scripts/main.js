(function() {
    window.addEventListener('load', () => {
        setTimeout(() => {
            const perf = performance.timing;
            const loadTime = perf.loadEventEnd - perf.navigationStart;

            const stats = document.getElementById('perf-stats');
            if (stats) {
                const server = stats.dataset.serverElapsed;
                const serverText = server ? `Server: ${server} ms` : 'Server: -';
                stats.textContent = `${serverText} · Client: ${loadTime} ms`;
            }
        }, 50);
    });
})();

(function() {
    const navLinks = document.querySelectorAll('button, .btn, .auth-menu__link');

    navLinks.forEach(link => {
        link.addEventListener('mouseenter', () => {
            link.style.color = '#ff0782';
        });
        link.addEventListener('mouseleave', () => {
            link.style.color = '';
        });
    });
})();
