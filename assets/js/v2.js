/* Roberto Da Silva · V2.1 — interactions */
(function () {
	'use strict';

	var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var finePointer = window.matchMedia('(pointer: fine)').matches;
	var isSmall = function () { return window.innerWidth <= 736; };
	var $ = function (s, c) { return (c || document).querySelector(s); };
	var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

	/* ---------- Mesure (GA4 / Plausible / A/B test) ---------- */
	function track(name, data) {
		try {
			if (window.gtag) window.gtag('event', name, data || {});
			if (window.plausible) window.plausible(name, { props: data || {} });
		} catch (e) { /* silencieux */ }
	}
	$$('[data-cta]').forEach(function (el) {
		el.addEventListener('click', function () { track('cta_click', { cta: el.getAttribute('data-cta') }); });
	});

	/* ---------- Défilement vers une ancre (liens hors #wrapper) ---------- */
	function scrollToEl(el) {
		if (!el) return;
		var r = el.getBoundingClientRect();
		var jq = window.jQuery;
		if (isSmall()) {
			var y = r.top + window.pageYOffset - 100;
			if (jq && !reduceMotion) jq('html,body').stop().animate({ scrollTop: y }, 900, 'swing'); else window.scrollTo(0, y);
		} else {
			var x = r.left + window.pageXOffset - Math.max(0, (window.innerWidth - r.width) / 2);
			if (jq && !reduceMotion) jq('html,body').stop().animate({ scrollLeft: x }, 1000, 'swing'); else window.scrollTo(x, 0);
		}
	}
	document.addEventListener('click', function (e) {
		var a = e.target.closest && e.target.closest('a[href^="#"]');
		if (!a || a.closest('#wrapper')) return; // le thème gère déjà les liens du wrapper
		var id = a.getAttribute('href');
		if (id.length < 2) return;
		var t = document.getElementById(id.slice(1));
		if (!t) return;
		e.preventDefault();
		scrollToEl(t);
	});
	// Le glisser-défiler du thème ne doit pas démarrer sur un contrôle (curseur, champ, bouton)
	$$('#wrapper > .panel').forEach(function (panel) {
		panel.addEventListener('mousedown', function (e) {
			if (e.target.closest('button, input, select, textarea, label, output')) e.stopPropagation();
		});
	});

	/* ---------- 1. Casquettes du hero ---------- */
	var roles = {
		roberto: {
			src: 'images/avatar/avatar-roberto.webp',
			alt: 'Avatar 3D de Roberto Da Silva avec casquette et lunettes',
			dot: 'var(--terra)', tag: 'Les trois casquettes à la fois',
			text: 'Designer, illustrateur et développeur. Je dessine, je conçois, je code : <strong>un seul interlocuteur, du croquis au site en ligne.</strong>'
		},
		design: {
			src: 'images/avatar/avatar-casquette.webp',
			alt: 'Avatar 3D de Roberto avec une casquette, version designer',
			dot: 'var(--petrole-l)', tag: 'Identité, illustration, UX/UI',
			text: 'Côté design : identités, affiches, parcours et maquettes Figma. <strong>Des interfaces qu\'on comprend sans mode d\'emploi.</strong>'
		},
		dev: {
			src: 'images/avatar/avatar-lunettes.webp',
			alt: 'Avatar 3D de Roberto avec des lunettes, version développeur',
			dot: 'var(--ocre)', tag: 'WordPress, front, back, 3D',
			text: 'Côté code : WordPress, plateformes sur mesure, 3D et automatisations. <strong>Des sites rapides, trouvables, qui transforment les visites en contacts.</strong>'
		}
	};
	Object.keys(roles).forEach(function (k) { var i = new Image(); i.src = roles[k].src; });

	var hero = $('.v2-hero'), avatar = $('.v2-stage__avatar'), roleText = $('[data-role-text]'), roleTag = $('[data-role-tag]');
	var chips = $$('.v2-chip[data-role]');
	function setRole(key) {
		var r = roles[key];
		if (!r || !avatar) return;
		chips.forEach(function (c) {
			var on = c.getAttribute('data-role') === key;
			c.classList.toggle('is-active', on);
			c.setAttribute('aria-pressed', on ? 'true' : 'false');
		});
		hero.setAttribute('data-role', key);
		var swap = function () {
			avatar.src = r.src; avatar.alt = r.alt;
			roleText.innerHTML = r.text;
			roleTag.innerHTML = '<i style="--dot:' + r.dot + '"></i>' + r.tag;
		};
		if (reduceMotion) { swap(); return; }
		avatar.classList.remove('is-swapping'); void avatar.offsetWidth; avatar.classList.add('is-swapping');
		setTimeout(swap, 250);
		setTimeout(function () { avatar.classList.remove('is-swapping'); }, 520);
		track('role_switch', { role: key });
	}
	chips.forEach(function (c) { c.addEventListener('click', function () { setRole(c.getAttribute('data-role')); }); });

	/* ---------- 2. Tilt 3D ---------- */
	function tilt(zone, target, max) {
		if (!zone || !target || reduceMotion || !finePointer) return;
		var raf = null;
		zone.addEventListener('pointermove', function (e) {
			var r = zone.getBoundingClientRect();
			var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
			if (raf) cancelAnimationFrame(raf);
			raf = requestAnimationFrame(function () {
				target.classList.add('is-tracking');
				target.style.setProperty('--ry', (x * max).toFixed(2) + 'deg');
				target.style.setProperty('--rx', (-y * max).toFixed(2) + 'deg');
			});
		});
		zone.addEventListener('pointerleave', function () {
			target.classList.remove('is-tracking');
			target.style.setProperty('--ry', '0deg'); target.style.setProperty('--rx', '0deg');
		});
	}
	tilt(hero, $('.v2-stage'), 22);
	$$('.v2-case[data-tilt]').forEach(function (c) { tilt(c, c, 7); });

	/* ---------- 3. Apparitions ---------- */
	var revealEls = $$('[data-reveal], .v2-aitl');
	if ('IntersectionObserver' in window && !reduceMotion) {
		var io = new IntersectionObserver(function (entries) {
			entries.forEach(function (en) {
				if (!en.isIntersecting) return;
				var el = en.target;
				var siblings = el.parentNode ? $$(':scope > [data-reveal]', el.parentNode) : [];
				var idx = Math.max(0, siblings.indexOf(el));
				el.style.transitionDelay = (idx * 0.12) + 's';
				el.classList.add('is-in');
				setTimeout(function () { el.style.transitionDelay = ''; }, 1500);
				io.unobserve(el);
			});
		}, { threshold: 0.15 });
		revealEls.forEach(function (el) { io.observe(el); });
	} else {
		revealEls.forEach(function (el) { el.classList.add('is-in'); });
	}

	/* ---------- 4. Timeline ---------- */
	var kickers = { Accueil: 'Bonjour', Projets: '2026', Services: 'Offres', Parcours: 'Histoire', IA: 'Labo', Galerie: 'Dessins', Avis: 'Confiance', Tarifs: 'Estimation', Contact: 'On en parle' };
	var sections = $$('#wrapper > [data-label]');
	var tl = $('.v2-timeline'), ol = $('.v2-timeline ol'), current = $('.v2-timeline__current'), mobileBar = $('.v2-timeline__mobile');
	var dot = document.createElement('span'); dot.className = 'v2-timeline__dot';
	sections.forEach(function (s) {
		var label = s.getAttribute('data-label');
		var li = document.createElement('li');
		li.innerHTML = '<a href="#' + s.id + '"><small>' + (kickers[label] || '') + '</small><span>' + label + '</span></a><i></i>';
		ol.appendChild(li);
	});
	ol.appendChild(dot);
	var items = $$('li', ol);

	function updateTimeline() {
		var small = isSmall();
		var pos, max, starts;
		if (small) {
			pos = window.pageYOffset + window.innerHeight * 0.35;
			max = document.documentElement.scrollHeight - window.innerHeight;
			starts = sections.map(function (s) { return s.getBoundingClientRect().top + window.pageYOffset; });
		} else {
			pos = window.pageXOffset + window.innerWidth * 0.35;
			max = document.documentElement.scrollWidth - window.innerWidth;
			starts = sections.map(function (s) { return s.getBoundingClientRect().left + window.pageXOffset; });
		}
		var end = small ? document.documentElement.scrollHeight : document.documentElement.scrollWidth;
		var active = 0;
		items.forEach(function (li, i) {
			var a = starts[i], b = i < starts.length - 1 ? starts[i + 1] : end;
			var p = Math.min(1, Math.max(0, (pos - a) / (b - a)));
			if (pos >= a) active = i;
			li.style.setProperty('--p', p.toFixed(3));
			li.classList.toggle('is-past', p >= 1);
		});
		// en fin de page, la dernière section est active
		var scrolled = small ? window.pageYOffset : window.pageXOffset;
		if (max > 0 && scrolled >= max - 4) active = items.length - 1;
		items.forEach(function (li, i) {
			li.classList.toggle('is-active', i === active);
			var link = $('a', li);
			if (i === active) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current');
		});
		var li = items[active];
		var pAct = parseFloat(li.style.getPropertyValue('--p')) || 0;
		dot.style.left = (li.offsetLeft + pAct * li.offsetWidth) + 'px';
		var label = sections[active].getAttribute('data-label');
		current.innerHTML = label + '<small>' + (active + 1) + ' / ' + sections.length + '</small>';
		var global = max > 0 ? Math.min(1, scrolled / max) : 0;
		mobileBar.style.setProperty('--p', global.toFixed(3));
	}
	var ticking = false;
	function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(function () { updateTimeline(); ticking = false; }); } }
	window.addEventListener('scroll', onScroll, { passive: true });
	window.addEventListener('resize', onScroll);
	window.addEventListener('load', updateTimeline);
	updateTimeline();

	/* ---------- 6. Tarifs : offres + calculateur ----------
	   GRILLE À VALIDER : seuls les prix "dès" viennent de l'ancien site.
	   Les suppléments sont des hypothèses, modifiables ici. */
	var PRICES = {
		site: {
			name: 'Site web', from: 1000, desc: 'Vitrine, portfolio ou boutique. Design, intégration WordPress ou sur mesure, SEO de base.',
			qty: { label: 'Nombre de pages', min: 1, max: 15, value: 5, included: 3, unit: 150 },
			options: [{ id: 'shop', label: 'Boutique en ligne', price: 600 }, { id: '3d', label: '3D / animations', price: 400 }, { id: 'seo', label: 'SEO avancé', price: 300 }]
		},
		identite: {
			name: 'Identité & UI', from: 450, desc: 'Logo et déclinaisons, couleurs, typos, règles d\'usage, maquettes.',
			qty: { label: 'Écrans maquettés', min: 0, max: 12, value: 0, included: 0, unit: 120 },
			options: [{ id: 'charte', label: 'Charte complète', price: 300 }, { id: 'print', label: 'Supports print', price: 200 }]
		},
		illu: {
			name: 'Illustration', from: 300, desc: 'Portrait, affiche, storyboard, live sketching en événement.',
			qty: { label: 'Nombre d\'illustrations', min: 1, max: 10, value: 1, included: 1, unit: 270 },
			options: [{ id: 'couleur', label: 'Mise en couleur', price: 120 }, { id: 'tirage', label: 'Tirage d\'art', price: 60 }]
		},
		notion: {
			name: 'Notion & automatisation', from: 250, desc: 'Tableaux Notion sur mesure, automatisations entre vos outils, assistant IA.',
			qty: { label: 'Tableaux ou automatisations', min: 1, max: 8, value: 2, included: 1, unit: 180 },
			options: [{ id: 'ia', label: 'Assistant IA', price: 400 }, { id: 'form', label: 'Prise en main 1 h', price: 90 }]
		},
		formation: {
			name: 'Formation', from: null, desc: 'UI avancé, intégration, no-code. Individuel, groupe ou école.',
			qty: null, options: []
		}
	};
	var keys = Object.keys(PRICES);
	var state = { service: 'site', qty: 5, opts: {}, speed: 1 };
	var fmt = function (n) { return Math.round(n).toLocaleString('fr-FR') + ' €'; };

	var offersBox = $('.v2-offers__list');
	keys.forEach(function (k, i) {
		var o = PRICES[k];
		var div = document.createElement('div');
		div.className = 'v2-offer' + (k === state.service ? ' is-open' : '');
		div.innerHTML = '<button type="button" aria-expanded="' + (k === state.service) + '" aria-controls="offer-' + k + '" data-offer="' + k + '">' +
			'<small>0' + (i + 1) + '</small><span>' + o.name + '</span><i class="v2-offer__plus" aria-hidden="true"></i></button>' +
			'<div class="v2-offer__body" id="offer-' + k + '"><div><p class="v2-offer__price">' + (o.from ? 'À partir de <b>' + fmt(o.from) + '</b>' : '<b>Sur devis</b>') + '</p><p>' + o.desc + '</p></div></div>';
		offersBox.appendChild(div);
	});

	var chipBox = $('[data-calc="service"]'), optBox = $('[data-calc="options"]'), speedBox = $('[data-calc="speed"]');
	var qtyInput = $('#calc-qty'), qtyOut = $('[data-calc="qty-out"]'), qtyLabel = $('[data-calc="qty-label"]');
	var totalEl = $('[data-calc="total"]'), rangeEl = $('[data-calc="range"]'), barEl = $('[data-calc="bar"]');

	keys.forEach(function (k) {
		var b = document.createElement('button');
		b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('data-svc', k);
		b.textContent = PRICES[k].name;
		chipBox.appendChild(b);
	});

	function selectService(k) {
		state.service = k; state.opts = {};
		var o = PRICES[k];
		$$('.v2-offer').forEach(function (d) {
			var on = $('button', d).getAttribute('data-offer') === k;
			d.classList.toggle('is-open', on); $('button', d).setAttribute('aria-expanded', on);
		});
		$$('button', chipBox).forEach(function (b) { b.setAttribute('aria-checked', b.getAttribute('data-svc') === k ? 'true' : 'false'); });
		var rangeWrap = qtyInput.parentNode;
		if (o.qty) {
			rangeWrap.style.display = ''; qtyLabel.style.display = '';
			qtyLabel.textContent = o.qty.label;
			qtyInput.min = o.qty.min; qtyInput.max = o.qty.max; qtyInput.value = o.qty.value;
			state.qty = o.qty.value;
		} else { rangeWrap.style.display = 'none'; qtyLabel.style.display = 'none'; }
		optBox.innerHTML = '';
		o.options.forEach(function (op) {
			var b = document.createElement('button');
			b.type = 'button'; b.setAttribute('aria-pressed', 'false'); b.setAttribute('data-opt', op.id);
			b.innerHTML = op.label + ' <small>+' + fmt(op.price) + '</small>';
			optBox.appendChild(b);
		});
		optBox.previousElementSibling.style.display = o.options.length ? '' : 'none';
		compute();
	}

	function compute() {
		var o = PRICES[state.service];
		qtyOut.textContent = state.qty;
		if (!o.from) {
			totalEl.textContent = 'Sur devis';
			rangeEl.textContent = 'selon le nombre de participants et de jours';
			barEl.style.width = '30%';
			return;
		}
		var t = o.from;
		if (o.qty) t += Math.max(0, state.qty - o.qty.included) * o.qty.unit;
		o.options.forEach(function (op) { if (state.opts[op.id]) t += op.price; });
		t *= state.speed;
		var lo = Math.round(t / 50) * 50, hi = Math.round(t * 1.2 / 50) * 50;
		totalEl.textContent = '≈ ' + fmt(lo);
		rangeEl.textContent = 'fourchette ' + fmt(lo) + ' – ' + fmt(hi);
		barEl.style.width = Math.min(100, 8 + (t / 5000) * 92) + '%';
		state.total = lo; state.hi = hi;
	}

	offersBox.addEventListener('click', function (e) { var b = e.target.closest('[data-offer]'); if (b) selectService(b.getAttribute('data-offer')); });
	chipBox.addEventListener('click', function (e) { var b = e.target.closest('[data-svc]'); if (b) selectService(b.getAttribute('data-svc')); });
	qtyInput.addEventListener('input', function () { state.qty = +qtyInput.value; compute(); });
	optBox.addEventListener('click', function (e) {
		var b = e.target.closest('[data-opt]'); if (!b) return;
		var on = b.getAttribute('aria-pressed') !== 'true';
		b.setAttribute('aria-pressed', on); state.opts[b.getAttribute('data-opt')] = on; compute();
	});
	speedBox.addEventListener('click', function (e) {
		var b = e.target.closest('[data-speed]'); if (!b) return;
		$$('[data-speed]', speedBox).forEach(function (x) { x.setAttribute('aria-checked', x === b ? 'true' : 'false'); });
		state.speed = +b.getAttribute('data-speed'); compute();
	});
	// Flèches clavier dans les groupes radio
	[chipBox, speedBox].forEach(function (box) {
		box.addEventListener('keydown', function (e) {
			if (['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].indexOf(e.key) < 0) return;
			var list = $$('[role="radio"]', box), i = list.indexOf(document.activeElement);
			if (i < 0) return;
			e.preventDefault(); e.stopPropagation();
			var n = list[(i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : list.length - 1)) % list.length];
			n.focus(); n.click();
		});
	});
	selectService('site');

	var serviceToNeed = { site: 'Site web', identite: 'Logo / identité', illu: 'Illustration / portrait', notion: 'Notion / IA / automatisation', formation: 'Formation' };
	$('[data-calc="send"]').addEventListener('click', function () {
		var o = PRICES[state.service], f = $('#contact-form');
		var opts = o.options.filter(function (op) { return state.opts[op.id]; }).map(function (op) { return op.label; });
		var lines = ['Estimation depuis le site : ' + o.name];
		if (o.qty) lines.push(o.qty.label + ' : ' + state.qty);
		if (opts.length) lines.push('Options : ' + opts.join(', '));
		if (state.speed > 1) lines.push('Délai prioritaire');
		if (o.from) lines.push('Fourchette affichée : ' + fmt(state.total) + ' – ' + fmt(state.hi));
		lines.push('', 'Mon projet : ');
		f.message.value = lines.join('\n');
		var wanted = [serviceToNeed[state.service]]; if (state.service === 'site' && state.opts.shop) wanted.push('Boutique en ligne');
		$$('input[name="needs"]', f).forEach(function (cb) { cb.checked = wanted.indexOf(cb.value) > -1; });
		track('calc_to_form', { service: state.service, total: state.total || 0 });
		scrollToEl($('#contact'));
		setTimeout(function () { f.message.focus({ preventScroll: true }); f.message.setSelectionRange(f.message.value.length, f.message.value.length); }, 1100);
	});

	/* ---------- 7. Formulaire ---------- */
	var form = $('#contact-form'), status = $('.v2-form-status', form);
	function say(msg, type) { status.textContent = msg; status.className = 'v2-form-status' + (type ? ' is-' + type : ''); }

	$$('[data-starter]', form).forEach(function (b) {
		b.addEventListener('click', function () {
			var t = form.message; t.value = b.getAttribute('data-starter'); t.focus();
			var i = t.value.indexOf('['); if (i > -1) t.setSelectionRange(i, t.value.indexOf(']') + 1);
		});
	});

	form.addEventListener('submit', function (e) {
		e.preventDefault();
		var first = form.firstname.value.trim(), last = form.lastname.value.trim();
		var email = form.email.value.trim(), message = form.message.value.trim();
		var needs = $$('input[name="needs"]:checked', form).map(function (c) { return c.value; });
		var bad = null;
		[['email', !/^\S+@\S+\.\S+$/.test(email)], ['message', message.length < 10]].forEach(function (f) {
			form[f[0]].setAttribute('aria-invalid', f[1] ? 'true' : 'false');
			if (f[1] && !bad) bad = form[f[0]];
		});
		if (bad) {
			say(bad === form.email ? 'Cet email ne semble pas complet (ex. : camille@exemple.fr).' : 'Racontez-moi votre projet en une ou deux phrases.', 'error');
			bad.focus(); return;
		}
		if (!window.emailjs) { say('Envoi impossible pour le moment. Écrivez-moi à rdasilva75@gmail.com', 'error'); return; }
		var btn = $('button[type="submit"]', form);
		btn.disabled = true; say('Envoi en cours…');
		// Même service, même modèle et mêmes champs que le formulaire d'origine
		window.emailjs.init('ek1yNL0EKe4oFIZh6');
		window.emailjs.send('service_e00xyx5', 'template_jaguauq', {
			name: (first + ' ' + last).trim() || 'Sans nom',
			email: email,
			message: (needs.length ? 'Besoin : ' + needs.join(', ') + '\n\n' : '') + message
		}).then(function () {
			say('Merci' + (first ? ' ' + first : '') + ' ! C\'est bien reçu. Je vous réponds personnellement, très vite.', 'ok');
			form.reset(); track('lead_submit', { needs: needs.join('|') });
		}, function () {
			say('Oups, l\'envoi a échoué. Réessayez ou écrivez à rdasilva75@gmail.com', 'error');
		}).then(function () { btn.disabled = false; });
	});

	/* Repère « cliquez-moi » sur les casquettes, jusqu'au premier clic */
	var rolesBox = $('.v2-roles');
	if (rolesBox && !reduceMotion) {
		rolesBox.classList.add('is-hinting');
		rolesBox.addEventListener('click', function () { rolesBox.classList.remove('is-hinting'); }, { once: true });
	}

	/* ---------- Protection dissuasive des illustrations ----------
	   Aucun site ne peut empêcher une capture d'écran. On bloque le clic droit, le glisser,
	   la copie, et on floute les images quand la fenêtre perd le focus (outils de capture). */
	var prot = $$('[data-protect], .v2-case__visual');
	prot.forEach(function (zone) {
		['contextmenu', 'dragstart', 'copy'].forEach(function (ev) {
			zone.addEventListener(ev, function (e) { if (e.target.closest('img, .image, .modal')) e.preventDefault(); });
		});
	});
	document.addEventListener('keyup', function (e) {
		if (e.key === 'PrintScreen') {
			document.body.classList.add('is-shielded');
			try { navigator.clipboard.writeText('© Roberto Da Silva — illustrations protégées'); } catch (err) { }
			setTimeout(function () { document.body.classList.remove('is-shielded'); }, 1500);
		}
	});
	window.addEventListener('blur', function () { if ($('.gallery .modal.visible')) document.body.classList.add('is-shielded'); });
	window.addEventListener('focus', function () { document.body.classList.remove('is-shielded'); });

	var y = $('[data-year]'); if (y) y.textContent = new Date().getFullYear();
})();
