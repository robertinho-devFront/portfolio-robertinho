/* ==========================================================================
   Roberto Da Silva · Mesure des clics + tests A/B
   --------------------------------------------------------------------------
   1. Crée un compte gratuit sur https://cloud.umami.is (offre Hobby).
   2. Ajoute ton site, copie son "Website ID" et colle-le ci-dessous.
   3. Ajoute ?debug=1 à l'adresse du site pour voir le panneau de contrôle.
   Sans ID, rien n'est envoyé, mais le panneau fonctionne quand même.
   ========================================================================== */
(function () {
	'use strict';

	var UMAMI_ID = 'bbaaac07-dc98-4eef-8203-402d564a9dc1'; // Website ID Umami (robertinho-devfront.github.io)

	/* ---------- Tests A/B : un test = deux versions, 50/50 ----------
	   Dans le HTML : data-ab="nom-du-test" sur l'élément,
	   et data-ab-b="…" pour le contenu de la version B.          */
	var EXPERIMENTS = {
		hero_title: 'Accroche de l\'accueil',
		cta_devis: 'Libellé du bouton devis'
	};

	var KEY = 'rds-ab', DBG = 'rds-debug';
	var store = {
		get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
		set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { } },
		del: function (k) { try { localStorage.removeItem(k); } catch (e) { } }
	};

	/* ---------- Attribution des versions (mémorisée par visiteur) ---------- */
	var assigned = {};
	try { assigned = JSON.parse(store.get(KEY) || '{}'); } catch (e) { assigned = {}; }
	var qs = new URLSearchParams(location.search);
	if (qs.get('ab') === 'reset') assigned = {};
	(qs.get('ab') || '').split(',').forEach(function (pair) { // ?ab=hero_title:B
		var p = pair.split(':');
		if (EXPERIMENTS[p[0]] && (p[1] === 'A' || p[1] === 'B')) assigned[p[0]] = p[1];
	});
	Object.keys(EXPERIMENTS).forEach(function (k) {
		if (assigned[k] !== 'A' && assigned[k] !== 'B') assigned[k] = Math.random() < 0.5 ? 'A' : 'B';
	});
	store.set(KEY, JSON.stringify(assigned));

	function variant(exp) { return assigned[exp] || 'A'; }
	function abProps() {
		var o = {};
		Object.keys(assigned).forEach(function (k) { o['ab_' + k] = assigned[k]; });
		return o;
	}

	/* ---------- Appliquer la version B ---------- */
	var exposed = {};
	document.querySelectorAll('[data-ab]').forEach(function (el) {
		var exp = el.getAttribute('data-ab');
		if (!el.hasAttribute('data-ab-a')) el.setAttribute('data-ab-a', el.innerHTML);
		el.innerHTML = variant(exp) === 'B' && el.hasAttribute('data-ab-b') ? el.getAttribute('data-ab-b') : el.getAttribute('data-ab-a');
		exposed[exp] = true;
	});
	document.documentElement.classList.remove('ab-pending');

	/* ---------- Envoi des événements ---------- */
	var queue = [], log = [];
	var disabled = store.get('umami.disabled') === '1';
	function send(name, data) {
		if (window.umami && typeof window.umami.track === 'function') window.umami.track(name, data);
		else queue.push([name, data]);
		try {
			if (window.gtag) window.gtag('event', name, data);
			if (window.plausible) window.plausible(name, { props: data });
		} catch (e) { }
	}
	function track(name, data) {
		var payload = Object.assign({ page: location.pathname.replace(/.*portfolio-robertinho/, '') || '/' }, data || {}, abProps());
		log.unshift({ t: new Date().toLocaleTimeString('fr-FR'), name: name, data: payload });
		log.length = Math.min(log.length, 30);
		send(name, payload);
		renderPanel();
	}
	if (UMAMI_ID) {
		var s = document.createElement('script');
		s.defer = true;
		s.src = 'https://cloud.umami.is/script.js';
		s.setAttribute('data-website-id', UMAMI_ID);
		s.onload = function () { queue.splice(0).forEach(function (q) { window.umami.track(q[0], q[1]); }); };
		document.head.appendChild(s);
	}

	window.RDS = { track: track, variant: variant };

	/* ---------- Mesures automatiques ---------- */
	Object.keys(exposed).forEach(function (exp) { track('ab_exposure', { experiment: exp, variant: variant(exp) }); });

	// Clics sur les boutons marqués data-cta
	document.addEventListener('click', function (e) {
		var el = e.target.closest && e.target.closest('[data-cta], a[target="_blank"], .v2-timeline a');
		if (!el) return;
		if (el.hasAttribute('data-cta')) track('cta_click', { cta: el.getAttribute('data-cta') });
		else if (el.closest('.v2-timeline')) track('timeline_click', { section: el.textContent.trim() });
		else track('outbound_click', { url: el.href });
	}, true);

	// Sections vues (accueil) et profondeur de lecture (pages services)
	if ('IntersectionObserver' in window) {
		var seen = {};
		var io = new IntersectionObserver(function (entries) {
			entries.forEach(function (en) {
				if (!en.isIntersecting) return;
				var id = en.target.getAttribute('data-label') || en.target.id;
				if (seen[id]) return;
				seen[id] = true;
				track('section_view', { section: id });
			});
		}, { threshold: 0.5 });
		document.querySelectorAll('#wrapper > [data-label], main > section[id]').forEach(function (s) { io.observe(s); });
	}

	/* ---------- Panneau de contrôle (?debug=1) ---------- */
	if (qs.get('debug') === '1') store.set(DBG, '1');
	if (qs.get('debug') === '0') store.del(DBG);
	var panel = null;
	function renderPanel() {
		if (store.get(DBG) !== '1' || !document.body) return;
		if (!panel) {
			panel = document.createElement('aside');
			panel.setAttribute('aria-label', 'Panneau de mesure');
			panel.style.cssText = 'position:fixed;z-index:9999;right:12px;bottom:12px;width:min(360px,calc(100vw - 24px));max-height:60vh;overflow:auto;background:#171717;color:#F6F1E8;border:2px solid #D6A04D;border-radius:14px;font:12px/1.45 Roboto,Arial,sans-serif;box-shadow:0 12px 30px -10px rgba(0,0,0,.6)';
			document.body.appendChild(panel);
			panel.addEventListener('click', function (e) {
				var b = e.target.closest('button'); if (!b) return;
				var a = b.getAttribute('data-act');
				if (a === 'switch') { assigned[b.getAttribute('data-exp')] = b.getAttribute('data-v'); store.set(KEY, JSON.stringify(assigned)); location.reload(); }
				if (a === 'me') { disabled = !disabled; disabled ? store.set('umami.disabled', '1') : store.del('umami.disabled'); renderPanel(); }
				if (a === 'close') { store.del(DBG); panel.remove(); panel = null; }
			});
		}
		var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
		var exps = Object.keys(EXPERIMENTS).map(function (k) {
			var btn = function (v) { var on = variant(k) === v; return '<button data-act="switch" data-exp="' + k + '" data-v="' + v + '" style="all:unset;cursor:pointer;padding:2px 9px;border-radius:99px;margin-left:4px;' + (on ? 'background:#D97757;color:#171717;font-weight:700' : 'border:1px solid #555') + '">' + v + '</button>'; };
			return '<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0">' + esc(EXPERIMENTS[k]) + (exposed[k] ? '' : ' <i style="opacity:.5">(pas sur cette page)</i>') + '<span>' + btn('A') + btn('B') + '</span></div>';
		}).join('');
		var events = log.map(function (ev) {
			var d = Object.keys(ev.data).filter(function (k) { return k.indexOf('ab_') && k !== 'page'; }).map(function (k) { return k + '=' + ev.data[k]; }).join(' · ');
			return '<li style="padding:5px 0;border-top:1px solid #2c2c2c"><b style="color:#D6A04D">' + esc(ev.name) + '</b> <span style="opacity:.5">' + ev.t + '</span><br>' + esc(d) + '</li>';
		}).join('');
		panel.innerHTML =
			'<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-bottom:1px solid #333"><b>Mesure &amp; tests A/B</b><button data-act="close" style="all:unset;cursor:pointer;padding:0 6px" aria-label="Fermer">✕</button></div>' +
			'<div style="padding:8px 12px">' +
			'<p style="margin:0 0 6px">Envoi : ' + (UMAMI_ID ? (disabled ? '<b style="color:#ffb4a0">coupé pour ce navigateur</b>' : '<b style="color:#9be3a8">actif (Umami)</b>') : '<b style="color:#ffb4a0">aucun ID Umami</b>') + '</p>' +
			'<button data-act="me" style="all:unset;cursor:pointer;padding:4px 10px;border-radius:99px;background:#255F67;margin-bottom:8px">' + (disabled ? 'Compter à nouveau mes visites' : 'Ne pas compter mes visites') + '</button>' +
			exps + '</div>' +
			'<ul style="list-style:none;margin:0;padding:0 12px 10px">' + (events || '<li style="opacity:.6;padding:6px 0">Cliquez quelque part pour voir les événements.</li>') + '</ul>';
	}
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', renderPanel); else renderPanel();
})();
