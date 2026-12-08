/* Roberto Da Silva · pages services : apparitions + mesure des CTA */
(function () {
	'use strict';
	var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var els = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
	if ('IntersectionObserver' in window && !reduce) {
		var io = new IntersectionObserver(function (entries) {
			entries.forEach(function (en) {
				if (!en.isIntersecting) return;
				var sib = Array.prototype.slice.call(en.target.parentNode.querySelectorAll(':scope > [data-reveal]'));
				en.target.style.transitionDelay = (Math.max(0, sib.indexOf(en.target)) * 0.1) + 's';
				en.target.classList.add('is-in');
				io.unobserve(en.target);
			});
		}, { threshold: 0.12 });
		els.forEach(function (el) { io.observe(el); });
	} else {
		els.forEach(function (el) { el.classList.add('is-in'); });
	}
	document.querySelectorAll('[data-cta]').forEach(function (el) {
		el.addEventListener('click', function () {
			try {
				var d = { cta: el.getAttribute('data-cta'), page: document.body.getAttribute('data-page') };
				if (window.gtag) window.gtag('event', 'cta_click', d);
				if (window.plausible) window.plausible('cta_click', { props: d });
			} catch (e) { }
		});
	});
	var y = document.querySelector('[data-year]');
	if (y) y.textContent = new Date().getFullYear();
})();
