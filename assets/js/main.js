// Rotaract Club Abbiategrasso: interazioni della home
(() => {
	const nav = document.getElementById('nav');
	const toggle = nav.querySelector('.nav__toggle');
	const menu = document.getElementById('nav-menu');

	// Menu mobile
	const setMenu = (open) => {
		toggle.setAttribute('aria-expanded', String(open));
		toggle.setAttribute('aria-label', open ? 'Chiudi il menu' : 'Apri il menu');
		menu.classList.toggle('is-open', open);
	};
	toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
	menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
	document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

	// Ombra sulla nav quando si scorre
	const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 8);
	window.addEventListener('scroll', onScroll, { passive: true });
	onScroll();

	// Voce di menu attiva in base alla sezione visibile
	const links = [...menu.querySelectorAll('a[href^="#"]:not(.btn)')];
	const sections = links.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
	const spy = new IntersectionObserver((entries) => {
		entries.forEach((entry) => {
			if (!entry.isIntersecting) return;
			links.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + entry.target.id));
		});
	}, { rootMargin: '-45% 0px -50% 0px' });
	sections.forEach((s) => spy.observe(s));

	// Anni di service e anno nel footer, sempre aggiornati
	const year = new Date().getFullYear();
	document.querySelectorAll('[data-since]').forEach((el) => { el.textContent = year - Number(el.dataset.since); });
	document.getElementById('year').textContent = year;

	// Comparsa morbida delle sezioni
	const revealTargets = document.querySelectorAll('.section__head, .split__media, .split__text, .card, .timeline__item, .model, .step, .feature, .exchange__item, .gallery__item');
	const reveal = new IntersectionObserver((entries) => {
		entries.forEach((entry) => {
			if (entry.isIntersecting) {
				entry.target.classList.add('is-visible');
				reveal.unobserve(entry.target);
			}
		});
	}, { rootMargin: '0px 0px -8% 0px' });
	revealTargets.forEach((el) => { el.classList.add('reveal'); reveal.observe(el); });

	// Lightbox della galleria
	const dialog = document.getElementById('lightbox');
	if (!dialog) return;
	const img = dialog.querySelector('.lightbox__img');
	const items = [...document.querySelectorAll('.gallery__item')];
	let current = 0;

	const show = (i) => {
		current = (i + items.length) % items.length;
		img.src = items[current].href;
		img.alt = items[current].querySelector('img').alt;
	};

	items.forEach((a, i) => a.addEventListener('click', (e) => {
		e.preventDefault();
		show(i);
		dialog.showModal();
	}));

	dialog.addEventListener('click', (e) => {
		const action = e.target.dataset.action;
		if (action === 'close' || e.target === dialog) dialog.close();
		else if (action === 'prev') show(current - 1);
		else if (action === 'next') show(current + 1);
	});

	dialog.addEventListener('keydown', (e) => {
		if (e.key === 'ArrowLeft') show(current - 1);
		if (e.key === 'ArrowRight') show(current + 1);
	});
})();
