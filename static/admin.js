'use strict';
const $ = selector => document.querySelector(selector);
const app = $('#app');
const message = $('#message');
const services = { rath: 'Mukti Rath', freezer: 'Freezer', rites: 'Last rites', help: 'Community help', blood: 'Blood assistance', plantation: 'Plantation' };
const labels = { review: 'Under review', active: 'In progress', ...services };
const steps = { submitted: 'review', review: 'verified', verified: 'assigned', assigned: 'active', active: 'completed' };
const actions = { submitted: 'Begin review', review: 'Verify request', verified: 'Approve assignment', assigned: 'Start service', active: 'Complete service' };
let data, adminLinks = [], tab = 'Requests', filters = {}, expanded;
const esc = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
const title = key => esc(Object.hasOwn(labels, key) ? labels[key] : String(key).replace(/^./, c => c.toUpperCase()));
const tag = key => `<span class="tag ${esc(key)}">${title(key)}</span>`;
const options = (items, current) => items.map(x => `<option value="${esc(x)}" ${current === x ? 'selected' : ''}>${title(x)}</option>`).join('');
const branch = () => `<label>Branch<select name="location" required>${options(data.branches, data.user.location)}</select></label>`;
const readonly = () => data.user.role === 'volunteer';
const count = (items, predicate) => items.filter(predicate).length;
const resourceName = id => esc(data.resources.find(x => x.id === id)?.name ?? '#' + id);
const empty = '<p class="panel">No matching records.</p>';

async function api(path, body) {
  const response = await fetch('/api/' + path, body ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  } : { cache: 'no-store' });
  const result = await response.json();
  if (!response.ok) {
    if (response.status === 401) signIn();
    throw new Error(typeof result.detail === 'string' ? result.detail : 'Check the form and try again.');
  }
  return result;
}
function signIn() {
  data = null;
  adminLinks = [];
  filters = {};
  expanded = null;
  tab = 'Requests';
  $('#identity').replaceChildren();
  app.replaceChildren($('#signin').content.cloneNode(true));
}
async function refresh() {
  data = await api('dashboard');
  if (data.user.role !== 'admin') {
    data.branches = [data.user.location];
    adminLinks = [];
  } else if (!adminLinks.length) {
    try {
      const portalData = await api('admin/links');
      adminLinks = portalData.links || [];
    } catch {
      adminLinks = [];
    }
  }
  const { username, role, location } = data.user;
  $('#identity').innerHTML = `${esc(username)} · ${title(role)} ${esc(location)} ${role==="admin"?'<a href="/static/manage.html">Community management</a>':''} <button data-action="logout">Sign out</button>`;
  render();
}
function renderAdminPortals() {
  if (data.user.role !== 'admin' || !adminLinks.length) return '';
  return `<section class="admin-portals" aria-label="Administrator-only record portals">
    <h2>Protected Administrator Portals</h2>
    <p>Verified administrator session required. These links redirect through backend-controlled routes and are unavailable to coordinators, volunteers, or public visitors.</p>
    <div class="portal-grid">
      ${adminLinks.map(item => `<a class="portal-card" href="${esc(item.href)}" target="_blank" rel="noopener noreferrer">
        <strong>${esc(item.title)}</strong>
        <span>${esc(item.description)}</span>
        <em>Open protected portal ↗</em>
      </a>`).join('')}
    </div>
  </section>`;
}
function render() {
  const pages = { Requests: queue };
  if (!readonly()) Object.assign(pages, { Resources: inventory, Registrations: people, Plantations: plantations, Reports: reports });
  if (data.user.role === 'admin') pages.Settings = settings;
  if (!Object.hasOwn(pages, tab)) tab = 'Requests';
  app.innerHTML = `<nav aria-label="Operations">${Object.keys(pages).map(name => `<button data-tab="${name}" ${name === tab ? 'aria-current="page"' : ''}>${name}</button>`).join('')}</nav>
    <div class="row"><h1>${tab}</h1><button class="secondary" data-action="refresh">Refresh</button></div>
    ${pages[tab]()}`;
  if (tab === 'Requests') showList();
  if (tab === 'Settings' || tab === 'Plantations') updateHelpers();
}
function updateHelpers() {
  const form = app.querySelector('form[data-api="user"],form[data-api="plot"]');
  if (!form) return;
  const menu = form.elements.resource_id || form.elements.volunteer;
  const linking = !!form.elements.resource_id;
  menu.parentElement.hidden = menu.disabled = linking && form.elements.role.value !== 'volunteer';
  menu.required = !menu.disabled;
  menu.replaceChildren(new Option('Select a local volunteer', ''));
  for (const helper of data.resources) {
    if (helper.kind === 'volunteer' && helper.location === form.elements.location.value && (linking || helper.state === 'available')) {
      menu.add(new Option(helper.name, helper.id));
    }
  }
}
app.addEventListener('change', event => {
  if (['location', 'role'].includes(event.target.name)) updateHelpers();
});
function queue() {
  const rows = data.requests;
  const totals = {
    'All requests': rows.length,
    Pending: count(rows, r => ['submitted', 'review', 'verified'].includes(r.status)),
    Active: count(rows, r => ['assigned', 'active'].includes(r.status)),
    Completed: count(rows, r => r.status === 'completed'),
  };
  return `<section class="metrics">${Object.entries(totals).map(([name, n]) => `<div>${name}<b>${n}</b></div>`).join('')}</section>
    <form class="panel" id="filters">
    <label>Search<input type="search" name="search" placeholder="ID, description or phone" value="${esc(filters.search)}"></label>
    ${Object.entries({ status: [...Object.keys(steps), 'completed', 'cancelled'], location: data.branches, service: Object.keys(services) }).map(([key, list]) => `<label>${title(key)}<select name="${key}"><option value="">All</option>${options(list, filters[key])}</select></label>`).join('')}
    <label>Sort<select name="sort">${options(['newest', 'oldest'], filters.sort)}</select></label>
    ${readonly() ? '' : '<button type="button" data-action="export" class="secondary">Export CSV</button>'}</form>
    <div id="list"></div>
    ${renderAdminPortals()}`;
}
function filtered() {
  return data.requests.filter(r => ['service', 'location', 'status'].every(k => !filters[k] || filters[k] === r[k]) &&
    [r.id, r.text, r.phone].join(' ').toLowerCase().includes((filters.search || '').trim().toLowerCase()))
    .sort((a, b) => filters.sort === 'oldest' ? a.id - b.id : b.id - a.id);
}
function showList() {
  $('#list').innerHTML = filtered().map(r => `<details data-id="${esc(r.id)}" ${expanded === r.id ? 'open' : ''}>
    <summary><strong>#${esc(r.id)} · ${title(r.service)}</strong> ${tag(r.status)} · ${esc(r.location)} · <time>${esc(r.created)}</time></summary>
    <p>${esc(r.text)}</p><p>${esc(r.phone)} ${esc(r.blood_group)}</p>
    ${!readonly() && r.service === 'blood' ? `<p>Available local registrations with the same group · ${r.donors.map(id => '#' + id).join(', ') || 'None'}. Eligibility and donation decisions require a blood bank and qualified professionals.</p>` : ''}
    ${(r.duplicates || []).map(d => `<p class="tag review">Possible duplicate #${esc(d.id)} · score ${esc(d.score)} · ${esc(d.reason)}. Verify before closing.</p>`).join('')}
    ${r.resources?.length ? `<p>Assignment · ${r.resources.map(resourceName).join(', ')}</p>` : ''}
    <ol>${(r.history || []).map(h => `<li>${title(h.status)} <time>${esc(h.created)}</time> ${esc(h.note)}</li>`).join('')}</ol>
    ${!readonly() && steps[r.status] ? transition(r) : ''}</details>`).join('') || empty;
}
function transition(r) {
  const choices = r.recommendations || [];
  return `<form data-api="status" data-id="${esc(r.id)}">
    ${r.status === 'verified' ? `<fieldset><legend>Available recommendations · select for dispatch</legend>
      ${choices.map(id => `<label><input type="checkbox" name="resources" value="${esc(id)}"> ${resourceName(id)}</label>`).join('') || 'No match. Check branch availability under Resources.'}</fieldset>` : ''}
    ${r.status === 'review' ? `<label>Service<select name="service">${options(Object.keys(services), r.service)}</select></label>
      <label>Branch<select name="location">${options(data.branches, r.location)}</select></label>` : ''}
    <label>Internal note<input name="note" maxlength="500" placeholder="Avoid personal details"></label>
    <button value="${steps[r.status]}" ${r.status === 'verified' && !choices.length ? 'disabled' : ''}>${actions[r.status]}</button>
    <button class="danger" value="cancelled">Cancel request</button>
  </form>`;
}
function inventory() {
  return `<form data-api="resource" class="panel"><label>Name<input name="name" required></label><label>Type<select name="kind">${options(['rath', 'freezer', 'volunteer'])}</select></label>${branch()}<button>Add resource</button></form>
    <section class="grid">${data.resources.map(x => `<div class="panel"><h2>${esc(x.name)}</h2><p>${title(x.kind)} · ${esc(x.location)}</p><p>${tag(x.state)}</p>
    ${x.state === 'busy' ? '' : `<form data-api="resource" data-id="${esc(x.id)}"><button class="secondary" name="state" value="${x.state === 'available' ? 'maintenance' : 'available'}">${x.state === 'available' ? 'Mark unavailable' : 'Restore availability'}</button></form>`}</div>`).join('') || empty}</section>`;
}
function plantations() {
  return `<form data-api="plot" class="panel">${branch()}<label>Site<input name="site" required></label>
    <label>Planted<input name="planted" type="number" min="1" required></label>
    <label>Steward (no dispatch)<select required name="volunteer"></select></label><button>Add plot</button></form>
    ${data.plots.map(p => `<section class="panel"><h2>${esc(p.site)} · ${esc(p.location)}</h2>
      <p>${p.planted} planted · ${resourceName(p.volunteer)} · ${p.visits.length ? Math.round(100 * p.visits[0].living / p.planted) + '% surviving' : 'Awaiting visit'}</p>
      <form data-api="visit" data-id="${p.id}"><label>Living trees<input name="living" type="number" min="0" max="${p.planted}" required></label><label>Maintenance<input name="note" maxlength="80" required></label><button>Record visit</button></form>
      ${p.visits.map(v => `<p>${v.created} · ${v.living} living · ${esc(v.note)}</p>`).join('')}</section>`).join('') || empty}`;
}
function enrollment(x) {
  if (!x.verified) return '';
  if (x.kind === 'donor') return `<form data-api="donor" data-id="${x.id}"><button name="available" value="${!x.available}">${x.available ? 'Pause availability' : 'Restore availability'}</button></form>`;
  if (x.kind !== 'member') return '';
  const due = x.payments[0]?.renewal;
  return `<p>${due ? 'Renewal ' + due + (Date.parse(due) <= Date.now() ? ' · Due' : '') : 'No contributions'} · ₹${x.payments.reduce((s, y) => s + y.rupees, 0)} total</p>
    <form data-api="contribution" data-id="${x.id}"><label>Demo amount (₹)<input type="number" min="1" name="rupees" required></label>
    <label>Next renewal<input type="date" name="renewal" required></label><button>Record only · no payment</button></form>
    ${x.payments.map(y => `<p>Demo receipt #${y.id} · ₹${y.rupees} · ${y.created}</p>`).join('')}`;
}
function people() {
  return '<label>Filter by group, branch, name or skill<input id="people-search" type="search"></label><p id="no-match" hidden>No matching registrations</p>' + (data.registrations.map(x => `<section class="panel"><h2>#${x.id} · ${esc(x.name)} · ${title(x.kind)}</h2>
    ${enrollment(x)}
    ${x.last_donation?'<p>Last donation (self-reported) '+esc(x.last_donation)+'</p>':''}
    ${x.skills?'<p>Skills and availability · '+esc(x.skills)+'</p>':''}
    ${x.participation?.map(p=>'<p>Request #'+p.request_id+' · '+(p.released?'released':'assigned')+'</p>').join('')||''}
    <p>${esc(x.location)} · ${esc(x.phone)} ${esc(x.blood_group)}</p>
    ${x.verified ? tag('verified') : `<form data-api="verify" data-id="${esc(x.id)}"><button>Verify registration</button></form>`}</section>`).join('') || empty);
}
app.addEventListener('input', event=>{
 if(event.target.id!=='people-search')return;
 const q=event.target.value.toLowerCase().trim();
 const cards=[...app.querySelectorAll('section.panel')];
 cards.forEach(c=>c.hidden=!c.textContent.toLowerCase().includes(q));
 $('#no-match').hidden=cards.some(c=>!c.hidden);
});
function settings() {
  return `${renderAdminPortals()}
    <h2>Branches</h2><form class="panel" data-api="branch">${data.branches.map(tag).join(' ')}
    <label>New branch<input name="name" required></label><button>Add branch</button></form>
    <h2>Staff access</h2><form class="panel" data-api="user"><label>Username<input name="username" required autocomplete="off"></label>
    <label>Password<input type="password" name="password" autocomplete="new-password" required minlength="12"></label>
    <label>Role<select name="role">${options(['volunteer', 'coordinator', 'admin'])}</select></label>${branch()}<label>Volunteer link<select name="resource_id"></select></label><button>Save account</button></form>
    ${data.users.map(u => `<div class="panel">${esc(u.username)} · ${title(u.role)} · ${esc(u.location)}</div>`).join('')}`;
}
function reports() {
  const { requests, resources } = data;
  const chart = (heading, items, field, groups, match) => `<section class="panel"><h2>${heading}</h2>${groups.map(group => {
    const subset = items.filter(x => x[field] === group);
    const n = count(subset, match);
    return `<label>${title(group)} · ${n} of ${subset.length}<progress value="${n}" max="${subset.length || 1}"></progress></label>`;
  }).join('')}</section>`;
  const done = r => r.status === 'completed';
  const responseMinutes = requests.flatMap(r => {
    const review = r.history.find(h => h.status === 'review');
    const utc = s => Date.parse(s.replace(' ', 'T') + 'Z');
    return review ? [(utc(review.created) - utc(r.created)) / 60000] : [];
  });
  const used = new Set(requests.flatMap(r => r.resources));
  const recent = requests.flatMap(r => r.history.map(h => ({ ...h, id: r.id }))).sort((a, b) => b.created.localeCompare(a.created)).slice(0, 10);
  return `<section class="panel"><h2>Operational activity · demo</h2>
    <p>Mean time to review · ${responseMinutes.length ? (responseMinutes.reduce((a, b) => a + b, 0) / responseMinutes.length).toFixed(1) + ' min across ' + responseMinutes.length + ' reviewed cases' : 'No reviewed cases'}</p>
    <p>Volunteers assigned at least once · ${resources.filter(r => r.kind === 'volunteer' && used.has(r.id)).length} · Equipment currently in use · ${resources.filter(r => r.kind !== 'volunteer' && r.state === 'busy').length}</p></section>
    <div class="grid">${chart('Completed by branch', requests, 'location', data.branches, done)}
    ${chart('Completed by service', requests, 'service', Object.keys(services), done)}
    ${chart('Available resources', resources, 'kind', ['volunteer', 'rath', 'freezer'], x => x.state === 'available')}</div>
    <section class="panel"><h2>Recent activity</h2>${recent.map(h => `<p>#${esc(h.id)} · ${title(h.status)} · <time>${esc(h.created)}</time></p>`).join('') || 'No recent activity.'}</section>
    ${renderAdminPortals()}`;
}

function exportReport() {
  const keys = ['id', 'service', 'location', 'status', 'created'];
  const csv = [keys.join(','), ...filtered().map(row => keys.map(k => {
    let value = String(row[k]);
    if (/^\s*[=+@-]/.test(value)) value = "'" + value;
    return '"' + value.replaceAll('"', '""') + '"';
  }).join(','))].join('\r\n');
  const a = document.createElement('a');
  a.download = 'mukti-requests.csv';
  a.href = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv' }));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
document.addEventListener('click', async event => {
  const { tab: next, action } = event.target.dataset;
  if (!next && !action) return;
  message.textContent = '';
  try {
    if (next) { tab = next; render(); }
    if (action === 'logout') { await api('logout', {}); signIn(); }
    if (action === 'refresh') await refresh();
    if (action === 'export') exportReport();
  } catch (e) { message.textContent = e.message; }
});
app.addEventListener('input', event => {
  if (event.target.form?.id === 'filters') {
    filters = Object.fromEntries(new FormData(event.target.form));
    showList();
  }
});
app.addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.target;
  if (form.id === 'filters') return;
  const button = event.submitter;
  if (!button) return;
  const path = form.dataset.api || form.id;
  const fields = new FormData(form);
  const body = Object.fromEntries(fields);
  if (form.dataset.id) body.id = Number(form.dataset.id);
  message.textContent = '';
  if (path === 'status') {
    body.status = button.value;
    body.resources = fields.getAll('resources').map(Number);
    if (body.status === 'assigned' && !body.resources.length) {
      message.textContent = 'Select a resource before approving dispatch.';
      return;
    }
    if (body.status === 'cancelled' && !confirm('Cancel request #' + body.id + '?')) return;
    if (body.status === 'cancelled') { delete body.service; delete body.location; }
    expanded = body.id;
  }
  if (path === 'user') {
    if (body.role === 'volunteer') {
      body.resource_id = Number(body.resource_id);
      if (!body.resource_id) { message.textContent = 'Link a volunteer from the same branch.'; return; }
    } else delete body.resource_id;
    if (data.users.some(u => u.username === body.username) && !confirm('Replace password and access for this existing account?')) return;
  }
  if (button.name) body[button.name] = button.value;
  button.disabled = true;
  try {
    app.inert = true;
    await api(path, body);
    await refresh();
  } catch (e) { message.textContent = e.message; button.disabled = false; }
  finally { app.inert = false; }
});
refresh().catch(e => { if (!$('#login')) { signIn(); message.textContent = e.message; } });
