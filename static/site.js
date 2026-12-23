'use strict';
(function () {
  const C = window.MUKTI_CONFIG;
  const $ = s => document.querySelector(s);
  const modal = $('#app-dialog');
  const panel = $('#panel');
  const lightbox = $('#lightbox');
  const hi = localStorage.lang === 'hi';
  const t = (en, h) => (hi ? h : en);
  const esc = v => String(v ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
  const translate = k => (hi && Object.hasOwn(C.labels, k) ? C.labels[k] : k);
  const statusOf = k => (hi ? translate(k) : ({ review: 'under review', active: 'in progress' }[k] || k));
  const nameOf = k => (C.services[k] ? (hi ? C.services[k].hi : C.services[k].en) : translate(k));
  const svgIcon = (path, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
  const caret = '<svg class="nav-caret" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>';
  const extAttrs = 'target="_blank" rel="noopener noreferrer"';
  const demo = t(
    'Local demo · Use fictional details only. No live dispatch or real payments.',
    'स्थानीय डेमो · केवल काल्पनिक विवरण दर्ज करें। वास्तविक सेवा या भुगतान उपलब्ध नहीं है।'
  );
  const askLabel = t('Request help', 'सहायता लें');
  const chatLabel = t('Ask Mukti', 'मुक्ति से पूछें');
  const trackLabel = t('Track request', 'स्थिति देखें');
  const joinLabel = t('Volunteer', 'स्वयंसेवक');

  document.documentElement.lang = hi ? 'hi' : 'en';
  document.title = t('Mukti Sanstha • Community services', 'मुक्ति संस्था • सामुदायिक सेवाएँ');
  $('#close').ariaLabel = t('Close', 'बंद करें');
  if ($('#lightbox-close')) $('#lightbox-close').ariaLabel = t('Close image', 'चित्र बंद करें');
  $('#ai-fab-label').textContent = t('Ask Mukti AI', 'मुक्ति AI');

  // Shared utility bar, header with dropdowns, and footer
  $('#site-utility').className = 'site-utility';
  $('#site-utility').innerHTML = `
    <div class="utility-inner">
      <div><span class="utility-dot" aria-hidden="true"></span>${t('Mukti Sanstha · Lalitpur, Uttar Pradesh · Local demo · Fictional details only', 'मुक्ति संस्था · ललितपुर, उत्तर प्रदेश · स्थानीय डेमो · केवल काल्पनिक विवरण')}</div>
      <div class="utility-links">
        <a href="${C.facebookUrl}" ${extAttrs}>Facebook ↗</a>
        <a href="/services/rath">${t('Mukti Rath', 'मुक्ति रथ')}</a>
        <a href="/admin">${t('Staff Portal', 'स्टाफ पोर्टल')} →</a>
      </div>
    </div>`;

  const serviceKeys = Object.keys(C.services);
  $('#site-header').innerHTML = `
    <div class="nav-inner">
      <a class="brand" href="#main">
        <img src="${C.logo}" alt="${t('Mukti Sanstha official logo', 'मुक्ति संस्था आधिकारिक लोगो')}">
        <span class="brand-text">
          <span class="brand-name">${t('Mukti', 'मुक्ति')}</span>
          <span class="brand-sub">${t('Community Service', 'सामुदायिक सेवा')}</span>
        </span>
      </a>
      <nav class="primary-nav" aria-label="${t('Primary navigation', 'मुख्य नेविगेशन')}">
        <div class="nav-item">
          <a class="nav-link" href="#services">${t('Services', 'सेवाएँ')}${caret}</a>
          <div class="dropdown">
            ${serviceKeys.map(k => `<a href="/services/${k}"><strong>${nameOf(k)}</strong><span>${t('Dedicated service page', 'विस्तृत सेवा पृष्ठ')} →</span></a>`).join('')}
          </div>
        </div>
        <div class="nav-item">
          <a class="nav-link" href="#about">${t('About', 'परिचय')}${caret}</a>
          <div class="dropdown">
            <a href="#about"><strong>${t('Mission & Values', 'उद्देश्य और मूल्य')}</strong><span>${t('Community care principles', 'सामुदायिक सेवा के सिद्धांत')}</span></a>


            <a href="#impact-section"><strong>${t('Impact & Verification', 'प्रभाव और सत्यापन')}</strong><span>${t('Demo requests', 'लाइव डेमो आँकड़े')}</span></a>
          </div>
        </div>
        <div class="nav-item">
          <a class="nav-link" href="#involved">${t('Get Involved', 'जुड़ें')}${caret}</a>
          <div class="dropdown">
            <a href="#volunteer"><strong>${t('Volunteer Registration', 'स्वयंसेवक पंजीकरण')}</strong><span>${t('Support local initiatives', 'स्थानीय सेवा में भाग लें')}</span></a>
            <a href="#donor"><strong>${t('Blood Donor Registry', 'रक्तदाता पंजीकरण')}</strong><span>${t('Coordinator-assisted matching', 'समन्वयक-सहायक मिलान')}</span></a>
            <a href="/static/member.html"><strong>${t('Membership', 'सदस्यता')}</strong><span>${t('No online payments', 'कोई ऑनलाइन भुगतान नहीं')}</span></a>
            <div class="dd-divider"></div>
            <a href="${C.publicApps.rath}" ${extAttrs}><strong>${t('Mukti Rath Form ↗', 'मुक्ति रथ फ़ॉर्म ↗')}</strong><span>tinyurl.com/MuktiRath</span></a>
            <a href="${C.publicApps.freezer}" ${extAttrs}><strong>${t('Mukti Freezer Form ↗', 'फ्रीज़र फ़ॉर्म ↗')}</strong><span>tinyurl.com/MuktiFreezer</span></a>
          </div>
        </div>
        <div class="nav-item">
          <a class="nav-link" href="#gallery">${t('Gallery & Media', 'गैलरी व मीडिया')}${caret}</a>
          <div class="dropdown">
            <a href="/static/community.html"><strong>${t('Activities & Campaigns', 'गतिविधियाँ और अभियान')}</strong><span>${t('Reported community work', 'सामुदायिक कार्य झलक')}</span></a>
            <a href="#gallery"><strong>${t('Categorized Gallery', 'वर्गीकृत गैलरी')}</strong><span>${t('Representative visuals', 'प्रतीकात्मक दृश्य')}</span></a>

            <a href="#facebook"><strong>${t('Facebook Community', 'फेसबुक समुदाय')}</strong><span>${t('Official page link', 'आधिकारिक पेज लिंक')}</span></a>
          </div>
        </div>
        <a class="nav-link" href="#contact">${t('Contact', 'संपर्क')}</a>
      </nav>
      <div class="header-actions">
        <button class="btn secondary" id="lang" type="button">${t('हिन्दी', 'English')}</button>
        <a class="btn" href="#track">${trackLabel}</a>
      </div>
    </div>
    <div class="mobile-nav-strip" aria-label="${t('Quick links', 'त्वरित लिंक')}">
      <a href="#services">${t('Services', 'सेवाएँ')}</a>
      <a href="#about">${t('About', 'परिचय')}</a>

      <a href="#involved">${t('Involved', 'जुड़ें')}</a>
      <a href="#gallery">${t('Gallery', 'गैलरी')}</a>
      <a href="#contact">${t('Contact', 'संपर्क')}</a>
    </div>`;

  $('#lang').onclick = () => {
    localStorage.lang = hi ? 'en' : 'hi';
    location.reload();
  };

  // Main Homepage Structure
  $('#main').innerHTML = `
    <section class="hero" id="hero">
      <img class="hero-bg" src="${C.heroImage}" alt="${t('Serene misty morning road lined with trees in India (representative photo)', 'पेड़ों से घिरा शांत प्रातःकालीन मार्ग (प्रतीकात्मक चित्र)')}">
      <div class="hero-scrim" aria-hidden="true"></div>
      <div class="hero-content">
        <div>
<span class="eyebrow light">${t('Care • Service • Dignity','साथ • सेवा • सम्मान')}</span>
<h1 class="hero-title">${t('For those who have no one,<br><span>we are family.</span>', 'जिनका इस दुनिया में कोई अपना नहीं,<br><span>उनके लिए हम अपने हैं।')}</h1>
          <p class="hero-lead">${t(
            'Coordinating free funeral transport, freezer preservation, blood assistance, plantation drives, and local volunteers across Mukti Sanstha communities—in Hindi, English, or Hinglish.',
            'मुक्ति संस्था के माध्यम से निःशुल्क अंतिम यात्रा वाहन, फ्रीज़र सहायता, रक्त समन्वय, वृक्षारोपण और स्थानीय स्वयंसेवक सेवा—हिंदी, अंग्रेज़ी या हिंग्लिश में।'
          )}</p>
          <div class="hero-actions">
            <a href="#request" class="btn btn-light">${askLabel} →</a>
            <a href="#chat" class="btn btn-ghost-light">${chatLabel}</a>
            <a href="#services" class="btn btn-ghost-light">${t('Explore services', 'सेवाएँ देखें')}</a>
          </div>
          <div class="hero-note">
            <span class="badge badge-glass">${t('Demo · No dispatch or payments', 'डेमो · कोई वास्तविक सेवा या भुगतान नहीं')}</span>
            <span>${t('Illustrative photograph', 'प्रतीकात्मक चित्र')}</span>
          </div>
        </div>
        <aside class="hero-card" aria-label="${t('Mukti overview', 'मुक्ति संक्षिप्त परिचय')}">
          <div class="hero-card-brand">
            <img src="${C.logo}" alt="${t('Mukti emblem', 'मुक्ति प्रतीक')}">
            <div>
              <h3>${t('Mukti Sanstha', 'मुक्ति संस्था')}</h3>
              <small>${t('How we can help', 'हम कैसे मदद कर सकते हैं')}</small>
            </div>
          </div>
          <ul class="hero-highlights">
            <li><span class="dot" aria-hidden="true"></span><span>${t('No account needed to submit a help request or track status privately.', 'अनुरोध दर्ज करने या निजी स्थिति देखने के लिए खाते की आवश्यकता नहीं।')}</span></li>
            <li><span class="dot" aria-hidden="true"></span><span>${t('Ask about services in Hindi, English or Hinglish.', 'सेवाओं के बारे में हिंदी, अंग्रेज़ी या हिंग्लिश में पूछें।')}</span></li>
            <li><span class="dot" aria-hidden="true"></span><span>${t('Every dispatch and volunteer assignment is reviewed and approved by people.', 'प्रत्येक वाहन और स्वयंसेवक आवंटन की पुष्टि केवल व्यक्ति द्वारा की जाती है।')}</span></li>
          </ul>
        </aside>
      </div>
    </section>

    <div class="quick-wrap" aria-label="${t('Quick assistance actions', 'त्वरित सहायता विकल्प')}">
      <div class="quick-grid">
        <a class="quick-card" href="#rath">
          <div class="quick-card-top"><span class="quick-icon">${svgIcon(C.services.rath.icon)}</span><span class="badge badge-ocean">${t('Transport', 'वाहन')}</span></div>
          <h3>${nameOf('rath')}</h3>
          <p>${t('Request free funeral transport review in your branch.', 'अपनी शाखा में निःशुल्क अंतिम यात्रा वाहन समीक्षा।')}</p>
          <span class="quick-meta">${t('Quick request', 'त्वरित अनुरोध')} →</span>
        </a>
        <a class="quick-card" href="#freezer">
          <div class="quick-card-top"><span class="quick-icon">${svgIcon(C.services.freezer.icon)}</span><span class="badge badge-lav">${t('Equipment', 'उपकरण')}</span></div>
          <h3>${nameOf('freezer')}</h3>
          <p>${t('Check preservation freezer availability with a coordinator.', 'समन्वयक से फ्रीज़र उपलब्धता की जाँच करें।')}</p>
          <span class="quick-meta">${t('Quick request', 'त्वरित अनुरोध')} →</span>
        </a>
        <a class="quick-card" href="#blood">
          <div class="quick-card-top"><span class="quick-icon">${svgIcon(C.services.blood.icon)}</span><span class="badge badge-magenta">${t('Blood Aid', 'रक्त सहायता')}</span></div>
          <h3>${nameOf('blood')}</h3>
          <p>${t('Coordinate blood requests or register as a voluntary donor.', 'रक्त अनुरोध या स्वैच्छिक रक्तदाता पंजीकरण।')}</p>
          <span class="quick-meta">${t('Blood assistance', 'रक्त समन्वय')} →</span>
        </a>
        <a class="quick-card" href="#track">
          <div class="quick-card-top"><span class="quick-icon">${svgIcon('M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11')}</span><span class="badge badge-live">${t('Private', 'गोपनीय')}</span></div>
          <h3>${trackLabel}</h3>
          <p>${t('Follow live status updates using your private tracking code.', 'अपने गोपनीय कोड से अनुरोध की स्थिति देखें।')}</p>
          <span class="quick-meta">${t('Open tracker', 'स्थिति खोलें')} →</span>
        </a>
      </div>
    </div>

    <section class="section" id="services">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow">${t('Our Core Services', 'हमारी मुख्य सेवाएँ')}</span>
            <h2>${t('How can we help your family?', 'हम आपके परिवार की कैसे मदद कर सकते हैं?')}</h2>
          </div>
          <p>${t(
            'Explore all six community coordination pillars. Select a card for quick assistance or open its dedicated full service page.',
            'सभी छह सामुदायिक सेवा स्तंभ देखें। त्वरित सहायता के लिए कार्ड चुनें या विस्तृत सेवा पृष्ठ खोलें।'
          )}</p>
        </div>
        <div class="services-grid">
          ${serviceKeys.map(k => {
            const s = C.services[k];
            return `<article class="service-card">
              <div class="service-media">
                <img src="${s.image}" alt="${esc(hi ? s.hi : s.en)} — ${esc(hi ? s.tagHi : s.tagEn)}" loading="lazy">
                <span class="service-photo-tag">${esc(hi ? s.tagHi : s.tagEn)}</span>
                <span class="service-icon-badge">${svgIcon(s.icon)}</span>
              </div>
              <div class="service-body">
                <h3>${esc(hi ? s.hi : s.en)}</h3>
                <p>${esc(hi ? s.shortHi : s.shortEn)}</p>
                <div class="service-links">
                  <a class="card-primary" href="#${k}">${t('Quick help & details', 'त्वरित जानकारी')} →</a>
                  <a class="card-page" href="/services/${k}">${t('Full page', 'पूरा पृष्ठ')} ↗</a>
                </div>
              </div>
            </article>`;
          }).join('')}
        </div>

        <div class="portal-banner" aria-label="${t('Public application links', 'सार्वजनिक आवेदन लिंक')}">
          <div>
            <span class="eyebrow light">${t('Public Applications', 'सार्वजनिक आवेदन')}</span>
            <h3>${t('Official Public Service Links', 'सार्वजनिक सेवा आवेदन लिंक')}</h3>
            <p>${t(
              'Access the publicly shared Mukti Rath and Mukti Freezer application links directly. Administrative record ledgers and executive dashboards are strictly restricted to authorized administrators behind staff login.',
              'सार्वजनिक मुक्ति रथ और मुक्ति फ्रीज़र आवेदन लिंक सीधे खोलें। प्रशासनिक रिकॉर्ड और डैशबोर्ड केवल अधिकृत व्यवस्थापकों के लिए स्टाफ लॉगिन के पीछे सुरक्षित हैं।'
            )}</p>
          </div>
          <div class="portal-cards">
            <a class="portal-link-card" href="${C.publicApps.rath}" ${extAttrs}>
              <strong>${t('Mukti Rath Application', 'मुक्ति रथ आवेदन')}</strong>
              <small>tinyurl.com/MuktiRath</small>
              <span>${t('Open external link', 'बाहरी लिंक खोलें')} ↗</span>
            </a>
            <a class="portal-link-card" href="${C.publicApps.freezer}" ${extAttrs}>
              <strong>${t('Mukti Freezer Application', 'मुक्ति फ्रीज़र आवेदन')}</strong>
              <small>tinyurl.com/MuktiFreezer</small>
              <span>${t('Open external link', 'बाहरी लिंक खोलें')} ↗</span>
            </a>
          </div>
        </div>
      </div>
    </section>

<section class="section" id="about"><div class="container"><h2>${t('About Mukti','मुक्ति के बारे में')}</h2>
<p>${t('Families can ask for help with funeral transport, freezer support and blood donation coordination.','परिवार अंतिम यात्रा वाहन, फ्रीज़र और रक्तदान समन्वय के लिए सहायता माँग सकते हैं।')}</p>
<a class="btn secondary" href="/static/community.html">${t('Organisation and updates','संस्था और समाचार')}</a>
<div id="impact-section"><p id="impact" aria-live="polite"></p></div></div></section>

    <section class="section section-lav" id="involved">
      <div class="container">
        <div class="section-center">
          <span class="eyebrow">${t('Get Involved', 'सहभागिता')}</span>
          <h2>${t('Stand With Your Community', 'अपने समुदाय के साथ खड़े हों')}</h2>
          <p>${t('Register your interest in volunteering, voluntary blood donation, or organisational membership using the live demo database.', 'लाइव डेमो डेटाबेस के माध्यम से स्वयंसेवा, स्वैच्छिक रक्तदान या सदस्यता में रुचि दर्ज करें।')}</p>
        </div>
        <div class="involve-grid">
          <article class="involve-card">
            <span class="badge badge-ocean">${t('Volunteer', 'स्वयंसेवक')}</span>
            <h3>${t('Volunteer Registration', 'स्वयंसेवक पंजीकरण')}</h3>
            <p>${t('Join local community care, bereavement support, plantation stewardship, and relief readiness across participating branches.', 'स्थानीय सामुदायिक सेवा, शोक सहायता, वृक्षारोपण संरक्षण और राहत तैयारियों में भाग लें।')}</p>
            <div class="note">${t('Registration goes to staff review. Coordinators verify volunteers before assigning tasks.', 'पंजीकरण समीक्षा के लिए जाता है। सत्यापन के बाद ही कार्य आवंटित होते हैं।')}</div>
            <div class="involve-actions"><a href="#volunteer" class="btn">${t('Register as volunteer', 'स्वयंसेवक बनें')} →</a></div>
          </article>
          <article class="involve-card blood">
            <span class="badge badge-magenta">${t('Blood Assistance', 'रक्त सहायता')}</span>
            <h3>${t('Blood Donor Registry', 'रक्तदाता पंजीकरण')}</h3>
            <p>${t('Express willingness to be contacted by a branch coordinator when your blood group is requested locally.', 'आवश्यकता पड़ने पर शाखा समन्वयक से संपर्क हेतु अपनी स्वैच्छिक उपलब्धता दर्ज करें।')}</p>
            <div class="note">${t('Medical eligibility, screening and donation decisions remain exclusively with licensed blood banks.', 'चिकित्सकीय पात्रता, जाँच और रक्तदान निर्णय केवल लाइसेंस प्राप्त ब्लड बैंक करते हैं।')}</div>
            <div class="involve-actions">
              <a href="#donor" class="btn btn-magenta">${t('Register as donor', 'रक्तदाता बनें')} →</a>
              <a href="/services/blood" class="btn secondary">${t('Details', 'विवरण')}</a>
            </div>
          </article>
          <article class="involve-card member">
            <span class="badge badge-lav">${t('Membership', 'सदस्यता')}</span>
            <h3>${t('Membership Registration', 'सदस्यता पंजीकरण')}</h3>
            <p>${t('Apply for membership, check your status or download your digital card.', 'सदस्यता के लिए आवेदन करें, स्थिति देखें या डिजिटल कार्ड डाउनलोड करें।')}</p>
            <div class="note">${t('No payments are collected.', 'कोई वास्तविक भुगतान नहीं लिया जाता।')}</div>
            <div class="involve-actions"><a class="btn secondary" href="/static/member.html">${t('Apply or sign in','आवेदन या लॉग इन')}</a> <a href="#member" class="btn btn-accent">${t('Register interest', 'रुचि दर्ज करें')} →</a></div>
          </article>
        </div>
      </div>
    </section>

    <section class="section section-lav" id="gallery">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow">${t('Categorized Gallery', 'वर्गीकृत गैलरी')}</span>
            <h2>${t('Our services in pictures', 'दृश्य अभिलेखागार (प्रतीकात्मक चित्र)')}</h2>
          </div>
          <p>${t(
            'Choose a picture to enlarge it. These images illustrate our services.',
            'चित्र बड़ा करने के लिए उसे चुनें। ये तस्वीरें सेवाओं के प्रतीकात्मक उदाहरण हैं।'
          )}</p>
        </div>
        <div class="filter-bar" role="group" aria-label="${t('Filter gallery by category', 'श्रेणी के अनुसार फ़िल्टर करें')}">
          ${C.galleryCategories.map(([id, en, h], idx) => `<button type="button" class="filter-btn" data-filter="${id}" aria-pressed="${idx === 0 ? 'true' : 'false'}">${esc(hi ? h : en)}</button>`).join('')}
        </div>
        <div class="gallery-grid" id="gallery-grid"></div>
      </div>
    </section>

    <section class="section section-soft" id="facebook">
      <div class="container">
        <div class="fb-card">
          <div class="fb-logo-ring">
            <img src="${C.logo}" alt="${t('Mukti Sanstha logo', 'मुक्ति संस्था लोगो')}">
          </div>
          <div>
            <span class="eyebrow">${t('Facebook Community', 'फेसबुक समुदाय')}</span>
            <h3 class="fb-title">${t('Connect with Mukti Sanstha on Facebook', 'फेसबुक पर मुक्ति संस्था से जुड़ें')}</h3>
            <p>${t('Visit the official Facebook page to view community announcements, public updates, and shared moments directly on facebook.com/mukti.sanstha.9.', 'सामुदायिक घोषणाओं, सार्वजनिक सूचनाओं और अद्यतनों के लिए आधिकारिक फेसबुक पेज facebook.com/mukti.sanstha.9 देखें।')}</p>
          </div>
          <div class="fb-cta">
            <a class="btn btn-accent" href="${C.facebookUrl}" ${extAttrs}>${t('Visit Official Facebook', 'आधिकारिक फेसबुक खोलें')} ↗</a>
          </div>
        </div>
      </div>
    </section>

    <section class="section" id="contact">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow">${t('Contact & Branches', 'संपर्क और शाखाएँ')}</span>
            <h2>${t('Proposed Coordination Areas', 'प्रस्तावित समन्वय क्षेत्र')}</h2>
          </div>
        </div>
        <div class="contact-grid">
          <div class="branch-list" id="branch-list">
            ${['Lalitpur', 'Mahroni', 'Talbehat'].map(b => `<div class="branch-card">
              <div>
                <h3>${esc(translate(b))}</h3>
              </div>
              <span class="badge badge-demo">${t('Demo Area', 'डेमो क्षेत्र')}</span>
            </div>`).join('')}
          </div>
          <div class="contact-cta-card">
            <span class="eyebrow light">${t('Need Assistance?', 'सहायता चाहिए?')}</span>
            <h3>${t('Submit a demo coordination request anytime.', 'किसी भी समय डेमो समन्वय अनुरोध दर्ज करें।')}</h3>
            <p>${t('Describe your need in Hindi, English, or Hinglish. You will review every suggested detail before confirming and receiving a private tracking code.', 'हिंदी, अंग्रेज़ी या हिंग्लिश में ज़रूरत बताएँ। पुष्टि करने और गोपनीय ट्रैकिंग कोड प्राप्त करने से पहले हर सुझाव जाँचें।')}</p>
            <div class="hero-actions contact-cta-actions">
              <a href="#request" class="btn btn-light">${askLabel} →</a>
              <a href="#chat" class="btn btn-ghost-light">${chatLabel}</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;

  // Footer — NOTE: first <a> inside <footer> links to /admin for clean access & regression check compatibility
  $('#site-footer').innerHTML = `
    <div class="footer-top-bar">
      <div>
        <strong>${t('Staff, Coordinators & Administrators', 'स्टाफ, समन्वयक और व्यवस्थापक')}</strong>
        <span>${t('Sign in to review requests, manage resources, and access administrator-only record portals.', 'अनुरोध समीक्षा, संसाधन प्रबंधन और व्यवस्थापक-सीमित पोर्टल के लिए साइन इन करें।')}</span>
      </div>
      <a href="/admin" class="btn btn-light">${t('Staff sign in', 'स्टाफ लॉगिन')} →</a>
    </div>
    <div class="footer-grid">
      <div>
        <div class="footer-brand">
          <img src="${C.logo}" alt="${t('Mukti Sanstha logo', 'मुक्ति संस्था लोगो')}">
          <div>
            <strong>${t('Mukti Sanstha', 'मुक्ति संस्था')}</strong>
            <small>${t('Lalitpur • Uttar Pradesh', 'ललितपुर • उत्तर प्रदेश')}</small>
          </div>
        </div>
        <p>${t('A local bilingual capstone prototype for humanitarian coordination. Fictional records only. No real dispatch or payment processing.', 'मानवीय सेवा समन्वय हेतु एक स्थानीय द्विभाषी कैप्सटोन प्रोटोटाइप। केवल काल्पनिक डेटा। वास्तविक प्रेषण या भुगतान नहीं।')}</p>
        <a href="${C.facebookUrl}" ${extAttrs} class="btn btn-ghost-light btn-sm footer-fb-btn">Facebook ↗</a>
      </div>
      <div>
        <h4>${t('Services', 'सेवाएँ')}</h4>
        <ul class="footer-links">
          ${serviceKeys.map(k => `<li><a href="/services/${k}">${nameOf(k)}</a></li>`).join('')}
        </ul>
      </div>
      <div>
        <h4>${t('Get Involved', 'जुड़ें')}</h4>
        <ul class="footer-links">
          <li><a href="#request">${askLabel}</a></li>
          <li><a href="#track">${trackLabel}</a></li>
          <li><a href="#volunteer">${t('Volunteer Registration', 'स्वयंसेवक पंजीकरण')}</a></li>
          <li><a href="#donor">${t('Blood Donor Registry', 'रक्तदाता पंजीकरण')}</a></li>
          <li><a href="/static/member.html">${t('Membership', 'सदस्यता')}</a></li>
          <li><a href="${C.publicApps.rath}" ${extAttrs}>${t('Mukti Rath Form ↗', 'मुक्ति रथ फ़ॉर्म ↗')}</a></li>
          <li><a href="${C.publicApps.freezer}" ${extAttrs}>${t('Mukti Freezer Form ↗', 'फ्रीज़र फ़ॉर्म ↗')}</a></li>
        </ul>
      </div>
      <div>
        <h4>${t('Organisation', 'संगठन')}</h4>
        <ul class="footer-links">
          <li><a href="#about">${t('About & Mission', 'परिचय और उद्देश्य')}</a></li>


          <li><a href="/static/community.html">${t('Activities', 'गतिविधियाँ')}</a></li>
          <li><a href="#gallery">${t('Categorized Gallery', 'वर्गीकृत गैलरी')}</a></li>

          <li><a href="#contact">${t('Contact', 'संपर्क')}</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <div class="footer-bottom-inner">
        <span>Mukti · Dev Aryan Jain · VIT Vellore (B.Tech IT 2023–2027)</span>
        <span>${t('Demo only · No real dispatch or payments', 'केवल डेमो · कोई वास्तविक सेवा या भुगतान नहीं')}</span>
      </div>
    </div>`;

  // Categorized Gallery + Lightbox
  function renderGallery(cat) {
    document.querySelectorAll('[data-filter]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.filter === cat));
    });
    const items = cat === 'all' ? C.gallery : C.gallery.filter(g => g.cat === cat);
    $('#gallery-grid').innerHTML = items.map(g => `
      <button type="button" class="gallery-item" data-lightbox="${g.id}">
        <img src="${g.src}" alt="${esc(hi ? g.titleHi : g.titleEn)}" loading="lazy">
        <span class="gallery-caption">
          <strong>${esc(hi ? g.titleHi : g.titleEn)}</strong>
          <span>${esc(hi ? g.noteHi : g.noteEn)}</span>
        </span>
      </button>`).join('');
  }
  document.addEventListener('click', e => {
    const fb = e.target.closest('[data-filter]');
    if (fb) { renderGallery(fb.dataset.filter); return; }
    const lb = e.target.closest('[data-lightbox]');
    if (lb && lightbox) {
      const item = C.gallery.find(g => g.id === lb.dataset.lightbox);
      if (item) {
        const limg = $('#lightbox-img');
        limg.src = item.src;
        limg.alt = hi ? item.titleHi : item.titleEn;
        limg.hidden = false;
        $('#lightbox-title').textContent = hi ? item.titleHi : item.titleEn;
        $('#lightbox-note').textContent = hi ? item.noteHi : item.noteEn;
        lightbox.showModal();
      }
    }
  });
  if ($('#lightbox-close')) $('#lightbox-close').onclick = () => lightbox.close();
  renderGallery('all');

  // Close dropdown menus cleanly on Escape
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.nav-item.open').forEach(el => el.classList.remove('open'));
    }
  });

  // Backend API helper
  async function api(path, data) {
    const res = await fetch('/api/' + path, data ? {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    } : {});
    const body = await res.json();
    if (!res.ok) {
      if (res.status === 404 && path === 'track') {
        throw Error(t('Tracking code not found. Check the code and try again.', 'ट्रैकिंग कोड नहीं मिला। कोड जाँचकर फिर कोशिश करें।'));
      }
      if (res.status === 429) throw Error(t('Try again in a minute.', 'एक मिनट बाद फिर कोशिश करें।'));
      throw Error(!hi && typeof body.detail === 'string' ? body.detail : t('Check your details', 'विवरण जाँचें'));
    }
    return body;
  }

  let locations = [];
  function addLocations(form) {
    const menu = form?.elements.location;
    if (menu) {
      for (const name of locations) {
        if (!Array.from(menu.options).some(o => o.value === name)) menu.add(new Option(name, name));
      }
    }
  }
  api('impact').then(d => {
    locations = d.branches || [];
    addLocations(document.querySelector('dialog form'));


    $('#impact').textContent = locations.map(translate).join(' · ') + ' — ' + t('Completed requests', 'पूरे अनुरोध') + ' ' + d.completed;
  }).catch(() => {
    $('#impact').textContent = t('Unavailable', 'अनुपलब्ध');
  });

  // Dialog helpers preserving exact existing workflows & selectors
  const field = (title, name, attrs = 'maxlength="60"') => `<label>${title}<input required name="${name}" ${attrs}></label>`;
  const select = (title, name, values, optional = false) => `<label>${title}<select name="${name}" ${optional ? '' : 'required'}><option value="">—</option>${values.map(v => `<option value="${v}">${nameOf(v)}</option>`).join('')}</select></label>`;
  const details = select(t('Nearest branch', 'निकटतम शाखा'), 'location', ['Lalitpur', 'Mahroni', 'Talbehat']) + field(t('Phone', 'फ़ोन'), 'phone', 'type="tel" pattern="[0-9]{10}" placeholder="9876543210"');
  const blood = optional => select(t('Blood group', 'रक्त समूह'), 'blood_group', ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'], optional);
  const consent = name => `<label><input type="checkbox" required name="${name}"> ${t('I confirm the details and consent to their storage for coordination.', 'मैं जानकारी की पुष्टि और समन्वय हेतु संग्रह की सहमति देता हूँ।')}</label>`;
  const send = t('Submit', 'भेजें');

  function show(title, content, action, callback, preForm = '') {
    panel.innerHTML = `<h2 id="title">${title}</h2><p class="modal-demo">${demo}</p>${preForm}<form>${content}${action ? `<button>${action}</button>` : ''}<p role="alert"></p><output></output></form>`;
    if (!modal.open) modal.showModal();
    modal.scrollTop = 0;
    const form = panel.querySelector('form');
    addLocations(form);
    const heading = panel.querySelector('h2');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    form.onsubmit = async e => {
      e.preventDefault();
      const btn = form.querySelector('button[type="submit"], button:not([type])');
      const err = form.querySelector('[role=alert]');
      const out = form.querySelector('output:last-child');
      err.textContent = out.textContent = '';
      if (btn) { btn.disabled = true; btn.textContent = t('Please wait…', 'कृपया प्रतीक्षा करें…'); }
      form.setAttribute('aria-busy', 'true');
      try { await callback(Object.fromEntries(new FormData(form)), out, form); }
      catch (error) {
        err.textContent = error instanceof TypeError
          ? t('Connection lost. Please try again.', 'कनेक्शन टूट गया। फिर कोशिश करें।')
          : error.message;
      } finally {
        form.removeAttribute('aria-busy');
        if (btn) { btn.disabled = false; btn.textContent = action; }
        if (form.isConnected && modal.open && (err.textContent || out.textContent)) {
          (err.textContent ? err : out).scrollIntoView({ block: 'nearest' });
        }
      }
    };
    return form;
  }

  function review(text, d, k) {
    const f = show(
      t('Review your request', 'अनुरोध जाँचें'),
      '<output></output>' + select(t('Service', 'सेवा'), 'service', serviceKeys) + details + blood(true) + consent('confirmed'),
      send,
      async (data, out, form) => {
        if (!data.blood_group) delete data.blood_group;
        const r = await api('requests', { ...data, text, confirmed: true });
        if (form.isConnected && modal.open) {
          const receipt = show(
            t('Save your private tracking code', 'अपना गोपनीय ट्रैकिंग कोड सहेजें'),
            `<div class="modal-actions"><a href="#track" class="btn">${trackLabel} →</a></div>`
          );
          receipt.querySelector('output').textContent = statusOf(r.status) + '\n' + r.token;
          receipt.querySelector('a').onclick = () => { nextToken = r.token; };
        }
      }
    );
    const checks = [...new Set([...(d.missing || []), ...(d.review || [])])];
    f.querySelector('output').textContent = [
      d.mode==='Demo rules'?t('Review the suggested details','सुझाए गए विवरण जाँचें'):d.mode,
      d.summary,
      t('Suggested priority: ', 'सुझाई गई प्राथमिकता: ') + translate(d.urgency),
      checks.length ? t('Check: ', 'जाँचें: ') + checks.map(translate).join(', ') : '',
    ].filter(Boolean).join('\n');
    for (const key of ['phone', 'location', 'service']) f.elements[key].value = d[key] || '';
    if (k) f.elements.service.value = k;
    const bloodMatch = text.match(/(?:^|\s)(AB|A|B|O)\s*(\+|-|positive|negative|पॉजिटिव|नेगेटिव)(?=\s|$|[.,])/i);
    if(bloodMatch) f.elements.blood_group.value=bloodMatch[1].toUpperCase()+(/^(\+|positive|पॉजिटिव)$/i.test(bloodMatch[2])?'+':'-');
    function toggleBlood() {
      const bf = f.elements.blood_group;
      bf.disabled = bf.parentElement.hidden = f.elements.service.value !== 'blood';
    }
    f.elements.service.onchange = toggleBlood;
    toggleBlood();
  }

  const kinds = {
    volunteer: t('Volunteer Registration', 'स्वयंसेवक पंजीकरण'),
    member: t('Membership interest · No payments', 'सदस्यता · कोई भुगतान नहीं'),
    donor: t('Donor registration', 'रक्तदाता पंजीकरण'),
  };
  let nextToken = '';

  function route() {
    const k = location.hash.slice(1);
    if (Object.hasOwn(C.services, k)) {
      const s = C.services[k];
      show(
        nameOf(k),
        `<img class="modal-banner" src="${s.image}" alt="${esc(nameOf(k))}">
         <span class="service-modal-icon">${svgIcon(s.icon)}</span>
         <p>${esc(hi ? s.shortHi : s.shortEn)}</p>
         <div class="notice-box">${esc(hi ? s.noticeHi : s.noticeEn)}</div>
         <div class="modal-actions">
           <a class="btn" href="#request/${k}">${askLabel}</a>
           <a class="btn secondary" href="/services/${k}">${t('Open full page', 'पूरा पृष्ठ खोलें')} ↗</a>
           ${k === 'blood' ? `<a class="btn btn-magenta" href="#donor">${kinds.donor}</a>` : ''}
           ${s.externalUrl ? `<a class="btn secondary" href="${s.externalUrl}" ${extAttrs}>${esc(hi ? s.externalLabelHi : s.externalLabelEn)} ↗</a>` : ''}
         </div>`
      );
    } else if (k === 'request' || (k.startsWith('request/') && Object.hasOwn(C.services, k.slice(8))) || k === 'chat') {
      const bot = k === 'chat';
      let topic = '';
      const turns = [];
      const chips = bot
        ? `<div class="chip-row">${(hi ? ['मुक्ति रथ', 'फ्रीज़र सेवा', 'रक्त सहायता', 'वृक्षारोपण'] : ['Mukti Rath', 'Freezer support', 'Blood assistance', 'Tree planting']).map(q => `<button type="button" class="chip" data-prompt="${esc(q)}">${esc(q)}</button>`).join('')}</div>`
        : '';
      const form = show(
        bot ? t('Ask Mukti AI Assistant', 'मुक्ति AI सहायक') : askLabel,
        `<label>${bot ? t('Ask about services without personal details', 'निजी जानकारी के बिना सेवाओं के बारे में पूछें') : t('Describe the need and location', 'ज़रूरत और स्थान बताएँ')}<textarea name="text" rows="4" required minlength="3" maxlength="500" placeholder="Lalitpur mein Mukti Rath chahiye"></textarea></label>`,
        bot ? send : t('Review details', 'विवरण जाँचें'),
        async (data, out, f) => {
          const follow = bot && topic && /^(and |what about|how (much|long)|where|when|aur |kitn|kab|kahan|और|कितन|कहाँ|कब)/i.test(data.text.trim());
          const d = await api(bot ? 'chat' : 'intake', follow ? {text:(topic+' — '+data.text).slice(0,500)} : data);
          if (bot) {
            if (!follow && d.sources.length) topic = data.text;
            turns.push([data.text,d]);
            out.replaceChildren();
            for(const [question,reply] of turns.slice(-4)){
              const section=document.createElement('section');
              const strong=document.createElement('strong');
              strong.textContent=question;
              section.append(strong,document.createElement('br'),reply.answer);
              if(reply.sources.length){
                const sources=document.createElement('details');
                const summary=document.createElement('summary');
                summary.textContent=t('Sources','स्रोत')+' · '+reply.sources.map(x=>x.replace(/ \([^)]+\)$/,'')).join(', ');
                sources.append(summary,...reply.sources.map(x=>x+' '));
                section.append(sources);
              }
              if(reply.mode.startsWith('LLM'))section.append(document.createElement('br'),reply.mode);
              out.append(section);
            }
            f.elements.text.value='';
            f.elements.text.placeholder=t('Ask another question','अगला प्रश्न पूछें');
            out.lastElementChild.scrollIntoView({block:'nearest'});
          }
          else if (f.isConnected && modal.open) review(data.text, d, k.slice(8));
        },
        chips
      );
      panel.querySelectorAll('[data-prompt]').forEach(chip => {
        chip.onclick = () => {
          form.elements.text.value = chip.dataset.prompt;
          form.elements.text.focus();
        };
      });
    } else if (k === 'track') {
      show(
        trackLabel,
        field(t('Private tracking code', 'गोपनीय ट्रैकिंग कोड'), 'token', 'maxlength="160"'),
        trackLabel,
        async (data, out) => {
          const r = await api('track', data);
          out.textContent = [
            nameOf(r.service) + ' · ' + translate(r.location),
            statusOf(r.status),
            ...r.history.map(h => h.created + ' UTC · ' + statusOf(h.status)),
          ].join('\n');
        }
      );
    } else if(k==='donor-choice'){
      show(t('Donor preferences','रक्तदाता विकल्प'),field(t('Private code','निजी कोड'),'token')+
        '<label>'+t('Choice','विकल्प')+'<select name="choice"><option value="pause">'+t('Pause','विराम')+'</option><option value="available">'+t('Available','उपलब्ध')+'</option><option value="withdraw">'+t('Withdraw consent','सहमति वापस लें')+'</option></select></label>',send,
        async(data,out)=>{
         if(data.choice==='withdraw'&&!confirm(t('Withdraw permanently?','सहमति स्थायी रूप से वापस लें?')))return;
         await api('donor-choice',data);out.textContent=t('Preferences saved','विकल्प सहेजे गए');
        });
    } else if (Object.hasOwn(kinds, k)) {
      show(
        kinds[k],
        field(t('Name', 'नाम'), 'name') + details + (k === 'donor' ? blood(false)+'<label>'+t('Last donation (optional)','पिछला रक्तदान (वैकल्पिक)')+'<input type="date" name="last_donation"></label><a href="#donor-choice">'+t('Update availability or withdraw consent','उपलब्धता बदलें या सहमति वापस लें')+'</a>' : k==='volunteer'?'<label>'+t('Skills and availability (optional)','कौशल और उपलब्धता (वैकल्पिक)')+'<input name="skills" maxlength="160"></label>':'') + consent('consent'),
        send,
        async (data, out, form) => {
          if(!data.last_donation) delete data.last_donation;
          const result=await api('register', { ...data, kind: k, consent: true });
          form.reset();
          out.textContent = t('Registration received for review.', 'पंजीकरण समीक्षा के लिए प्राप्त हुआ।');
          if(result.control) out.textContent+=t(' Save your private availability code. For duplicate submissions keep the original code. ',' उपलब्धता का निजी कोड रखें। दोबारा फ़ॉर्म भरने पर मूल कोड ही रखें। ')+result.control;
        }
      );
    } else if (modal.open) {
      modal.close();
    }
    if (k === 'track') panel.querySelector('[name=token]').value = nextToken;
    nextToken = '';
  }

  $('#close').onclick = () => modal.close();
  modal.onclose = () => {
    const keep = ['#services', '#contact', '#main', '#about', '#timeline', '#team', '#involved', '#activities', '#gallery', '#media', '#facebook', '#impact-section'];
    if (!modal.open && !keep.includes(location.hash)) {
      history.replaceState(null, '', location.pathname);
    }
  };
  window.addEventListener('hashchange', route);
  route();
})();