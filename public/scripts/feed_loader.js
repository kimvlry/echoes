document.addEventListener('DOMContentLoaded', () => {
    const feed = document.querySelector('.posts-feed');
    if (!feed) {
        return;
    }

    const cards = Array.from(feed.querySelectorAll('.post-link'));
    if (!cards.length) {
        cards.push(...Array.from(feed.querySelectorAll('.post.card')));
    }
    feed.innerHTML = '';

    const preloader = document.createElement('div');
    preloader.className = 'preloader';
    preloader.textContent = 'Loading...';
    feed.insertAdjacentElement('afterend', preloader);

    const batchSize = 6;
    let currentIndex = 0;

    const loadBatch = async () => {
        if (currentIndex >= cards.length) {
            preloader.textContent = '';
            return false;
        }

        const fragment = document.createDocumentFragment();
        const maxIndex = Math.min(currentIndex + batchSize, cards.length);

        for (let i = currentIndex; i < maxIndex; i += 1) {
            fragment.appendChild(cards[i]);
        }

        currentIndex = maxIndex;
        feed.appendChild(fragment);

        if (currentIndex >= cards.length) {
            preloader.textContent = '';
            return false;
        }

        preloader.textContent = 'Loading...';
        return true;
    };

    const observer = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) {
            return;
        }

        loadBatch().then((hasMore) => {
            if (!hasMore) {
                observer.disconnect();
            }
        });
    }, { rootMargin: '220px 0px' });

    observer.observe(preloader);

    loadBatch().then((hasMore) => {
        if (!hasMore) {
            observer.disconnect();
        }
    });
});
