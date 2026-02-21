document.addEventListener('DOMContentLoaded', () => {
    const feed = document.querySelector('.posts-feed');
    if (!feed) return;

    const preloader = document.createElement('div');
    preloader.className = 'preloader';
    preloader.textContent = 'Loading...';
    feed.appendChild(preloader);

    const savedCards = JSON.parse(localStorage.getItem('userCards')) || [];
    const batchSize = 6;
    let currentIndex = 0;

    function renderCard(data) {
        const cardEl = document.createElement('article');
        cardEl.className = `post card ${data.color || 'bg-white'}`;

        const cardTitle = document.createElement('h2');
        cardTitle.className = 'post__title';
        cardTitle.textContent = data.title;

        const cardBody = document.createElement('p');
        cardBody.className = 'post__body';
        cardBody.textContent = data.body;

        const cardFooter = document.createElement('div');
        cardFooter.className = 'card-footer';
        cardFooter.innerHTML = '<span><3</span><span>^___^</span><span><3</span>';

        cardEl.append(cardTitle, cardBody, cardFooter);
        feed.appendChild(cardEl);
    }

    function renderNextBatch(batch) {
        batch.forEach(renderCard);
    }

    function getRandomColor() {
        const colors = ['bg-cian','bg-green','bg-blue','bg-yellow','bg-orange','bg-purple','bg-pink','bg-gray'];
        return colors[Math.floor(Math.random() * colors.length)];
    }

    function loadInitialCards() {
        const initialCards = savedCards.slice(0, batchSize);
        setTimeout(() => {
            renderNextBatch(initialCards);
            preloader.remove();
            currentIndex = initialCards.length;
        }, 500);
    }

    function loadMoreCards() {
        if (window.innerHeight + window.scrollY < document.body.offsetHeight - 200) return;

        if (loading) return;
        loading = true;

        const scrollPreloader = document.createElement('div');
        scrollPreloader.className = 'preloader';
        scrollPreloader.textContent = 'Loading more...';
        feed.appendChild(scrollPreloader);

        setTimeout(() => {
            const filter = Math.random() > 0.5 ? 'id_gte=50' : 'id_lte=50';
            fetch(`https://jsonplaceholder.typicode.com/posts?${filter}`)
                .then(response => {
                    if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);
                    return response.json();
                })
                .then(posts => {
                    const newCards = posts.slice(0, batchSize).map(post => ({
                        title: post.title,
                        body: post.body,
                        color: getRandomColor()
                    }));
                    renderNextBatch(newCards);
                })
                .catch(err => {
                    const errorMsg = document.createElement('p');
                    errorMsg.textContent = 'Something went wrong';
                    errorMsg.style.color = 'red';
                    feed.appendChild(errorMsg);
                    console.error(err);
                })
                .finally(() => {
                    scrollPreloader.remove();
                    loading = false;
                });
        }, 500);
    }

    let loading = false;
    loadInitialCards();
    window.addEventListener('scroll', loadMoreCards);
});
