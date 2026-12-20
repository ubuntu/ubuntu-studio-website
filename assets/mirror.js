(() => {
    const navbar = document.querySelector('#masthead .primary-navbar');
    function updateNavbarScroll() {
        if (!navbar) return;
        navbar.classList.toggle('is-scrolled', window.scrollY > 24);
    }
    updateNavbarScroll();
    window.addEventListener('scroll', updateNavbarScroll, { passive: true });

    const menuButton = document.querySelector('#masthead .navbar-toggler');
    const menu = document.getElementById('navbar-collapse-1');

    function setMenu(open) {
        if (open && menu && menuButton) {
            const header = menuButton.closest('nav');
            menu.style.setProperty('--archive-menu-top', `${header.getBoundingClientRect().bottom}px`);
        }
        menu?.classList.toggle('open', open);
        menu?.classList.toggle('show', open);
        menuButton?.setAttribute('aria-expanded', String(open));
    }

    menuButton?.addEventListener('click', () => {
        setMenu(menuButton.getAttribute('aria-expanded') !== 'true');
    });

    const dropdowns = [...document.querySelectorAll('#masthead [data-toggle="dropdown"]')];
    function setDropdown(toggle, open) {
        toggle.setAttribute('aria-expanded', String(open));
        toggle.parentElement.classList.toggle('show', open);
        toggle.parentElement.querySelector('.dropdown-menu')?.classList.toggle('show', open);
    }

    document.addEventListener('click', event => {
        const current = event.target.closest('#masthead [data-toggle="dropdown"]');
        if (current) event.preventDefault();
        for (const toggle of dropdowns) {
            if (toggle === current) {
                setDropdown(toggle, toggle.getAttribute('aria-expanded') !== 'true');
            } else if (!toggle.parentElement.contains(event.target)) {
                setDropdown(toggle, false);
            }
        }
    });
    document.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        const open = dropdowns.find(toggle => toggle.getAttribute('aria-expanded') === 'true');
        if (open) {
            setDropdown(open, false);
            open.focus();
        } else if (menuButton?.getAttribute('aria-expanded') === 'true') {
            setMenu(false);
            menuButton.focus();
        }
    });

    const search = document.querySelector('[data-archive-search]');
    if (!search) return;
    const query = new URLSearchParams(location.search).get('s')?.trim() || '';
    const status = search.querySelector('[role="status"]');
    const results = search.querySelector('ol');
    search.querySelector('input[type="search"]').value = query;
    if (!query) return;

    const words = query.toLowerCase().split(/\s+/).slice(0, 12);
    status.textContent = 'Searching…';
    fetch(search.dataset.archiveSearch)
        .then(response => {
            if (!response.ok) throw new Error('Search index unavailable');
            return response.json();
        })
        .then(entries => {
            const matches = [];
            for (const [title, path, body] of entries) {
                const heading = title.toLowerCase();
                const text = body.toLowerCase();
                if (words.some(word => !heading.includes(word) && !text.includes(word))) continue;
                const score = words.reduce((sum, word) => sum + (heading.includes(word) ? 5 : 1), 0);
                matches.push({title, path, body, text, score});
            }
            matches.sort((a, b) => b.score - a.score);
            const rendered = matches.slice(0, 50);
            status.textContent = matches.length > 50
                ? `Showing 50 of ${matches.length} results.`
                : `${matches.length} ${matches.length === 1 ? 'result' : 'results'}.`;
            for (const {title, path, body, text} of rendered) {
                const item = document.createElement('li');
                const link = document.createElement('a');
                link.href = new URL('../' + path, location.href);
                link.textContent = title;
                const summary = document.createElement('p');
                const start = Math.max(0, text.indexOf(words[0]) - 70);
                const excerpt = body.slice(start, start + 210).trim();
                summary.textContent = (start ? '…' : '') + excerpt + (start + 210 < body.length ? '…' : '');
                item.append(link, summary);
                results.append(item);
            }
        })
        .catch(() => { status.textContent = 'Search is temporarily unavailable.'; });
})();
