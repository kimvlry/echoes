document.addEventListener('DOMContentLoaded', () => {
    fetch('/common/nav.html')
        .then(response => response.text())
        .then(data => {
            document.body.insertAdjacentHTML('afterbegin', data);
            highlightActivePage();
        })
        .catch(error => console.error('Error loading nav:', error));

    function highlightActivePage() {
        const currentPage = document.location.pathname.split('/').pop();
        const links = document.querySelectorAll('.nav__link');

        links.forEach(link => {
            const linkPage = link.getAttribute('href').split('/').pop();
            if (currentPage === linkPage) {
                link.classList.add('active');
            }
        });
    }
});