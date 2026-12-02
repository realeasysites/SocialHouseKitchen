// Social House Kitchen — server-rendered pages
let V = {};
const setVersions = v => { V = v; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const SHORT = { monday: 'Mon', tuesday: 'Tue', wednesday: 'Wed', thursday: 'Thu', friday: 'Fri', saturday: 'Sat', sunday: 'Sun' };
const tidy = t => String(t).replace(':00', '').replace(/\s*(AM|PM)/i, (_, x) => x.toLowerCase());
const to24 = t => { const m = String(t).match(/(\d+):(\d+)\s*(AM|PM)/i); if (!m) return t; let h = +m[1] % 12; if (/pm/i.test(m[3])) h += 12; return String(h).padStart(2, '0') + ':' + m[2]; };
const tel = p => 'tel:+1' + String(p).replace(/\D/g, '').slice(-10);
const addr = s => `${s.street}, ${s.city}, ${s.region} ${s.zip}`;
const mapQ = s => encodeURIComponent(`Social House Kitchen, ${addr(s)}`);
const TAGS = { nuts: 'Contains nuts', notgf: 'Not gluten free', veg: 'Vegetarian', season: 'Seasonal', growler: 'Growler Club' };

// small inline svgs
const ico = {
  bag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8h12l-1 12H7L6 8Zm3 0V6a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.6 3.6a1 1 0 0 1-.25 1l-2.25 2.2Z" fill="currentColor"/></svg>',
  menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14v16H5zM8 8h8M8 12h8M8 16h5" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12Z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="10" r="2.5" fill="currentColor"/></svg>',
  fb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 8h3V4h-3a4 4 0 0 0-4 4v2H7v4h3v8h4v-8h3l1-4h-4V8Z" fill="currentColor"/></svg>',
  ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor"/></svg>',
  gift: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-2-4-6-3-5 0m5 0c2-4 6-3 5 0" fill="none" stroke="currentColor" stroke-width="2"/></svg>'
};

// ---------- schema ----------
function schema(s, base) {
  const spec = DAYS.filter(d => (s.hours[d] || []).length).map(d => ({
    '@type': 'OpeningHoursSpecification', dayOfWeek: d[0].toUpperCase() + d.slice(1), opens: to24(s.hours[d][0]), closes: to24(s.hours[d][1])
  }));
  return JSON.stringify({
    '@context': 'https://schema.org', '@type': ['Restaurant', 'CafeOrCoffeeShop'], '@id': base + '/#shk',
    name: s.name, url: base + '/', image: base + '/img/brand/og.jpg', logo: base + '/img/brand/logo-orange.png',
    description: 'Breakfast and lunch café in downtown Saco, Maine: breakfast sandwiches, lunch sandwiches and wraps, handcrafted lattes, cold brew, counter service and online pickup ordering.',
    telephone: '+1-' + s.phone.replace(/\D/g, '').slice(-10).replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3'), email: s.email,
    address: { '@type': 'PostalAddress', streetAddress: s.street, addressLocality: s.city, addressRegion: s.region, postalCode: s.zip, addressCountry: 'US' },
    servesCuisine: ['Breakfast', 'Sandwiches', 'Coffee', 'American'], priceRange: '$', acceptsReservations: false,
    hasMenu: base + '/menu', openingHoursSpecification: spec,
    sameAs: [s.facebookUrl, `https://www.instagram.com/${s.instagram}/`],
    potentialAction: { '@type': 'OrderAction', target: { '@type': 'EntryPoint', urlTemplate: s.orderUrl, actionPlatform: ['http://schema.org/DesktopWebPlatform', 'http://schema.org/MobileWebPlatform'] }, deliveryMethod: 'http://purl.org/goodrelations/v1#DeliveryModePickUp' }
  }).replace(/</g, '\\u003c');
}

// ---------- shell ----------
function head(s, { title, desc, path, base, extraLd = '', bodyClass = '' }) {
  const hoursJson = JSON.stringify({ hours: s.hours, closed: s.closedToday && s.closedToday.on ? (s.closedToday.message || 'Closed today') : '' }).replace(/</g, '\\u003c');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${base}${path}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Social House Kitchen"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${base}${path}"><meta property="og:image" content="${base}/img/brand/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#EB6A30"><link rel="icon" href="/img/brand/favicon.png"><link rel="apple-touch-icon" href="/img/brand/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&family=Yellowtail&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/site.css?v=${V['css/site.css']}">
<script type="application/ld+json">${schema(s, base)}</script>${extraLd}
<script>window.SHK=${hoursJson}</script>
</head><body class="${bodyClass}"><a class="skip" href="#main">Skip to content</a>`;
}

function banner(s) {
  const closed = s.closedToday && s.closedToday.on;
  if (closed) return `<div class="banner banner-closed" role="status"><strong>Closed today.</strong> ${esc(s.closedToday.message || 'Sorry for the trouble. See you next time we’re open.')}</div>`;
  if (s.announcementOn && s.announcement) return `<div class="banner" role="status">${esc(s.announcement)}</div>`;
  return '';
}

function header(s, here) {
  const nav = [['/', 'Home'], ['/menu', 'Menu'], ['/about', 'About'], ['/contact', 'Visit & contact']];
  return banner(s) + `<header class="top"><div class="wrap top-in">
  <a class="brand" href="/" aria-label="Social House Kitchen home"><img src="/img/brand/logo-orange.png" alt="Social House Kitchen, Saco, Maine" width="170" height="82"></a>
  <nav class="nav" aria-label="Main">${nav.map(([h, l]) => `<a href="${h}"${here === h ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>
  <span class="pill" data-status aria-live="polite">Checking hours…</span>
  <a class="btn btn-orange top-order" href="${esc(s.orderUrl)}" target="_blank" rel="noopener">${ico.bag}Order pickup</a>
  <button class="burger" data-open="nav" aria-label="Open menu"><span></span><span></span><span></span></button>
</div></header>
<div class="sheet" data-sheet="nav" hidden><div class="sheet-in" role="dialog" aria-modal="true" aria-label="Menu" tabindex="-1">
  <button class="sheet-x" data-close aria-label="Close menu">✕</button>
  <img src="/img/brand/logo-orange.png" alt="" width="200" height="97">
  <nav aria-label="Mobile">${nav.map(([h, l]) => `<a href="${h}">${l}</a>`).join('')}<a href="${esc(s.giftCardUrl)}" target="_blank" rel="noopener">Gift cards</a></nav>
  <a class="btn btn-orange" href="${esc(s.orderUrl)}" target="_blank" rel="noopener">${ico.bag}Order pickup</a>
  <a class="btn btn-line" href="${tel(s.phone)}">${ico.phone}${esc(s.phone)}</a>
</div></div>`;
}

function hoursList(s, cls = '') {
  return `<ul class="week ${cls}">${DAYS.map(d => {
    const h = s.hours[d] || [];
    return `<li data-day="${d}"><span>${SHORT[d]}</span><i></i><b>${h.length ? `${tidy(h[0])}–${tidy(h[1])}` : 'Closed'}</b></li>`;
  }).join('')}</ul>`;
}

function footer(s) {
  return `<footer class="foot"><div class="wrap foot-in">
  <div class="foot-brand"><img src="/img/brand/logo-cream.png" alt="Social House Kitchen" width="220" height="106" loading="lazy">
    <p>${esc(addr(s))}<br><a href="${tel(s.phone)}">${esc(s.phone)}</a> · <a href="mailto:${esc(s.email)}">${esc(s.email)}</a></p>
    <p class="foot-social"><a href="${esc(s.facebookUrl)}" target="_blank" rel="noopener" aria-label="Facebook">${ico.fb}</a><a href="https://www.instagram.com/${esc(s.instagram)}/" target="_blank" rel="noopener" aria-label="Instagram">${ico.ig}</a></p></div>
  <div><h2>Hours</h2>${hoursList(s, 'week-foot')}</div>
  <div><h2>Around here</h2><ul class="foot-links"><li><a href="/menu">Menu</a></li><li><a href="${esc(s.orderUrl)}" target="_blank" rel="noopener">Order pickup</a></li><li><a href="${esc(s.giftCardUrl)}" target="_blank" rel="noopener">Gift cards</a></li><li><a href="/about">About</a></li><li><a href="/contact">Big orders &amp; questions</a></li></ul></div>
</div>
<div class="wrap foot-base"><p>© ${new Date().getFullYear()} Social House Kitchen · Saco, Maine</p><p class="credit"><a href="https://getrealeasysites.com" target="_blank" rel="noopener">Website by Real Easy Sites</a></p></div>
</footer>
<nav class="dock" aria-label="Quick actions"><a href="${esc(s.orderUrl)}" target="_blank" rel="noopener" class="dock-order">${ico.bag}<span>Order</span></a><a href="/menu">${ico.menu}<span>Menu</span></a><a href="${tel(s.phone)}">${ico.phone}<span>Call</span></a><a href="https://www.google.com/maps/dir/?api=1&destination=${mapQ(s)}" target="_blank" rel="noopener">${ico.pin}<span>Directions</span></a></nav>
<script src="/js/site.js?v=${V['js/site.js']}" defer></script></body></html>`;
}

const pic = (name, alt, cls = '', sizes = '(max-width: 700px) 92vw, 600px') =>
  `<img class="${cls}" src="/img/photos/${name}-sm.webp" srcset="/img/photos/${name}-sm.webp 720w, /img/photos/${name}.webp 1400w" sizes="${sizes}" alt="${esc(alt)}" loading="lazy" decoding="async">`;

const priceOnly = p => esc(p);
function item(i, opts = {}) {
  const tags = String(i.tags || '').split(',').map(t => t.trim()).filter(t => TAGS[t]);
  return `<li class="mi${i.soldout ? ' out' : ''}${String(i.tags).includes('side') ? ' side' : ''}">
    <div class="mi-top"><h3>${esc(i.name)}${String(i.tags).includes('fav') ? '<em class="fav">House fav</em>' : ''}</h3><span class="lead" aria-hidden="true"></span><b>${i.soldout ? 'Sold out' : priceOnly(i.price)}</b></div>
    ${i.description ? `<p>${esc(i.description)}</p>` : ''}
    ${tags.length && !opts.noTags ? `<p class="tags">${tags.map(t => `<span class="tag tag-${t}">${TAGS[t]}</span>`).join('')}</p>` : ''}</li>`;
}

function faq(s) {
  const h = s.hours;
  const range = (a, b) => `${SHORT[a]}–${SHORT[b]}`;
  return [
    ['Can I order ahead for pickup?', `Yes. Order online and pick it up at the counter at ${esc(s.street)}. Most orders are ready in about 20 to 25 minutes.`],
    ['What are your hours?', `${range('tuesday', 'friday')} ${tidy(h.tuesday[0] || '7:00 AM')} to ${tidy(h.tuesday[1] || '2:00 PM')}, Saturday and Sunday ${tidy(h.saturday[0] || '8:00 AM')} to ${tidy(h.saturday[1] || '2:00 PM')}. We’re closed Mondays.`],
    ['Do you serve breakfast all day?', 'Breakfast sandwiches are on the menu right up until we close at 2.'],
    ['Do you serve alcohol?', 'We do: beer, mimosas, Bloody Marys and hard seltzers, alongside our coffee, cold brew, house-brewed iced tea and fresh lemonade.'],
    ['Any allergy notes I should know?', 'The Willard and the Vermainer are made with our Vermainer sauce, which contains nuts, and the chicken salad has walnuts and pecans. The veggie sausage in the Veggie Maple is not gluten free. If you have an allergy, tell us when you order and ask what we can do.'],
    ['Can I bring my laptop and stay a while?', 'Please do. The dining room is made for catching up with friends, a slow breakfast with the family, or getting some work done.'],
    ['What’s the Growler Club?', 'Buy one of our cold brew growlers, filled, for $35. Bring it back any time and we’ll refill it for $20.'],
    ['Do you sell gift cards?', `Yes. Digital gift cards can be sent by email or text from <a href="${esc(s.giftCardUrl)}" target="_blank" rel="noopener">our gift card page</a>.`]
  ];
}
const faqLd = s => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq(s).map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a.replace(/<[^>]+>/g, '') } })) }).replace(/</g, '\\u003c')}</script>`;

function ring(id) {
  return `<svg class="ring" viewBox="0 0 200 200" aria-hidden="true"><defs><path id="${id}" d="M100,100 m-80,0 a80,80 0 1,1 160,0 a80,80 0 1,1 -160,0"/></defs>
  <text><textPath href="#${id}">SOCIAL HOUSE KITCHEN ✦ SACO, MAINE ✦ EAT · DRINK · SOCIALIZE ✦ </textPath></text></svg>`;
}

// ---------- home ----------
function home(s, menu, base) {
  const byCat = Object.fromEntries(menu.map(c => [c.name, c.items]));
  const pickFrom = (name, n) => {
    const list = (byCat[name] || []).filter(i => !String(i.tags).includes('side') && !String(i.tags).includes('growler'));
    return [...list.filter(i => String(i.tags).includes('fav')), ...list.filter(i => !String(i.tags).includes('fav'))].slice(0, n);
  };
  const board = [['Breakfast', 'breakfast'], ['Lunch', 'lunch'], ['Coffee', 'coffee']];
  const ticker = [...(byCat.Breakfast || []), ...(byCat.Lunch || [])].filter(i => /^The /.test(i.name) || /SHK|Vermainer|Reuben/.test(i.name)).map(i => i.name);
  const tick = ticker.map(n => `<span>${esc(n)}</span><img src="/img/brand/mark-cream.png" alt="" width="34" height="32">`).join('');
  const desc = 'Breakfast sandwiches, lunch sandwiches, lattes and cold brew in downtown Saco, Maine. Counter service, a cozy dining room and online pickup ordering. Open Tuesday to Sunday.';
  return head(s, { title: 'Social House Kitchen | Breakfast, Lunch & Coffee in Saco, Maine', desc, path: '/', base, extraLd: faqLd(s), bodyClass: 'home' }) + header(s, '/') + `
<main id="main">
<section class="hero"><div class="wrap hero-in">
  <div class="hero-copy">
    <p class="eyebrow">9 Beach Street · Downtown Saco</p>
    <h1><span class="script">Eat, drink &amp; socialize.</span><span class="kick">Breakfast sandwiches, lunch &amp; coffee in Saco, Maine</span></h1>
    <p class="lede">A big, sandwich-forward menu with something for everyone: two-egg breakfast sandwiches, stacked lunch sandwiches and melts, handcrafted lattes and cold brew. Order at the counter, or order ahead and skip the wait.</p>
    <div class="cta-row"><a class="btn btn-orange btn-big" href="${esc(s.orderUrl)}" target="_blank" rel="noopener">${ico.bag}Order pickup</a><a class="btn btn-ink btn-big" href="/menu">See the menu</a></div>
    <div class="ticket" aria-label="Today"><span class="ticket-h">Today at the counter</span><span class="ticket-s" data-status>Checking hours…</span><span class="ticket-f">Pickup orders usually ready in 20–25 min</span></div>
  </div>
  <div class="hero-art">
    <div class="plate">${pic('grilled-2', 'A grilled cheese on toasted bread, cut to show the melted cheese', 'plate-img', '(max-width: 700px) 80vw, 520px')}</div>
    ${ring('r1')}
    <img class="hero-mark" src="/img/brand/mark-orange.png" alt="" width="186" height="176">
    <span class="sticker">Closed<br>Mondays</span>
  </div>
</div></section>

<div class="ticker" aria-hidden="true"><div class="ticker-in">${tick}${tick}</div></div>

<section class="board-sec"><div class="wrap">
  <div class="sec-head"><p class="eyebrow">The menu board</p><h2>What’s good today</h2><p>A few favorites from each side of the counter. The whole menu is <a href="/menu">one tap away</a>.</p></div>
  <div class="board" data-board>
    <div class="board-tabs" role="tablist" aria-label="Menu sections">${board.map(([n, k], i) => `<button role="tab" id="t-${k}" aria-controls="p-${k}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${n}</button>`).join('')}</div>
    ${board.map(([n, k], i) => `<div class="board-panel" role="tabpanel" id="p-${k}" aria-labelledby="t-${k}"${i ? ' hidden' : ''}>
      <ul>${pickFrom(n, 7).map(it => `<li><span class="bn">${esc(it.name)}</span><span class="bd">${esc(it.description)}</span><span class="bp">${esc(it.soldout ? 'SOLD OUT' : it.price.replace(/\.00/g, ''))}</span></li>`).join('')}</ul>
      <a class="board-more" href="/menu#${k}">Full ${n.toLowerCase()} menu →</a></div>`).join('')}
    <span class="board-pins" aria-hidden="true"></span>
  </div>
</div></section>

<section class="snaps-sec"><div class="wrap">
  <div class="sec-head"><p class="eyebrow">Off the flat top</p><h2>Built to order, every time</h2></div>
  <div class="snaps">
    <figure class="snap s1">${pic('grilled-1', 'A grilled breakfast sandwich, cut in half', '', '(max-width: 700px) 70vw, 300px')}<figcaption>pressed &amp; golden</figcaption></figure>
    <figure class="snap s2">${pic('sandwich', 'A stacked sandwich with bacon, greens and tomato, with chips', '', '(max-width: 700px) 70vw, 300px')}<figcaption>stacked high</figcaption></figure>
    <figure class="snap s3">${pic('iced-mocha', 'An iced coffee drink topped with whipped cream and chocolate drizzle', '', '(max-width: 700px) 70vw, 300px')}<figcaption>iced &amp; extra</figcaption></figure>
    <figure class="snap s4">${pic('pastries', 'Fruit-filled pastries on a wooden board', '', '(max-width: 700px) 70vw, 300px')}<figcaption>from the pastry case</figcaption></figure>
  </div>
</div></section>

<section class="growler-sec"><div class="wrap growler-in">
  <div class="tag-card">
    <span class="tag-hole" aria-hidden="true"></span>
    <p class="eyebrow">Cold brew lovers</p>
    <h2><span class="script">The Growler Club</span></h2>
    <p>Take our cold brew home by the growler and keep the fridge stocked all week.</p>
    <dl class="tag-prices"><div><dt>Growler, filled</dt><dd>$35</dd></div><div><dt>Every refill after</dt><dd>$20</dd></div></dl>
    <a class="btn btn-ink" href="${esc(s.orderUrl)}" target="_blank" rel="noopener">Join with your next order</a>
  </div>
  <figure class="growler-photo">${pic('espresso', 'The espresso machine behind the counter at Social House Kitchen', '', '(max-width: 700px) 92vw, 460px')}</figure>
</div></section>

<section class="room-sec"><div class="wrap room-in">
  <figure class="room-photo">${pic('dining-room', 'The Social House Kitchen dining room with wood tables, leather chairs and big windows', '', '(max-width: 700px) 92vw, 620px')}</figure>
  <div class="room-copy">
    <p class="eyebrow">Pull up a chair</p>
    <h2>Your downtown living room</h2>
    <p>Catch up with friends, bring the whole family, grab a quick bite on your way through, or settle in with your laptop and get some work done. It’s all about good food, great drinks, and even better company.</p>
    <p class="kick-list" aria-label="Drinks with a kick"><span>Beer</span><span>Mimosas</span><span>Bloody Marys</span><span>Hard seltzer</span></p>
    <p class="small">Something with a kick, poured at the counter alongside house-brewed iced tea and fresh lemonade.</p>
    <a class="btn btn-line" href="/about">More about us</a>
  </div>
</div></section>

<section class="visit-sec" id="visit"><div class="wrap visit-in">
  <div class="receipt">
    <p class="r-head">SOCIAL HOUSE KITCHEN<br><small>${esc(addr(s)).toUpperCase()}</small></p>
    <p class="r-status" data-status>Checking hours…</p>
    ${hoursList(s)}
    <p class="r-line">COUNTER SERVICE · PICKUP ORDERING</p>
    <div class="r-actions"><a class="btn btn-orange" href="${esc(s.orderUrl)}" target="_blank" rel="noopener">${ico.bag}Order pickup</a><a class="btn btn-line" href="${tel(s.phone)}">${ico.phone}Call</a></div>
    <p class="r-thanks">thank you, come again!</p>
  </div>
  <div class="map"><iframe title="Map to Social House Kitchen, 9 Beach Street, Saco" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${mapQ(s)}&output=embed"></iframe>
    <a class="btn btn-ink map-btn" href="https://www.google.com/maps/dir/?api=1&destination=${mapQ(s)}" target="_blank" rel="noopener">${ico.pin}Get directions</a></div>
</div></section>

<section class="social-sec"><div class="wrap social-in">
  <div class="social-copy"><p class="eyebrow">Fresh off the page</p><h2>What’s new at SHK</h2>
    <p>Specials, seasonal lattes, holiday hours and the occasional free coffee. We post it on Facebook first.</p>
    <p class="social-btns"><a class="btn btn-line" href="${esc(s.facebookUrl)}" target="_blank" rel="noopener">${ico.fb}Facebook</a><a class="btn btn-line" href="https://www.instagram.com/${esc(s.instagram)}/" target="_blank" rel="noopener">${ico.ig}@${esc(s.instagram)}</a></p>
    <a class="gift" href="${esc(s.giftCardUrl)}" target="_blank" rel="noopener">${ico.gift}<span><b>Gift cards</b> Send one by text or email in a minute.</span></a></div>
  <div class="fb" data-fb="${esc(s.facebookUrl)}"><p class="fb-fallback">Loading our latest posts… <a href="${esc(s.facebookUrl)}" target="_blank" rel="noopener">Open Facebook</a></p></div>
</div></section>

<section class="faq-sec"><div class="wrap faq-in">
  <div class="sec-head"><p class="eyebrow">Good to know</p><h2>Questions we hear a lot</h2></div>
  <div class="faq">${faq(s).map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${a}</p></details>`).join('')}</div>
</div></section>

<section class="end-cta"><div class="wrap end-in">
  <img src="/img/brand/mark-cream.png" alt="" width="120" height="114" loading="lazy">
  <h2><span class="script">Hungry?</span> Skip the line.</h2>
  <p>Order online, then grab it at the counter.</p>
  <a class="btn btn-cream btn-big" href="${esc(s.orderUrl)}" target="_blank" rel="noopener">${ico.bag}Order pickup</a>
</div></section>
</main>` + footer(s);
}

// ---------- menu ----------
function menuPage(s, menu, base) {
  const slug = n => n.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
  const ld = `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org', '@type': 'Menu', name: 'Social House Kitchen menu', url: base + '/menu',
    hasMenuSection: menu.map(c => ({ '@type': 'MenuSection', name: c.name, hasMenuItem: c.items.map(i => ({ '@type': 'MenuItem', name: i.name, description: i.description || undefined, offers: { '@type': 'Offer', price: (String(i.price).match(/[\d.]+/) || [''])[0], priceCurrency: 'USD' } })) }))
  }).replace(/</g, '\\u003c')}</script>`;
  return head(s, { title: 'Menu | Social House Kitchen, Saco ME', desc: 'Breakfast sandwiches from $8, lunch sandwiches, wraps and melts, espresso drinks, cold brew and seasonal lattes at Social House Kitchen in downtown Saco, Maine.', path: '/menu', base, extraLd: ld, bodyClass: 'menu-page' }) + header(s, '/menu') + `
<main id="main">
<section class="page-hero"><div class="wrap">
  <p class="eyebrow">Counter service · order ahead for pickup</p>
  <h1><span class="script">The Menu</span></h1>
  <p class="lede">Breakfast, lunch and the coffee bar. Every sandwich is built to order.</p>
  <div class="cta-row"><a class="btn btn-orange" href="${esc(s.orderUrl)}" target="_blank" rel="noopener">${ico.bag}Order pickup</a><span class="pill pill-lg" data-status>Checking hours…</span></div>
</div></section>
<nav class="chips" aria-label="Menu sections"><div class="wrap chips-in">${menu.map(c => `<a href="#${slug(c.name)}">${esc(c.name)}</a>`).join('')}</div></nav>
<div class="wrap menu-wrap">
${menu.map(c => `<section class="mcat" id="${slug(c.name)}">
  <header class="mcat-h"><h2>${esc(c.name)}</h2>${c.note ? `<p>${esc(c.note)}</p>` : ''}</header>
  <ul class="mlist">${c.items.filter(i => !String(i.tags).includes('side')).map(i => item(i)).join('')}</ul>
  ${c.items.some(i => String(i.tags).includes('side')) ? `<div class="sides"><h3>On the side</h3><ul>${c.items.filter(i => String(i.tags).includes('side')).map(i => `<li${i.soldout ? ' class="out"' : ''}><span>${esc(i.name)}</span><b>${i.soldout ? 'Sold out' : esc(i.price)}</b></li>`).join('')}</ul></div>` : ''}
</section>`).join('')}
<aside class="menu-note"><img src="/img/brand/mark-orange.png" alt="" width="70" height="66" loading="lazy"><p><b>Allergies?</b> The Willard and the Vermainer use our Vermainer sauce, which contains nuts, and the chicken salad has walnuts and pecans. Tell us when you order and we’ll help you find something that works. Prices can change; online ordering always shows today’s prices.</p></aside>
</div>
<section class="end-cta"><div class="wrap end-in"><h2><span class="script">Ready?</span> Order ahead.</h2><p>Most pickup orders are ready in about 20 to 25 minutes.</p>
<a class="btn btn-cream btn-big" href="${esc(s.orderUrl)}" target="_blank" rel="noopener">${ico.bag}Order pickup</a></div></section>
</main>` + footer(s);
}

// ---------- about ----------
function about(s, base) {
  return head(s, { title: 'About | Social House Kitchen, Downtown Saco', desc: 'Social House Kitchen is a downtown Saco breakfast and lunch spot with counter service, a sandwich-forward menu, handcrafted coffee and a cozy dining room made for socializing.', path: '/about', base, bodyClass: 'about-page' }) + header(s, '/about') + `
<main id="main">
<section class="page-hero"><div class="wrap">
  <p class="eyebrow">About us</p>
  <h1><span class="script">Good food, great drinks,</span><span class="kick">and even better company</span></h1>
</div></section>
<section class="story"><div class="wrap story-in">
  <div class="story-copy">
    <p class="big">Social House Kitchen is your go-to downtown spot for quality food and drinks, served with a side of community spirit.</p>
    <p>We specialize in breakfast, brunch and lunch with a sandwich-forward approach and quick counter service. The menu is big and varied on purpose, so there’s truly something for everyone at the table.</p>
    <p>Behind the counter: handcrafted lattes, cold brew, house-brewed iced tea and fresh lemonade. And when the occasion calls for something with a kick, there’s beer, mimosas, Bloody Marys and hard seltzers too.</p>
    <p>Stop in for a quick bite on your way through downtown, meet friends for brunch, bring the family, or claim a table and get some work done. However you use the place, you’re welcome here.</p>
    <p class="sign"><span class="script">Eat, drink &amp; socialize!</span><br><small>The SHK Team</small></p>
  </div>
  <div class="story-photos">
    <figure class="sp1">${pic('team-counter', 'The Social House Kitchen team behind a busy counter', '', '(max-width: 700px) 92vw, 380px')}</figure>
    <figure class="sp2">${pic('dining-room-2', 'Wainscoted walls and window seating in the dining room', '', '(max-width: 700px) 60vw, 260px')}</figure>
  </div>
</div></section>
<section class="pillars"><div class="wrap pillars-in">
  <article><img src="/img/brand/mark-orange.png" alt="" width="64" height="60" loading="lazy"><h2>Sandwich-forward</h2><p>Two-egg breakfast sandwiches, stacked lunch sandwiches, wraps and melts, built to order on the flat top.</p></article>
  <article>${pic('espresso', 'Espresso machine', 'pill-photo', '120px')}<h2>A real coffee bar</h2><p>Espresso drinks, cold brew by the growler, matcha, chai and seasonal lattes like maple sea salt.</p></article>
  <article>${pic('dining-room', 'Dining room', 'pill-photo', '120px')}<h2>Room to stay</h2><p>A cozy dining room for friends, families and anyone who needs a table and a good cup to get some work done.</p></article>
</div></section>
<section class="end-cta"><div class="wrap end-in"><h2><span class="script">Come say hi.</span></h2><p>${esc(addr(s))} · Closed Mondays</p>
<div class="cta-row center"><a class="btn btn-cream btn-big" href="/menu">See the menu</a><a class="btn btn-line-cream btn-big" href="/contact">Hours &amp; directions</a></div></div></section>
</main>` + footer(s);
}

// ---------- contact ----------
function contact(s, base, { sent = false, error = '', values = {} } = {}) {
  const v = k => esc(values[k] || '');
  const kinds = ['Big pickup order (office, team, crew)', 'Group coming in', 'Question', 'Feedback', 'Something else'];
  return head(s, { title: 'Visit & Contact | Social House Kitchen, 9 Beach St, Saco', desc: 'Hours, directions and contact for Social House Kitchen at 9 Beach Street in downtown Saco, Maine. Open Tuesday to Sunday, closed Mondays. Call (207) 494-7426.', path: '/contact', base, bodyClass: 'contact-page' }) + header(s, '/contact') + `
<main id="main">
<section class="page-hero"><div class="wrap">
  <p class="eyebrow">9 Beach Street · Saco, Maine</p>
  <h1><span class="script">Come on in</span></h1>
  <p class="lede">Counter service, a cozy dining room, and pickup ordering when you’re on the go.</p>
</div></section>
<section class="visit-sec flat"><div class="wrap visit-in">
  <div class="receipt">
    <p class="r-head">SOCIAL HOUSE KITCHEN<br><small>${esc(addr(s)).toUpperCase()}</small></p>
    <p class="r-status" data-status>Checking hours…</p>
    ${hoursList(s)}
    <p class="r-line"><a href="${tel(s.phone)}">${esc(s.phone)}</a><br><a href="mailto:${esc(s.email)}">${esc(s.email).toUpperCase()}</a></p>
    <div class="r-actions"><a class="btn btn-orange" href="${esc(s.orderUrl)}" target="_blank" rel="noopener">${ico.bag}Order pickup</a><a class="btn btn-line" href="https://www.google.com/maps/dir/?api=1&destination=${mapQ(s)}" target="_blank" rel="noopener">${ico.pin}Directions</a></div>
    <p class="r-thanks">see you soon!</p>
  </div>
  <div class="map"><iframe title="Map to Social House Kitchen, 9 Beach Street, Saco" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${mapQ(s)}&output=embed"></iframe></div>
</div></section>
<section class="form-sec" id="form"><div class="wrap form-in">
  <div class="form-copy"><p class="eyebrow">Send us a note</p><h2>Big order? Bringing a group?</h2>
    <p>Feeding the office or the crew, bringing a bunch of people in, or just have a question? Send it here and we’ll get back to you. For anything same-day, a phone call is fastest: <a href="${tel(s.phone)}">${esc(s.phone)}</a>.</p>
    <figure>${pic('scones', 'Glazed scones on a board', '', '(max-width: 700px) 92vw, 380px')}</figure></div>
  ${sent ? `<div class="form-done" role="status"><img src="/img/brand/mark-orange.png" alt="" width="90" height="85"><h3>Got it, thank you!</h3><p>Your note is in. We’ll reach out soon. If it’s for today, give us a call at <a href="${tel(s.phone)}">${esc(s.phone)}</a>.</p><a class="btn btn-line" href="/contact#form">Send another</a></div>` : `
  <form class="form" method="post" action="/contact#form" novalidate>
    ${error ? `<p class="form-err" role="alert">${esc(error)}</p>` : ''}
    <div class="row"><label>Your name*<input name="name" required autocomplete="name" value="${v('name')}"></label><label>Phone<input name="phone" type="tel" autocomplete="tel" value="${v('phone')}"></label></div>
    <label>Email<input name="email" type="email" autocomplete="email" value="${v('email')}"></label>
    <label>What’s this about?<select name="kind">${kinds.map(o => `<option${values.kind === o ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></label>
    <div class="row"><label>Date (if any)<input name="date" type="date" value="${v('date')}"></label><label>How many people?<input name="headcount" inputmode="numeric" value="${v('headcount')}"></label></div>
    <label>Message<textarea name="message" rows="4" placeholder="What you need, timing, anything we should know">${v('message')}</textarea></label>
    <label class="hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
    <button class="btn btn-orange btn-big">Send it</button>
    <p class="fine">*We just need your name plus a phone number or email.</p>
  </form>`}
</div></section>
</main>` + footer(s);
}

function llms(s, menu, base) {
  const h = DAYS.map(d => `${d}: ${(s.hours[d] || []).join('–') || 'closed'}`).join('; ');
  return `# Social House Kitchen, Saco, Maine
> Breakfast, brunch and lunch café in downtown Saco, Maine with a sandwich-forward menu and counter service. Two-egg breakfast sandwiches, lunch sandwiches, wraps and melts, espresso drinks, cold brew (with a Growler Club), seasonal lattes, plus beer, mimosas, Bloody Marys and hard seltzers. Online ordering is pickup only.

- Address: ${addr(s)}
- Phone: ${s.phone} · Email: ${s.email}
- Hours: ${h}
- Order pickup: ${s.orderUrl}
- Gift cards: ${s.giftCardUrl}
- Facebook: ${s.facebookUrl} · Instagram: https://www.instagram.com/${s.instagram}/

## Menu sections
${menu.map(c => `- ${c.name}: ${c.items.filter(i => !String(i.tags).includes('side')).map(i => `${i.name} (${i.price})`).join(', ')}`).join('\n')}

## Pages
- [Menu](${base}/menu)
- [About](${base}/about)
- [Visit & contact](${base}/contact)
`;
}

function notFound(s, base) {
  return head(s, { title: 'Not found | Social House Kitchen', desc: 'That page isn’t here.', path: '/404', base }) + header(s, '') +
    `<main id="main" class="nf wrap"><img src="/img/brand/mark-orange.png" alt="" width="160" height="151"><h1><span class="script">Well, that’s not on the menu.</span></h1><p>The page you wanted isn’t here. Try the <a href="/menu">menu</a>, our <a href="/contact">hours &amp; directions</a>, or head <a href="/">home</a>.</p></main>` + footer(s);
}

// ---------- admin ----------
function adminShell(body) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>Social House Kitchen dashboard</title><link rel="icon" href="/img/brand/favicon.png">
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..800&family=Yellowtail&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/admin.css?v=${V['css/admin.css']}"></head><body>${body}</body></html>`;
}
function login(err) {
  return adminShell(`<form class="login" method="post" action="/admin/login">
  <img src="/img/brand/logo-orange.png" alt="Social House Kitchen"><h1>Dashboard</h1>
  ${err ? `<p class="err">${esc(err)}</p>` : ''}
  <label>Password<input type="password" name="password" autocomplete="current-password" required autofocus></label>
  <button>Sign in</button></form>`);
}
function admin() {
  return adminShell(`<header class="bar"><img src="/img/brand/logo-cream.png" alt="Social House Kitchen" height="40"><nav>
    <button class="on" data-tab="req">Requests<span data-count></span></button><button data-tab="today">Today</button><button data-tab="menu">Menu</button><button data-tab="info">Hours &amp; links</button></nav>
    <form method="post" action="/admin/logout"><button class="out">Sign out</button></form></header>
  <main><section data-panel="req"></section><section data-panel="today" hidden></section><section data-panel="menu" hidden></section><section data-panel="info" hidden></section></main>
  <div class="toast" data-toast role="status"></div>
  <script src="/js/admin.js?v=${V['js/admin.js']}"></script>`);
}

module.exports = { setVersions, home, menu: menuPage, about, contact, llms, notFound, login, admin };
