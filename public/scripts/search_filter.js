document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('search');
    const filterBtn = document.getElementById('filter-btn');
    const resetBtn = document.getElementById('reset-btn');
    const feed = document.querySelector('.posts-feed');
    const colorSelect = document.getElementById('color-select');

    if (!searchInput || !filterBtn || !resetBtn || !feed || !colorSelect) {
        return;
    }

    const colorButton = colorSelect.querySelector('.color-select__button');
    const colorOptions = colorSelect.querySelectorAll('.color-option');

    if (!colorButton || !colorOptions.length) {
        return;
    }

    let selectedColor = "";

    colorButton.addEventListener('click', () => {
        colorSelect.classList.toggle('open');
    });

    colorOptions.forEach(opt => {
        opt.addEventListener('click', () => {
            selectedColor = opt.dataset.color;
            colorButton.textContent = opt.textContent;
            colorSelect.classList.remove('open');
        });
    });

    function filterCards() {
        const searchValue = searchInput.value.trim().toLowerCase();
        const items = feed.querySelectorAll('.post-link, .post.card');

        items.forEach(item => {
            const card = item.classList.contains('post') ? item : item.querySelector('.post.card');
            if (!card) return;
            const title = card.querySelector('.post__title').textContent.toLowerCase();
            const colorClass = Array.from(card.classList).find(c => c.startsWith('bg-'));

            const matchesTitle = title.includes(searchValue);
            const matchesColor = selectedColor === "" || colorClass === selectedColor;

            item.style.display = matchesTitle && matchesColor ? "block" : "none";
        });
    }

    filterBtn.addEventListener('click', filterCards);
    resetBtn.addEventListener('click', () => {
        searchInput.value = "";
        selectedColor = "";
        colorButton.textContent = "All colors";
        filterCards();
    });

    searchInput.addEventListener('input', filterCards);
});
