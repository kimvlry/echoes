(function() {
    window.addEventListener('load', () => {
        setTimeout(() => {
            const perf = performance.timing;
            const loadTime = perf.loadEventEnd - perf.navigationStart;

            const footer = document.querySelector('footer');
            if (footer) {
                const stats = document.createElement('p');
                stats.textContent = `Page loaded in ${loadTime} ms`;
                stats.style.fontSize = '10px';
                stats.style.color = '#888';
                footer.appendChild(stats);
            }
        }, 50);
    });
})();

(function() {
    const navLinks = document.querySelectorAll('button, .btn');

    navLinks.forEach(link => {
        link.addEventListener('mouseenter', () => {
            link.style.color = '#ff0782';
        });
        link.addEventListener('mouseleave', () => {
            link.style.color = '';
        });
    });
})();

const submitButton = document.querySelector('.btn--shimmer');
if (submitButton) {
    submitButton.addEventListener('click', () => {
        window.location.href = '/card-constructor';
    });
}
