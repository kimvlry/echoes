document.addEventListener('DOMContentLoaded', () => {
    const card = document.getElementById('editable-card');
    const title = card.querySelector('.post__title');
    const body = card.querySelector('.post__body');
    const paletteButtons = document.querySelectorAll('.color-palette button');
    const agree = document.getElementById('agree-terms');
    const submitBtn = document.getElementById('submit-card');

    const limitInput = (element) => {
        const maxChars = parseInt(element.dataset.maxChars, 10);
        element.addEventListener('input', () => {
            if (element.textContent.length > maxChars) {
                element.textContent = element.textContent.slice(0, maxChars);
                const range = document.createRange();
                const sel = window.getSelection();
                range.setStart(element.childNodes[0] || element, element.textContent.length);
                range.collapse(true);
                sel.removeAllRanges();
                sel.addRange(range);
            }
        });
    };

    limitInput(title);
    limitInput(body);

    paletteButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            card.classList.remove(...[...card.classList].filter(c => c.startsWith('bg-')));
            const colorClass = [...btn.classList].find(c => c.startsWith('bg-'));
            card.classList.add(colorClass);
        });
    });

    agree.addEventListener('change', () => {
        submitBtn.disabled = !agree.checked;
        submitBtn.classList.toggle('enabled', agree.checked);
    });

    const form = document.getElementById('card-form');
    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const data = {
            recipient: title.textContent.trim() || 'Anonymous',
            text: body.textContent.trim() || 'No content',
            colorClass: [...card.classList].find(c => c.startsWith('bg-')) || 'bg-white',
            createdAt: Date.now()
        };

        const savedCards = JSON.parse(localStorage.getItem('userCards')) || [];
        savedCards.unshift(data);
        localStorage.setItem('userCards', JSON.stringify(savedCards));

        let msg = document.createElement('div');
        msg.className = 'submit-message';
        msg.textContent = 'Submitted successfully!';
        card.parentElement.insertBefore(msg, card.nextSibling);

        setTimeout(() => {
            msg.remove();
        }, 3000);

        agree.checked = false;
        submitBtn.disabled = true;
        submitBtn.classList.remove('enabled');
    });
});
