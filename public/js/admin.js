(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = m => { const t = $('[data-toast]'); t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2200); };
  const api = async (url, method = 'GET', body) => {
    const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    if (r.status === 401) { location.reload(); throw new Error('login'); }
    return r.json();
  };
  const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const TAGS = [['fav', 'House fav'], ['veg', 'Vegetarian'], ['nuts', 'Contains nuts'], ['notgf', 'Not gluten free'], ['season', 'Seasonal']];
  let D = null;

  $$('[data-tab]').forEach(b => b.addEventListener('click', () => {
    $$('[data-tab]').forEach(x => x.classList.toggle('on', x === b));
    $$('[data-panel]').forEach(p => p.hidden = p.dataset.panel !== b.dataset.tab);
  }));

  async function load() { D = await api('/api/admin/data'); renderReq(); renderToday(); renderMenu(); renderInfo(); }

  function renderReq() {
    const list = D.requests;
    $('[data-count]').textContent = list.filter(i => i.status === 'new').length || '';
    $('[data-panel=req]').innerHTML = `<h2>Requests</h2>
      <p class="hint">Big orders, groups and questions from the Visit &amp; contact page land here. Delete anything that isn’t real.</p>
      ${list.length ? list.map(i => `<article class="lead s-${esc(i.status)}" data-id="${i.id}">
        <div class="lead-top"><h3>${esc(i.name)}</h3><time>${esc(new Date(i.created_at.replace(' ', 'T') + 'Z').toLocaleString())}</time></div>
        <p class="meta">${i.phone ? `<a href="tel:${esc(i.phone)}">${esc(i.phone)}</a>` : ''}${i.phone && i.email ? ' · ' : ''}${i.email ? `<a href="mailto:${esc(i.email)}">${esc(i.email)}</a>` : ''}</p>
        <p class="meta">${[i.kind, i.date, i.headcount && i.headcount + ' people'].filter(Boolean).map(esc).join(' · ')}</p>
        ${i.message ? `<p class="det">${esc(i.message)}</p>` : ''}
        <div class="lead-actions"><select data-status aria-label="Status">${['new', 'contacted', 'done'].map(s => `<option${s === i.status ? ' selected' : ''}>${s}</option>`).join('')}</select>
        <button class="del" data-del>Delete</button></div></article>`).join('') : '<p class="empty">No requests yet.</p>'}`;
    $$('.lead').forEach(el => {
      const id = el.dataset.id;
      $('[data-status]', el).addEventListener('change', async e => { await api(`/api/admin/requests/${id}/status`, 'POST', { status: e.target.value }); toast('Status saved'); load(); });
      $('[data-del]', el).addEventListener('click', async () => { if (!confirm('Delete this request for good?')) return; await api(`/api/admin/requests/${id}`, 'DELETE'); toast('Deleted'); load(); });
    });
  }

  function renderToday() {
    const s = D.settings, c = s.closedToday || {};
    const items = D.menu.flatMap(cat => cat.items);
    $('[data-panel=today]').innerHTML = `<h2>Today</h2>
      <p class="hint">Quick switches for the day. Changes show on the website right away.</p>
      <div class="big-switch ${c.on ? 'is-on' : ''}">
        <div><h3>Closed today</h3><p>Shows “Closed today” on every hours badge plus a banner at the top. Turns itself off at midnight.</p>
        <input data-cmsg value="${esc(c.message)}" placeholder="Optional note, e.g. Closed for a family emergency. Back tomorrow at 7!"></div>
        <button data-closed>${c.on ? 'Reopen' : 'Close for today'}</button></div>
      <fieldset><legend>Top banner</legend>
        <label class="chk"><input type="checkbox" data-aon ${s.announcementOn ? 'checked' : ''}> Show banner</label>
        <input data-atext value="${esc(s.announcement)}" placeholder="Pumpkin lattes are back! / Closing at noon Sunday" aria-label="Banner text">
        <button data-asave>Save banner</button></fieldset>
      <fieldset><legend>Sold out</legend><p class="hint" style="margin:0">Tap to mark something sold out on the website menu. Tap again to bring it back. (Remember to 86 it in Toast too.)</p>
        <div class="so">${items.map(i => `<button class="so-b ${i.soldout ? 'on' : ''}" data-so="${i.id}">${esc(i.name)}</button>`).join('')}</div></fieldset>`;
    $('[data-closed]').addEventListener('click', async () => {
      await api('/api/admin/settings', 'POST', { closedToday: { on: !c.on, message: $('[data-cmsg]').value } }); toast(c.on ? 'Reopened' : 'Marked closed for today'); load();
    });
    $('[data-asave]').addEventListener('click', async () => {
      await api('/api/admin/settings', 'POST', { announcement: $('[data-atext]').value, announcementOn: $('[data-aon]').checked }); toast('Banner saved'); load();
    });
    $$('[data-so]').forEach(b => b.addEventListener('click', async () => {
      const i = items.find(x => x.id === +b.dataset.so);
      await api(`/api/admin/menu/${i.id}`, 'PUT', { ...i, soldout: !i.soldout }); toast(i.soldout ? 'Back on the menu' : 'Marked sold out'); load();
    }));
  }

  function renderMenu() {
    const cats = D.menu;
    $('[data-panel=menu]').innerHTML = `<h2>Menu</h2>
      <p class="hint">Edit names, descriptions and prices. Changes show on the website right away. Online ordering prices live in Toast, so update those there too.</p>
      <form class="add" data-add><select name="category" aria-label="Section">${cats.map(c => `<option>${esc(c.name)}</option>`).join('')}<option value="Specials">Specials (new section)</option></select>
        <input name="name" placeholder="New item name" required><input name="price" placeholder="Price, e.g. $12.00"><button>Add item</button></form>
      ${cats.map(c => `<section class="cat"><h3>${esc(c.name)}</h3>${c.items.map(i => `
        <div class="mi" data-id="${i.id}"><input data-f="name" value="${esc(i.name)}" aria-label="Name"><input data-f="price" value="${esc(i.price)}" aria-label="Price" class="price">
        <textarea data-f="description" rows="1" aria-label="Description">${esc(i.description)}</textarea>
        <div class="tagset">${TAGS.map(([k, l]) => `<label><input type="checkbox" data-t="${k}" ${String(i.tags).split(',').includes(k) ? 'checked' : ''}>${l}</label>`).join('')}${String(i.tags).includes('side') ? '<span class="side-n">side</span>' : ''}</div>
        <button data-save>Save</button><button class="del" data-del aria-label="Remove">✕</button></div>`).join('')}</section>`).join('')}`;
    $('[data-add]').addEventListener('submit', async e => {
      e.preventDefault(); await api('/api/admin/menu', 'POST', Object.fromEntries(new FormData(e.target))); toast('Item added'); load();
    });
    $$('.mi').forEach(el => {
      const id = +el.dataset.id, val = k => $(`[data-f=${k}]`, el).value;
      const orig = cats.flatMap(c => c.items).find(i => i.id === id);
      $('[data-save]', el).addEventListener('click', async () => {
        const keep = String(orig.tags).split(',').filter(t => ['side', 'growler'].includes(t));
        const tags = [...keep, ...$$('[data-t]', el).filter(x => x.checked).map(x => x.dataset.t)].join(',');
        await api(`/api/admin/menu/${id}`, 'PUT', { name: val('name'), price: val('price'), description: val('description'), tags, soldout: orig.soldout });
        toast('Saved');
      });
      $('[data-del]', el).addEventListener('click', async () => { if (!confirm('Remove this item from the menu?')) return; await api(`/api/admin/menu/${id}`, 'DELETE'); toast('Removed'); load(); });
    });
  }

  function renderInfo() {
    const s = D.settings;
    const links = [['phone', 'Phone'], ['email', 'Email'], ['orderUrl', 'Online ordering link (Toast)'], ['giftCardUrl', 'Gift card link (Toast)'], ['facebookUrl', 'Facebook page'], ['instagram', 'Instagram handle']];
    $('[data-panel=info]').innerHTML = `<h2>Hours &amp; links</h2>
      <p class="hint">These update the website, the live “Open now” badges and the hours Google reads.</p>
      <form data-info>
        <fieldset><legend>Regular hours <small>(leave both blank = closed that day)</small></legend>
        ${DAYS.map(d => `<div class="hr"><span>${d}</span><input name="o_${d}" value="${esc((s.hours[d] || [])[0] || '')}" placeholder="7:00 AM"><em>to</em><input name="c_${d}" value="${esc((s.hours[d] || [])[1] || '')}" placeholder="2:00 PM"></div>`).join('')}</fieldset>
        <fieldset><legend>Links &amp; contact</legend>${links.map(([k, l]) => `<label>${l}<input name="${k}" value="${esc(s[k])}"></label>`).join('')}</fieldset>
        <button>Save changes</button></form>`;
    $('[data-info]').addEventListener('submit', async e => {
      e.preventDefault(); const f = new FormData(e.target); const out = { hours: {} };
      for (const [k] of links) out[k] = f.get(k);
      out.instagram = out.instagram.replace(/^@/, '');
      for (const d of DAYS) { const a = f.get(`o_${d}`).trim(), c = f.get(`c_${d}`).trim(); out.hours[d] = a && c ? [a, c] : []; }
      await api('/api/admin/settings', 'POST', out); toast('Saved'); load();
    });
  }
  load();
})();
