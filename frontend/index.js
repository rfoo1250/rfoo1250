// Keep native anchor navigation aligned with the fixed header at every size.
// The mobile dropdown is outside this bar and must not increase the offset.
const headerBar = document.querySelector('.header__content')
const updateHeaderOffset = () => {
	document.documentElement.style.setProperty(
		'--header-height', `${headerBar.getBoundingClientRect().height}px`
	)
}
updateHeaderOffset()
if ('ResizeObserver' in window) {
	const headerResizeObserver = new ResizeObserver(updateHeaderOffset)
	headerResizeObserver.observe(headerBar)
} else {
	window.addEventListener('resize', updateHeaderOffset)
}

// ---
const hamMenuBtn = document.querySelector('.header__main-ham-menu-cont')
const smallMenu = document.querySelector('.header__sm-menu')
const headerHamMenuBtn = document.querySelector('.header__main-ham-menu')
const headerHamMenuCloseBtn = document.querySelector(
	'.header__main-ham-menu-close'
)
const headerSmallMenuLinks = document.querySelectorAll('.header__sm-menu-link')

function setMenuOpen(open) {
	smallMenu.classList.toggle('header__sm-menu--active', open)
	hamMenuBtn.setAttribute('aria-expanded', String(open))
	hamMenuBtn.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation')
	headerHamMenuBtn.classList.toggle('d-none', open)
	headerHamMenuCloseBtn.classList.toggle('d-none', !open)
}
hamMenuBtn.addEventListener('click', () => {
	setMenuOpen(hamMenuBtn.getAttribute('aria-expanded') !== 'true')
})
document.querySelector('.header').addEventListener('keydown', (event) => {
	if (event.key !== 'Escape' || hamMenuBtn.getAttribute('aria-expanded') !== 'true') return
	setMenuOpen(false)
	hamMenuBtn.focus()
})

for (let i = 0; i < headerSmallMenuLinks.length; i++) {
	headerSmallMenuLinks[i].addEventListener('click', () => {
		setMenuOpen(false)
	})
}

// ----------------------------------------------------------------------
// Journey injection script
// ----------------------------------------------------------------------

const JOURNEY_JSON_PATH = CONFIG.journeyJsonPath;

// format date to human-readable e.g. "Jun 12, 2024"
function formatDate(iso) {
	if (!iso) return "";
	try {
		const dt = new Date(iso);
		if (isNaN(dt)) return iso; // fallback if partial like "2022-11"
		return dt.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
	} catch (e) {
		return iso;
	}
}

// shared by the inline card and the modal so the "view source" link is
// built identically in both places
function createActionButton(card, extraClass) {
	const btn = document.createElement("a");
	btn.className = ["btn", "btn--sm", "btn--theme", "journey-card-action", extraClass].filter(Boolean).join(" ");
	btn.setAttribute("href", card.url);
	btn.setAttribute("target", "_blank");
	btn.setAttribute("rel", "noopener noreferrer");
	btn.setAttribute("aria-label", `View: ${card.title}`);
	btn.textContent = document.documentElement.dataset.version === "pro" ? "Source" : "Sauce";
	return btn;
}

function buildMetaLine(card) {
	const meta = document.createElement("p");
	const dateText = formatDate(card.date);
	meta.innerHTML = [
		card.meta ? `${card.meta}` : "",
		dateText ? `<time datetime="${card.date}">${dateText}</time>` : ""
	].filter(Boolean).join(" · ");
	return meta;
}

// Generated variants are optional: originals remain the fallback for older browsers.
function createPreviewImage(source, alt, detail = false) {
	const picture = document.createElement('picture')
	const variants = window.IMAGE_VARIANTS && window.IMAGE_VARIANTS[source]
	const img = document.createElement('img')
	// Let CSS fit the image to its slot while keeping the rounded image bounds.
	const setPreviewAspect = (width, height) => {
		if (!detail && width > 0 && height > 0) {
			img.style.setProperty('--preview-aspect', width / height)
		}
	}
	if (!variants && !detail) {
		img.addEventListener('load', () => setPreviewAspect(img.naturalWidth, img.naturalHeight))
	}
	if (variants) {
		const webp = document.createElement('source')
		webp.type = 'image/webp'
		webp.srcset = detail ? variants.detail.src
			: variants.previews.map(image => `${image.src} ${image.width}w`).join(', ')
		if (!detail) webp.sizes = '(max-width: 900px) 85vw, 340px'
		picture.appendChild(webp)
		const dimensions = detail ? variants.detail : variants.previews[0]
		img.width = dimensions.width
		img.height = dimensions.height
		setPreviewAspect(dimensions.width, dimensions.height)
	}
	img.src = source
	img.alt = alt || ''
	img.decoding = 'async'
	if (!detail) img.loading = 'lazy'
	picture.appendChild(img)
	return picture
}

function createCardNode(card) {
	const wrapper = document.createElement("article");

	wrapper.className = "journey__card";
	wrapper.setAttribute("tabindex", "0");
	wrapper.setAttribute("role", "button");
	if (card.id) wrapper.setAttribute("aria-labelledby", `${card.id}-title`);

	// clicking (or activating via keyboard) the card opens the full-detail
	// popup; clicks on the action button itself are excluded so the link
	// still just navigates
	wrapper.addEventListener("click", (e) => {
		if (e.target.closest(".journey-card-action")) return;
		openJourneyModal(card);
	});
	wrapper.addEventListener("keydown", (e) => {
		if (e.target.closest(".journey-card-action")) return;
		if (e.key !== "Enter" && e.key !== " ") return;
		e.preventDefault();
		openJourneyModal(card);
	});

	// body
	const body = document.createElement("div");
	body.className = "journey__card-body";

	const title = document.createElement("h3");
	title.className = "journey__card-title";
	if (card.id) title.id = `${card.id}-title`;
	title.textContent = card.title || "Untitled";

	const excerpt = document.createElement("p");
	excerpt.className = "journey__card-excerpt";
	excerpt.textContent = card.excerpt || "";

	const meta = buildMetaLine(card);
	meta.className = "journey__card-meta";

	body.appendChild(title);
	body.appendChild(excerpt);
	body.appendChild(meta);

	// explicit link button — replaces the old whole-card link so the
	// affordance is visible on touch devices, not just on desktop hover
	if (card.url) {
		const actions = document.createElement("div");
		actions.className = "journey__card-actions";
		actions.appendChild(createActionButton(card));
		body.appendChild(actions);
	}

	wrapper.appendChild(body);

	// optional media
	if (card.image) {
		const media = document.createElement("div");
		media.className = "journey__card-media";
		media.appendChild(createPreviewImage(card.image, card.imageAlt));
		wrapper.appendChild(media);
	}

	return wrapper;
}

// ----------------------------------------------------------------------
// Journey detail popup (native <dialog>: top-layer stacking + backdrop
// come for free; we just drive a simple opacity fade around it)
// ----------------------------------------------------------------------

const journeyModal = document.getElementById("journeyModal");

function openJourneyModal(card) {
	if (!journeyModal) return;
	journeyModal.innerHTML = "";
	const closeButton = document.createElement('button');
	closeButton.type = 'button';
	closeButton.className = 'journey-modal__close';
	closeButton.textContent = '\u00d7';
	closeButton.setAttribute('aria-label', 'Close card details');
	closeButton.addEventListener('click', (event) => {
		event.stopPropagation();
		closeJourneyModal();
	});
	journeyModal.appendChild(closeButton);
	const panel = document.createElement('div');
	panel.className = 'journey-modal__panel';
	journeyModal.appendChild(panel);

	if (card.image) {
		const media = document.createElement("div");
		media.className = "journey-modal__media";
		media.appendChild(createPreviewImage(card.image, card.imageAlt, true));
		panel.appendChild(media);
	}

	const body = document.createElement("div");
	body.className = "journey-modal__body";

	const title = document.createElement("h3");
	title.className = "journey-modal__title";
	title.id = 'journey-modal-title';
	title.textContent = card.title || "Untitled";

	const meta = buildMetaLine(card);
	meta.className = "journey-modal__meta";

	const excerpt = document.createElement("p");
	excerpt.className = "journey-modal__excerpt";
	excerpt.textContent = card.excerpt || "";

	body.appendChild(title);
	body.appendChild(meta);
	body.appendChild(excerpt);

	// Optional per-card image attribution, shown only in the details view.
	if (card.image && card.imageCredit) {
		const credit = document.createElement("p");
		credit.className = "journey-modal__credit";
		credit.textContent = card.imageCredit;
		body.appendChild(credit);
	}

	if (card.url) {
		const actions = document.createElement("div");
		actions.className = "journey-modal__actions";
		actions.appendChild(createActionButton(card));
		body.appendChild(actions);
	}

	panel.appendChild(body);

	journeyModal.showModal();
	closeButton.focus({ preventScroll: true });
	document.body.classList.add("modal-open");
	// two rAFs: let the browser paint the just-opened (opacity:0) state
	// before adding the class that transitions it to visible
	requestAnimationFrame(() => {
		requestAnimationFrame(() => {
			journeyModal.classList.add("is-visible");
		});
	});
}

function closeJourneyModal() {
	if (!journeyModal || !journeyModal.open) return;
	journeyModal.classList.remove("is-visible");
	document.body.classList.remove("modal-open");
	// close on the dialog's own fade-out (children's transitionend bubbles
	// up too), with a timeout in case no transition fires at all
	let done = false;
	function finish(e) {
		if (done || (e && e.target !== journeyModal)) return;
		done = true;
		journeyModal.removeEventListener("transitionend", finish);
		journeyModal.close();
	}
	if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
		finish();
		return;
	}
	journeyModal.addEventListener("transitionend", finish);
	setTimeout(finish, 300);
}

if (journeyModal) {
	// clicking anywhere in the popup closes it, except the action button
	journeyModal.addEventListener("click", (e) => {
		if (e.target.closest(".journey-card-action")) return;
		// ignore clicks before the fade-in starts (e.g. a double click on a card)
		if (!journeyModal.classList.contains("is-visible")) return;
		closeJourneyModal();
	});
	// route the native Escape-to-close through the same fade-out
	journeyModal.addEventListener("cancel", (e) => {
		e.preventDefault();
		closeJourneyModal();
	});
}

const SVG_NS = "http://www.w3.org/2000/svg";
let connectorIdCounter = 0;

// curved connector pointing from the older (lower) card up to the newer
// (upper) one; "left"/"right" describes which side it curves *up into*,
// matching whichever side the upper card leans toward in the zigzag
function createConnector(direction) {
	const wrapper = document.createElement("div");
	wrapper.className = "journey__connector";
	wrapper.setAttribute("aria-hidden", "true");

	const markerId = `journeyArrow-${connectorIdCounter++}`;

	const svg = document.createElementNS(SVG_NS, "svg");
	// matches the .journey__connector box's 22rem : 8rem aspect ratio, so
	// the curve scales uniformly with no stretch distortion
	svg.setAttribute("viewBox", "0 0 220 80");

	const defs = document.createElementNS(SVG_NS, "defs");
	const marker = document.createElementNS(SVG_NS, "marker");
	marker.setAttribute("id", markerId);
	marker.setAttribute("viewBox", "0 0 10 10");
	// refX at the triangle's back edge (0), so the base — not the tip —
	// lands on the path's endpoint, and the tip extends past it
	marker.setAttribute("refX", "0");
	marker.setAttribute("refY", "5");
	marker.setAttribute("markerWidth", "5");
	marker.setAttribute("markerHeight", "5");
	marker.setAttribute("orient", "auto");
	const arrowHead = document.createElementNS(SVG_NS, "path");
	arrowHead.setAttribute("d", "M0,0 L10,5 L0,10 z");
	arrowHead.setAttribute("fill", "currentColor");
	marker.appendChild(arrowHead);
	defs.appendChild(marker);
	svg.appendChild(defs);

	const curve = document.createElementNS(SVG_NS, "path");
	// single quarter-arc (one control point, no S-inflection): starts
	// moving horizontally out to the side, ends moving straight up
	curve.setAttribute("d", direction === "left"
		? "M190,72 Q30,72 30,8"
		: "M30,72 Q190,72 190,8");
	curve.setAttribute("fill", "none");
	curve.setAttribute("stroke", "currentColor");
	curve.setAttribute("stroke-width", "3");
	// butt, not round: with the tip anchored exactly on the endpoint, a
	// round cap would bulge slightly past the tip as a stray dot
	curve.setAttribute("stroke-linecap", "butt");
	curve.setAttribute("marker-end", `url(#${markerId})`);
	svg.appendChild(curve);

	wrapper.appendChild(svg);
	return wrapper;
}

async function loadAndRenderCards() {
	const container = document.getElementById("journeyCards");
	if (!container) return console.warn("Journey container not found");

	let cards = [];
	try {
		const resp = await fetch(JOURNEY_JSON_PATH, { cache: "no-cache" });
		if (resp.ok) cards = await resp.json();
	} catch (e) {
		// network error or file not present — render nothing
	}

	// clear container
	container.innerHTML = "";

	// create nodes and append, with a connector between each pair —
	// odd-indexed pairs curve left (matching an odd/left-leaning upper
	// card), even-indexed pairs curve right
	cards.forEach((card, i) => {
		if (i > 0) {
			container.appendChild(createConnector(i % 2 === 1 ? "left" : "right"));
		}
		container.appendChild(createCardNode(card));
	});
}

// ----------------------------------------------------------------------
// Publications injection script
// ----------------------------------------------------------------------

async function loadAndRenderPublications() {
	const container = document.getElementById("publicationsList");
	if (!container) return;

	let pubs = [];
	try {
		const resp = await fetch(CONFIG.publicationsJsonPath, { cache: "no-cache" });
		if (resp.ok) pubs = await resp.json();
	} catch (e) {
		return;
	}

	container.innerHTML = "";

	for (let i = 0; i < pubs.length; i++) {
		const pub = pubs[i];
		const li = document.createElement("li");
		li.className = "publications-list__item";

		// Bold "Foo, R. H." in the authors string
		const authorsHtml = pub.authors
			? pub.authors.replace(/Foo, R\. H\./g, "<strong>Foo, R. H.</strong>")
			: "";

		// hanging indent works: first line flush, wrapped lines indented
		let citation = `\u00a0${authorsHtml} (${pub.year}). ${pub.title}. <em>${pub.venue}</em>${pub.pages ? `, ${pub.pages}` : ""}.`;

		const text = document.createElement("p");
		text.className = "publications-list__citation";
		text.innerHTML = citation;
		li.appendChild(text);

		if (pub.doi) {
			const link = document.createElement("a");
			link.href = pub.doi;
			link.target = "_blank";
			link.rel = "noopener noreferrer";
			link.className = "publications-list__doi";
			link.textContent = pub.doi;
			li.appendChild(link);
		}

		container.appendChild(li);
	}
}

// A cosine ease gives section jumps a gentle start and finish.
let sectionScrollFrame = null
const reducedScrollMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
function stopSectionScroll() {
	if (sectionScrollFrame !== null) cancelAnimationFrame(sectionScrollFrame)
	sectionScrollFrame = null
	document.documentElement.classList.remove('anchor-animating')
}
function scrollToSection(target) {
	stopSectionScroll()
	const start = window.scrollY
	const destination = Math.max(0, Math.min(
		start + target.getBoundingClientRect().top - headerBar.getBoundingClientRect().height,
		document.documentElement.scrollHeight - window.innerHeight
	))
	const distance = destination - start
	// Longer journeys get more time, without making nearby links feel sluggish.
	const duration = Math.min(1200, Math.max(700, Math.abs(distance) * 0.3))
	document.documentElement.classList.add('anchor-animating')
	if (reducedScrollMotion.matches || Math.abs(distance) < 1) {
		window.scrollTo({ top: destination, behavior: 'auto' })
		stopSectionScroll()
		return
	}
	let startedAt
	function step(now) {
		if (startedAt === undefined) startedAt = now
		const progress = Math.min(1, (now - startedAt) / duration)
		const eased = (1 - Math.cos(Math.PI * progress)) / 2
		window.scrollTo({ top: start + distance * eased, behavior: 'auto' })
		if (progress < 1) sectionScrollFrame = requestAnimationFrame(step)
		else stopSectionScroll()
	}
	sectionScrollFrame = requestAnimationFrame(step)
}
reducedScrollMotion.addEventListener('change', stopSectionScroll)

// Keep an explicitly selected anchor stable while initial content/fonts settle.
// Manual navigation cancels correction so late responses cannot pull readers back.
let pendingAnchor = location.hash
let initialLayoutReady = false
const cancelAnchorCorrection = () => {
	pendingAnchor = ''
	stopSectionScroll()
}
window.addEventListener('wheel', cancelAnchorCorrection, { passive: true })
window.addEventListener('touchstart', cancelAnchorCorrection, { passive: true })
window.addEventListener('pointerdown', cancelAnchorCorrection, { passive: true })
window.addEventListener('keydown', (event) => {
	if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) cancelAnchorCorrection()
})
function focusSection(target) {
	const heading = target.querySelector('h1, h2') || target
	if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1')
	heading.focus({ preventScroll: true })
}
document.addEventListener('click', (event) => {
	const link = event.target.closest('a[href]')
	if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || link.hasAttribute('download') || (link.target && link.target !== '_self')) return
	const url = new URL(link.href, location.href)
	if (url.origin !== location.origin || url.pathname !== location.pathname || url.search !== location.search || !url.hash) return
	let target
	try { target = document.getElementById(decodeURIComponent(url.hash.slice(1))) } catch { return }
	if (!target) return
	event.preventDefault()
	if (!initialLayoutReady) pendingAnchor = url.hash
	if (location.hash !== url.hash) history.pushState(null, '', url.hash)
	focusSection(target)
	scrollToSection(target)
})
window.addEventListener('hashchange', () => {
	if (!initialLayoutReady) pendingAnchor = location.hash
})
async function initializeContent() {
	const containers = document.querySelectorAll('#journeyCards, #publicationsList')
	containers.forEach((container) => container.classList.add('content-loading'))
	await Promise.allSettled([
		loadAndRenderCards(), loadAndRenderPublications(),
		document.fonts ? document.fonts.ready : Promise.resolve()
	])
	containers.forEach((container) => container.classList.remove('content-loading'))
	updateHeaderOffset()
	requestAnimationFrame(() => {
		initialLayoutReady = true
		let target
		try { target = document.getElementById(decodeURIComponent(pendingAnchor.slice(1))) } catch { return }
		if (pendingAnchor && target) {
			if (sectionScrollFrame !== null) {
				scrollToSection(target)
				return
			}
			// Instant correction, including browsers whose default is smooth.
			document.documentElement.classList.add('anchor-correcting')
			target.scrollIntoView({ block: 'start', behavior: 'auto' })
			document.documentElement.classList.remove('anchor-correcting')
		}
	})
}
if (document.readyState === 'loading') {
	document.addEventListener('DOMContentLoaded', initializeContent, { once: true })
} else {
	initializeContent()
}

// ----------------------------------------------------------------------
// Email obfuscation — keep address out of static HTML
// ----------------------------------------------------------------------
;(function () {
	const el = document.getElementById('email-link')
	if (el) el.href = 'mailto:' + CONFIG.emailUser + '@' + CONFIG.emailDomain
})()

// ----------------------------------------------------------------------
// Contact form
// ----------------------------------------------------------------------
const CONTACT_ENDPOINT = CONFIG.contactEndpoint

const contactForm = document.querySelector('.contact__form')
if (contactForm) {
	let lastSubmit = 0

	contactForm.addEventListener('submit', async (e) => {
		e.preventDefault()

		// Client-side guard mirrors the server-side rate limit
		if (Date.now() - lastSubmit < 10000) {
			showFormMsg('Please wait 10 seconds before submitting again.', false)
			return
		}

		const btn = contactForm.querySelector('button[type="submit"]')
		btn.disabled = true
		btn.textContent = 'Sending\u2026'

		const controller = new AbortController()
		const timeout = setTimeout(() => controller.abort(), 15000)
		try {
			const resp = await fetch(CONTACT_ENDPOINT, {
				method: 'POST',
				signal: controller.signal,
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					name:    contactForm.querySelector('#name').value,
					email:   contactForm.querySelector('#email').value,
					message: contactForm.querySelector('#message').value,
					website: contactForm.querySelector('[name="website"]').value,
				}),
			})
			const data = await resp.json()
			if (resp.ok) {
				lastSubmit = Date.now()
				contactForm.reset()
			}
			showFormMsg(resp.ok ? data.message : data.error, resp.ok)
		} catch (error) {
			showFormMsg(error.name === 'AbortError'
				? 'The request timed out. Delivery could not be confirmed. Please check before trying again.'
				: 'Network error. Delivery could not be confirmed. Please check before trying again.', false)
		} finally {
			clearTimeout(timeout)
			btn.disabled = false
			btn.textContent = 'Send message'
		}
	})
}

function showFormMsg(msg, ok) {
	const el = document.getElementById('contact-form-msg')
	el.textContent = msg
	el.dataset.state = ok ? 'success' : 'error'
}
