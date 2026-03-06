document.addEventListener('DOMContentLoaded', () => {
    const feed = document.querySelector('.posts-feed');
    if (!feed) {
        return;
    }

    const serverCards = Array.from(feed.querySelectorAll('.post.card'));

    const normalizeCard = (raw) => {
        if (!raw || typeof raw !== 'object') {
            return null;
        }

        const recipient = String(raw.recipient || raw.title || 'Anonymous').trim();
        const text = String(raw.text || raw.body || '').trim();
        const colorClass = String(raw.colorClass || raw.color || 'bg-white').trim() || 'bg-white';

        if (!text) {
            return null;
        }

        return { recipient, text, colorClass };
    };

    const createCardElement = ({ recipient, text, colorClass }) => {
        const card = document.createElement('article');
        card.className = `post card ${colorClass}`;

        const title = document.createElement('h2');
        title.className = 'post__title';
        title.textContent = recipient;

        const body = document.createElement('div');
        body.className = 'post__body';

        const textNode = document.createElement('p');
        textNode.className = 'post__text';
        textNode.textContent = text;

        body.appendChild(textNode);
        card.appendChild(title);
        card.appendChild(body);

        return card;
    };

    const storedCards = (JSON.parse(localStorage.getItem('userCards')) || [])
        .map(normalizeCard)
        .filter(Boolean)
        .map(createCardElement);

    const cards = [...storedCards, ...serverCards];
    feed.innerHTML = '';

    const preloader = document.createElement('div');
    preloader.className = 'preloader';
    preloader.textContent = 'Loading more messages...';
    feed.insertAdjacentElement('afterend', preloader);

    const batchSize = 6;
    const remoteBatchSize = 12;
    let currentIndex = 0;
    let remoteOffset = 0;
    let isRemoteLoading = false;
    let remoteExhausted = false;

    const randomColor = () => {
        const colors = ['bg-cian', 'bg-green', 'bg-blue', 'bg-yellow', 'bg-orange', 'bg-purple', 'bg-pink', 'bg-gray'];
        return colors[Math.floor(Math.random() * colors.length)];
    };

    const fetchRemoteCards = async () => {
        if (isRemoteLoading || remoteExhausted) {
            return false;
        }

        isRemoteLoading = true;
        preloader.textContent = 'Loading more messages...';

        try {
            const response = await fetch(`https://jsonplaceholder.typicode.com/posts?_start=${remoteOffset}&_limit=${remoteBatchSize}`);
            if (!response.ok) {
                throw new Error(`Failed to load posts: ${response.status}`);
            }

            const posts = await response.json();
            if (!Array.isArray(posts) || posts.length === 0) {
                remoteExhausted = true;
                return false;
            }

            remoteOffset += posts.length;

            const remoteCards = posts.map((post) => createCardElement({
                recipient: (post.title || 'Anonymous').slice(0, 40),
                text: post.body || '',
                colorClass: randomColor()
            }));

            cards.push(...remoteCards);
            return true;
        } catch (error) {
            console.error(error);
            remoteExhausted = true;
            preloader.textContent = 'Unable to load new messages';
            return false;
        } finally {
            isRemoteLoading = false;
        }
    };

    const loadBatch = async () => {
        if (currentIndex >= cards.length) {
            const hasRemoteCards = await fetchRemoteCards();
            if (!hasRemoteCards && currentIndex >= cards.length) {
                preloader.textContent = '';
                return false;
            }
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

        preloader.textContent = 'Loading more messages...';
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
