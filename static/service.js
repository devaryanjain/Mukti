'use strict';
(function () {
  const C = window.MUKTI_CONFIG;
  const $ = s => document.querySelector(s);
  const modal = $('#app-dialog');
  const panel = $('#panel');
  const hi = localStorage.lang === 'hi';
  const t = (en, h) => (hi ? h : en);
  const esc = v => String(v ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
  const translate = k => (hi && Object.hasOwn(C.labels, k) ? C.labels[k] : k);
  const statusOf = k => (hi ? translate(k) : ({ review: 'under review', active: 'in progress' }[k] || k));
  const slug = location.pathname.split('/').filter(Boolean).pop() || 'rath';
  const service = C.services[slug] || C.services.rath;
  const serviceKeys = Object.keys(C.services);
  const nameOf = k => (C.services[k] ? (hi ? C.services[k].hi : C.services[k].en) : translate(k));
  const svgIcon = path => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
  const extAttrs = 'target="_blank" rel="noopener noreferrer"';
  const demo = t(
    'Student capstone demo · Use fictional details only. No live dispatch or real payments.',
    'छात्र कैप्सटोन डेमो · केवल काल्पनिक विवरण दर्ज करें। वास्तविक सेवा या भुगतान उपलब्ध नहीं है।'
  );

  document.documentElement.lang = hi ? 'hi' : 'en';
  document.title = `${hi ? service.hi : service.en} • ${t('Mukti Sanstha', 'मुक्ति संस्था')}`;
  $('#close').ariaLabel = t('Close', 'बंद करें');
  $('#ai-fab-label').textContent = t('Ask Mukti AI', 'मुक्ति AI');

  $('#site-utility').className = 'site-utility';
  $('#site-utility').innerHTML = `
    <div class="utility-inner">
      <div><span class="utility-dot" aria-hidden="true"></span>${t('Mukti Sanstha · Dedicated Service Page', 'मुक्ति संस्था · विस्तृत सेवा पृष्ठ')}</div>
      <div class="utility-links">
        <a href="/">← ${t('Back to Home', 'मुख्य पृष्ठ')}</a>
        <a href="${C.facebookUrl}" ${extAttrs}>Facebook ↗</a>
        <a href="/admin">${t('Staff Portal', 'स्टाफ पोर्टल')} →</a>
      </div>
    </div>`;

  $('#site-header').innerHTML = `
    <div class="nav-inner">
      <a class="brand" href="/">
        <img src="${C.logo}" alt="${t('Mukti Sanstha logo', 'मुक्ति संस्था लोगो')}">
        <span class="brand-text">
          <span class="brand-name">${t('Mukti', 'मुक्ति')}</span>
          <span class="brand-sub">${t('Community Service', 'सामुदायिक सेवा')}</span>
        </span>
      </a>
      <nav class="primary-nav" aria-label="${t('Services navigation', 'सेवा नेविगेशन')}">
        <a class="nav-link" href="/">${t('Home', 'मुख्य पृष्ठ')}</a>
        ${serviceKeys.map(k => `<a class="nav-link${k === slug ? ' is-active' : ''}" href="/services/${k}">${nameOf(k)}</a>`).join('')}
      </nav>
      <div class="header-actions">
        <button class="btn secondary" id="lang" type="button">${t('हिन्दी', 'English')}</button>
        <a class="btn" href="#track">${t('Track request', 'स्थिति देखें')}</a>
      </div>
    </div>`;

  $('#lang').onclick = () => {
    localStorage.lang = hi ? 'en' : 'hi';
    location.reload();
  };

  $('#main').innerHTML = `
    <section class="service-page-hero">
      <img src="${service.image}" alt="${esc(hi ? service.hi : service.en)}">
      <div class="container">
        <div class="breadcrumb">
          <a href="/">${t('Home', 'मुख्य पृष्ठ')}</a><span>/</span>
          <a href="/#services">${t('Services', 'सेवाएँ')}</a><span>/</span>
          <span>${esc(hi ? service.hi : service.en)}</span>
        </div>
        <span class="badge badge-glass service-hero-badge">${esc(hi ? service.tagHi : service.tagEn)}</span>
        <h1>${esc(hi ? service.hi : service.en)}</h1>
        <p>${esc(hi ? service.shortHi : service.shortEn)}</p>
        <div class="hero-actions service-hero-actions">
          <a href="#request/${slug}" class="btn btn-light">${t('Request help', 'सहायता लें')} →</a>
          ${service.externalUrl ? `<a href="${service.externalUrl}" ${extAttrs} class="btn btn-ghost-light">${esc(hi ? service.externalLabelHi : service.externalLabelEn)} ↗</a>` : ''}
          ${slug === 'blood' ? `<a href="#donor" class="btn btn-magenta">${t('Register as donor', 'रक्तदाता बनें')}</a>` : ''}
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="service-detail-grid">
          <div>
            <span class="eyebrow">${t('Service Overview', 'सेवा विवरण')}</span>
            <h2>${t('About this programme', 'इस सेवा के बारे में')}</h2>
            <p class="service-overview-lead">${esc(hi ? service.overviewHi : service.overviewEn)}</p>
            <div class="notice-box service-notice-gap">${esc(hi ? service.noticeHi : service.noticeEn)}</div>
            <h3 class="service-steps-title">${t('How coordination works', 'समन्वय प्रक्रिया कैसे काम करती है')}</h3>
            <div class="steps-list">
              ${service.steps.map(([te, th, de, dh], i) => `<div class="step-row">
                <div class="step-num">${i + 1}</div>
                <div><h4>${esc(hi ? th : te)}</h4><p>${esc(hi ? dh : de)}</p></div>
              </div>`).join('')}
            </div>
          </div>
          <aside class="service-sidebar">
            <span class="eyebrow">${t('Quick Actions', 'त्वरित विकल्प')}</span>
            <h3>${esc(hi ? service.hi : service.en)}</h3>
            <p class="service-sidebar-copy">${t('Submit a synthetic demo request, ask the multilingual AI assistant, or track an existing private code.', 'डेमो अनुरोध दर्ज करें, AI सहायक से पूछें या गोपनीय कोड से स्थिति देखें।')}</p>
            <a href="#request/${slug}" class="btn">${t('Start demo request', 'डेमो अनुरोध शुरू करें')} →</a>
            ${service.externalUrl ? `<a href="${service.externalUrl}" ${extAttrs} class="btn btn-accent">${esc(hi ? service.externalLabelHi : service.externalLabelEn)} ↗</a>` : ''}
            <a href="#track" class="btn secondary">${t('Track existing request', 'स्थिति देखें')}</a>
            <a href="#chat" class="btn secondary">${t('Ask Mukti AI', 'मुक्ति AI से पूछें')}</a>
            <a href="/#volunteer" class="btn secondary">${t('Volunteer interest', 'स्वयंसेवक बनें')}</a>
            <div class="service-sidebar-note">
              ${t('Proposed branches: Lalitpur · Mahroni · Talbehat. Official contacts await verification.', 'प्रस्तावित शाखाएँ: ललितपुर · महरौनी · तालबेहट। आधिकारिक संपर्क सत्यापन प्रतीक्षित।')}
            </div>
          </aside>
        </div>
      </div>
    </section>

    <section class="section section-lav">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow">${t('Explore More', 'अन्य सेवाएँ')}</span>
            <h2>${t('Other Mukti Services', 'अन्य मुक्ति सेवाएँ')}</h2>
          </div>
          <a href="/#services" class="btn secondary">${t('View all on homepage', 'सभी सेवाएँ देखें')}</a>
        </div>
        <div class="services-grid">
          ${serviceKeys.filter(k => k !== slug).slice(0, 3).map(k => {
            const s = C.services[k];
            return `<article class="service-card">
              <div class="service-media">
                <img src="${s.image}" alt="${esc(hi ? s.hi : s.en)}" loading="lazy">
                <span class="service-photo-tag">${esc(hi ? s.tagHi : s.tagEn)}</span>
                <span class="service-icon-badge">${svgIcon(s.icon)}</span>
              </div>
              <div class="service-body">
                <h3>${esc(hi ? s.hi : s.en)}</h3>
                <p>${esc(hi ? s.shortHi : s.shortEn)}</p>
                <div class="service-links">
                  <a class="card-primary" href="/services/${k}">${t('Open service page', 'सेवा पृष्ठ खोलें')} →</a>
                </div>
              </div>
            </article>`;
          }).join('')}
        </div>
      </div>
    </section>`;

  $('#site-footer').innerHTML = `
    <div class="footer-top-bar">
      <div>
        <strong>${t('Staff & Operations', 'स्टाफ और संचालन')}</strong>
        <span>${t('Manage branch workflows and verified admin portals.', 'शाखा कार्यप्रणाली और सुरक्षित व्यवस्थापक पोर्टल।')}</span>
      </div>
      <a href="/admin" class="btn btn-light">${t('Staff sign in', 'स्टाफ लॉगिन')} →</a>
    </div>
    <div class="footer-bottom">
      <div class="footer-bottom-inner">
        <span>Mukti · Dev Aryan Jain · VIT Vellore</span>
        <a href="/">← ${t('Return to homepage', 'मुख्य पृष्ठ पर लौटें')}</a>
      </div>
    </div>`;

  // Lightweight shared dialog controller for service page
  async function api(path, data) {
    const res = await fetch('/api/' + path, data ? {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
    } : {});
    const body = await res.json();
    if (!res.ok) throw Error(!hi && typeof body.detail === 'string' ? body.detail : t('Check your details', 'विवरण जाँचें'));
    return body;
  }

  let locations = ['Lalitpur', 'Mahroni', 'Talbehat'];
  api('impact').then(d => { locations = d.branches || locations; }).catch(() => {});

  const field = (title, name, attrs = 'maxlength="60"') => `<label>${title}<input required name="${name}" ${attrs}></label>`;
  const select = (title, name, values, optional = false) => `<label>${title}<select name="${name}" ${optional ? '' : 'required'}><option value="">—</option>${values.map(v => `<option value="${v}">${nameOf(v)}</option>`).join('')}</select></label>`;
  const blood = optional => select(t('Blood group', 'रक्त समूह'), 'blood_group', ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'], optional);
  const consent = name => `<label><input type="checkbox" required name="${name}"> ${t('I confirm the details and consent to their storage for coordination.', 'मैं जानकारी की पुष्टि और समन्वय हेतु संग्रह की सहमति देता हूँ।')}</label>`;
  let nextToken = '';

  function show(title, content, action, callback) {
    panel.innerHTML = `<h2 id="title">${title}</h2><p class="modal-demo">${demo}</p><form>${content}${action ? `<button>${action}</button>` : ''}<p role="alert"></p><output></output></form>`;
    if (!modal.open) modal.showModal();
    const form = panel.querySelector('form');
    const loc = form.elements.location;
    if (loc) for (const n of locations) if (!Array.from(loc.options).some(o => o.value === n)) loc.add(new Option(n, n));
    form.onsubmit = async e => {
      e.preventDefault();
      const btn = form.querySelector('button'), err = form.querySelector('[role=alert]'), out = form.querySelector('output:last-child');
      err.textContent = out.textContent = '';
      if (btn) { btn.disabled = true; btn.textContent = t('Please wait…', 'कृपया प्रतीक्षा करें…'); }
      try { await callback(Object.fromEntries(new FormData(form)), out, form); }
      catch (errObj) { err.textContent = errObj.message; }
      finally { if (btn) { btn.disabled = false; btn.textContent = action; } }
    };
    return form;
  }

  function route() {
    const k = location.hash.slice(1);
    if (k === 'chat') {
      show(t('Ask Mukti AI Assistant', 'मुक्ति AI सहायक'), `<label>${t('Ask about services without personal details', 'निजी जानकारी के बिना पूछें')}<textarea name="text" rows="4" required minlength="3" maxlength="500"></textarea></label>`, t('Submit', 'भेजें'), async (data, out) => {
        const d = await api('chat', data);
        out.textContent = [d.mode, d.answer, ...(d.sources || [])].join('\n');
      });
    } else if (k === 'track') {
      show(t('Track request', 'स्थिति देखें'), field(t('Private tracking code', 'गोपनीय ट्रैकिंग कोड'), 'token', 'maxlength="160"'), t('Track request', 'स्थिति देखें'), async (data, out) => {
        const r = await api('track', data);
        out.textContent = [nameOf(r.service) + ' · ' + translate(r.location), statusOf(r.status), ...r.history.map(h => h.created + ' UTC · ' + statusOf(h.status))].join('\n');
      });
      panel.querySelector('[name=token]').value = nextToken;
      nextToken = '';
    } else if (k === 'donor') {
      show(t('Donor registration', 'रक्तदाता पंजीकरण'), field(t('Name', 'नाम'), 'name') + select(t('Nearest branch', 'निकटतम शाखा'), 'location', locations) + field(t('Phone', 'फ़ोन'), 'phone', 'type="tel" pattern="[0-9]{10}"') + blood(false) + consent('consent'), t('Submit', 'भेजें'), async (data, out, f) => {
        await api('register', { ...data, kind: 'donor', consent: true });
        f.reset();
        out.textContent = t('Registration received for review.', 'पंजीकरण समीक्षा के लिए प्राप्त हुआ।');
      });
    } else if (k === 'request' || k.startsWith('request/')) {
      const target = serviceKeys.includes(k.slice(8)) ? k.slice(8) : slug;
      show(t('Request help', 'सहायता लें'), `<label>${t('Describe the need and location', 'ज़रूरत और स्थान बताएँ')}<textarea name="text" rows="4" required minlength="3" maxlength="500"></textarea></label>`, t('Review details', 'विवरण जाँचें'), async (data, out, form) => {
        const d = await api('intake', data);
        const f = show(t('Review your request', 'अनुरोध जाँचें'), `<output></output>${select(t('Service', 'सेवा'), 'service', serviceKeys)}${select(t('Nearest branch', 'निकटतम शाखा'), 'location', locations)}${field(t('Phone', 'फ़ोन'), 'phone', 'type="tel" pattern="[0-9]{10}"')}${blood(true)}${consent('confirmed')}`, t('Submit', 'भेजें'), async (rd, o2, f2) => {
          if (!rd.blood_group) delete rd.blood_group;
          const r = await api('requests', { ...rd, text: data.text, confirmed: true });
          const rc = show(t('Save your private tracking code', 'अपना गोपनीय ट्रैकिंग कोड सहेजें'), `<a href="#track" class="btn">${t('Track request', 'स्थिति देखें')} →</a>`);
          rc.querySelector('output').textContent = statusOf(r.status) + '\n' + r.token;
          rc.querySelector('a').onclick = () => { nextToken = r.token; };
        });
        f.querySelector('output').textContent = [d.mode, d.summary].filter(Boolean).join('\n');
        f.elements.service.value = target;
        f.elements.location.value = d.location || '';
        f.elements.phone.value = d.phone || '';
        const toggle = () => { const bf = f.elements.blood_group; bf.disabled = bf.parentElement.hidden = f.elements.service.value !== 'blood'; };
        f.elements.service.onchange = toggle;
        toggle();
      });
    } else if (modal.open) modal.close();
  }

  $('#close').onclick = () => modal.close();
  modal.onclose = () => { if (!modal.open && location.hash) history.replaceState(null, '', location.pathname); };
  window.addEventListener('hashchange', route);
  route();
})();
