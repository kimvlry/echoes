document.addEventListener('DOMContentLoaded', () => {
    const card = document.getElementById('editable-card');
    if (!card) {
        return;
    }
    const title = card.querySelector('.post__title');
    const body = card.querySelector('.post__body');
    const paletteButtons = document.querySelectorAll('.color-palette button');
    const agree = document.getElementById('agree-terms');
    const submitBtn = document.getElementById('submit-card');
    const recipientNameInput = document.getElementById('recipientName');
    const contentInput = document.getElementById('content');
    const colorClassInput = document.getElementById('colorClass');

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
            if (colorClassInput) {
                colorClassInput.value = colorClass || 'bg-white';
            }
        });
    });

    if (agree && submitBtn) {
        agree.addEventListener('change', () => {
            submitBtn.disabled = !agree.checked;
            submitBtn.classList.toggle('enabled', agree.checked);
        });
    }

    const form = document.getElementById('card-form');
    if (form) {
        form.addEventListener('submit', () => {
            if (recipientNameInput) {
                recipientNameInput.value = (title && title.textContent ? title.textContent : '').trim() || 'Anonymous';
            }
            if (contentInput) {
                contentInput.value = (body && body.textContent ? body.textContent : '').trim() || 'No content';
            }
            if (colorClassInput) {
                const current = [...card.classList].find(c => c.startsWith('bg-')) || 'bg-white';
                colorClassInput.value = current;
            }
        });
    }
});
