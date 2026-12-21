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
    'Student capstone demo · Use fictional details only. No live dispatch or real payments.',
    'छात्र कैप्सटोन डेमो · केवल काल्पनिक विवरण दर्ज करें। वास्तविक सेवा या भुगतान उपलब्ध नहीं है।'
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
      <div><span class="utility-dot" aria-hidden="true"></span>${t('Mukti Sanstha · Lalitpur, Uttar Pradesh · Student Prototype (Synthetic Data)', 'मुक्ति संस्था · ललितपुर, उत्तर प्रदेश · छात्र प्रोटोटाइप (काल्पनिक डेटा)')}</div>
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
            <a href="#timeline"><strong>${t('History & Timeline', 'इतिहास और समयरेखा')}</strong><span>${t('Reported journey since 2010', '2010 से बताई गई यात्रा')}</span></a>
            <a href="#team"><strong>${t('Founders & Team', 'संस्थापक और टीम')}</strong><span>${t('Leadership & branch roles', 'नेतृत्व और शाखा भूमिकाएँ')}</span></a>
            <a href="#impact-section"><strong>${t('Impact & Verification', 'प्रभाव और सत्यापन')}</strong><span>${t('Live demo DB metrics', 'लाइव डेमो आँकड़े')}</span></a>
          </div>
        </div>
        <div class="nav-item">
          <a class="nav-link" href="#involved">${t('Get Involved', 'जुड़ें')}${caret}</a>
          <div class="dropdown">
            <a href="#volunteer"><strong>${t('Volunteer Registration', 'स्वयंसेवक पंजीकरण')}</strong><span>${t('Support local initiatives', 'स्थानीय सेवा में भाग लें')}</span></a>
            <a href="#donor"><strong>${t('Blood Donor Registry', 'रक्तदाता पंजीकरण')}</strong><span>${t('Coordinator-assisted matching', 'समन्वयक-सहायक मिलान')}</span></a>
            <a href="#member"><strong>${t('Membership Interest', 'सदस्यता रुचि')}</strong><span>${t('No online payments', 'कोई ऑनलाइन भुगतान नहीं')}</span></a>
            <div class="dd-divider"></div>
            <a href="${C.publicApps.rath}" ${extAttrs}><strong>${t('Mukti Rath Form ↗', 'मुक्ति रथ फ़ॉर्म ↗')}</strong><span>tinyurl.com/MuktiRath</span></a>
            <a href="${C.publicApps.freezer}" ${extAttrs}><strong>${t('Mukti Freezer Form ↗', 'फ्रीज़र फ़ॉर्म ↗')}</strong><span>tinyurl.com/MuktiFreezer</span></a>
          </div>
        </div>
        <div class="nav-item">
          <a class="nav-link" href="#gallery">${t('Gallery & Media', 'गैलरी व मीडिया')}${caret}</a>
          <div class="dropdown">
            <a href="#activities"><strong>${t('Activities & Campaigns', 'गतिविधियाँ और अभियान')}</strong><span>${t('Reported community work', 'सामुदायिक कार्य झलक')}</span></a>
            <a href="#gallery"><strong>${t('Categorized Gallery', 'वर्गीकृत गैलरी')}</strong><span>${t('Representative visuals', 'प्रतीकात्मक दृश्य')}</span></a>
            <a href="#media"><strong>${t('Press & Newspaper', 'प्रेस और समाचार पत्र')}</strong><span>${t('Media archive slots', 'मीडिया अभिलेखागार')}</span></a>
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
      <a href="#timeline">${t('Timeline', 'समयरेखा')}</a>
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
          <span class="eyebrow light">${t('Lalitpur · Mahroni · Talbehat · Est. 10 Oct 2010 (Reported)', 'ललितपुर · महरौनी · तालबेहट · स्थापना 10 अक्टूबर 2010 (बताई गई)')}</span>
          <h1 class="hero-title">${t('Dignified care,<br><span>for every neighbour.</span>', 'हर पड़ोसी के लिए,<br><span>सम्मानजनक सेवा।</span>')}</h1>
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
            <span class="badge badge-glass">${t('Student Demo · Synthetic Only', 'छात्र डेमो · काल्पनिक डेटा')}</span>
            <span>${t('Representative imagery · Official verification pending', 'प्रतीकात्मक चित्र · आधिकारिक सत्यापन प्रतीक्षित')}</span>
          </div>
        </div>
        <aside class="hero-card" aria-label="${t('Mukti overview', 'मुक्ति संक्षिप्त परिचय')}">
          <div class="hero-card-brand">
            <img src="${C.logo}" alt="${t('Mukti emblem', 'मुक्ति प्रतीक')}">
            <div>
              <h3>${t('Mukti Sanstha', 'मुक्ति संस्था')}</h3>
              <small>${t('Humanitarian Coordination Prototype', 'मानवीय सेवा समन्वय प्रोटोटाइप')}</small>
            </div>
          </div>
          <ul class="hero-highlights">
            <li><span class="dot" aria-hidden="true"></span><span>${t('No account needed to submit a help request or track status privately.', 'अनुरोध दर्ज करने या निजी स्थिति देखने के लिए खाते की आवश्यकता नहीं।')}</span></li>
            <li><span class="dot" aria-hidden="true"></span><span>${t('Multilingual intake & grounded local AI assistant citing curated service notes.', 'बहुभाषी इनटेक और प्रमाणित सेवा नोट्स पर आधारित स्थानीय AI सहायक।')}</span></li>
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

    <section class="section section-dark" id="impact-section">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow light">${t('Impact & Transparency', 'प्रभाव और पारदर्शिता')}</span>
            <h2>${t('Verified metrics, honest labels.', 'सत्यापित आँकड़े, स्पष्ट पहचान।')}</h2>
          </div>
          <p>${t(
            'We never invent operational totals. Live demo figures come directly from the local SQLite database; organisational history figures carry explicit verification labels.',
            'हम कोई काल्पनिक सेवा संख्या नहीं गढ़ते। लाइव डेमो आँकड़े स्थानीय SQLite डेटाबेस से आते हैं और अन्य विवरण स्पष्ट सत्यापन लेबल के साथ दिखते हैं।'
          )}</p>
        </div>
        <div class="stats-grid">
          <div class="stat-card">
            <span class="badge badge-live">${t('Live Demo DB', 'लाइव डेमो डेटा')}</span>
            <div class="stat-value" id="stat-completed">0</div>
            <div class="stat-label">${t('Completed Requests', 'पूरे अनुरोध')}</div>
            <p class="stat-sub">${t('Updated live from /api/impact', '/api/impact से वास्तविक गिनती')}</p>
          </div>
          <div class="stat-card">
            <span class="badge badge-glass">${t('Proposed Demo', 'प्रस्तावित डेमो')}</span>
            <div class="stat-value" id="stat-branches">3</div>
            <div class="stat-label">${t('Coordination Branches', 'समन्वय शाखाएँ')}</div>
            <p class="stat-sub">${t('Lalitpur · Mahroni · Talbehat', 'ललितपुर · महरौनी · तालबेहट')}</p>
          </div>
          <div class="stat-card">
            <span class="badge badge-glass">${t('Prototype Scope', 'प्रोटोटाइप दायरा')}</span>
            <div class="stat-value">6</div>
            <div class="stat-label">${t('Community Service Pillars', 'मुख्य सेवा स्तंभ')}</div>
            <p class="stat-sub">${t('Dedicated pages + AI intake', 'विस्तृत पृष्ठ + AI सहायता')}</p>
          </div>
          <div class="stat-card">
            <span class="badge badge-demo">${t('Reported · Unverified', 'बताई गई · असत्यापित')}</span>
            <div class="stat-value">2010</div>
            <div class="stat-label">${t('Reported Founding Year', 'स्थापना का बताया वर्ष')}</div>
            <p class="stat-sub">${t('10 Oct 2010 awaiting confirmation', '10 अक्टूबर 2010 · पुष्टि प्रतीक्षित')}</p>
          </div>
        </div>
        <div class="impact-live-strip">
          <p id="impact">${t('Loading branch status…', 'शाखा स्थिति लोड हो रही है…')}</p>
          <a href="#request" class="btn btn-light btn-sm">${t('Submit a demo request', 'डेमो अनुरोध दर्ज करें')} →</a>
        </div>
      </div>
    </section>

    <section class="section section-lav" id="about">
      <div class="container">
        <div class="about-split">
          <div>
            <span class="eyebrow">${t('About Mukti Sanstha', 'मुक्ति संस्था परिचय')}</span>
            <h2>${t('Rooted in dignity, compassion and community care.', 'सम्मान, करुणा और सामुदायिक सहयोग में निहित।')}</h2>
            <p>${t(
              'Mukti Sanstha is reported to have started in Lalitpur, Uttar Pradesh on 10 October 2010. Its mission is described as supporting neighbours through bereavement, blood assistance, environmental planting, and local community relief.',
              'प्राप्त जानकारी के अनुसार मुक्ति संस्था की शुरुआत 10 अक्टूबर 2010 को ललितपुर, उत्तर प्रदेश में हुई। इसका उद्देश्य शोक सहायता, रक्त समन्वय, वृक्षारोपण और स्थानीय सामुदायिक राहत में पड़ोसियों का साथ देना बताया गया है।'
            )}</p>
            <p>${t(
              'This capstone prototype honours that humanitarian ethos with transparent verification labels, private tracking codes, bilingual Hindi/English support, and human-in-the-loop coordination.',
              'यह कैप्सटोन प्रोटोटाइप पारदर्शी सत्यापन लेबल, गोपनीय ट्रैकिंग कोड, द्विभाषी हिंदी/अंग्रेज़ी सहायता और मानव-सत्यापित समन्वय के साथ इसी मानवीय भावना को प्रस्तुत करता है।'
            )}</p>
            <div class="hero-actions">
              <a href="#volunteer" class="btn">${t('Become a volunteer', 'स्वयंसेवक बनें')}</a>
              <a href="#timeline" class="btn secondary">${t('Explore timeline', 'समयरेखा देखें')}</a>
            </div>
          </div>
          <div class="values-grid">
            <div class="value-card">
              <span class="badge badge-ocean">${t('Principle 01', 'सिद्धांत 01')}</span>
              <h4>${t('Dignity First', 'सम्मान सर्वोपरि')}</h4>
              <p>${t('Respectful assistance during bereavement without unnecessary friction.', 'शोक के समय बिना किसी जटिलता के सम्मानजनक सहयोग।')}</p>
            </div>
            <div class="value-card">
              <span class="badge badge-magenta">${t('Principle 02', 'सिद्धांत 02')}</span>
              <h4>${t('Human Oversight', 'मानव निरीक्षण')}</h4>
              <p>${t('AI drafts suggestions only; trained people verify and approve assignments.', 'AI केवल सुझाव देता है; वास्तविक स्वीकृति केवल व्यक्ति करते हैं।')}</p>
            </div>
            <div class="value-card">
              <span class="badge badge-lav">${t('Principle 03', 'सिद्धांत 03')}</span>
              <h4>${t('Privacy & Consent', 'गोपनीयता व सहमति')}</h4>
              <p>${t('Explicit consent checkboxes and separately hashed private tracking codes.', 'स्पष्ट सहमति और अलग से सुरक्षित गोपनीय ट्रैकिंग कोड।')}</p>
            </div>
            <div class="value-card">
              <span class="badge badge-live">${t('Principle 04', 'सिद्धांत 04')}</span>
              <h4>${t('Bilingual Access', 'द्विभाषी पहुँच')}</h4>
              <p>${t('Designed for English, Hindi, and Hinglish community communication.', 'अंग्रेज़ी, हिंदी और हिंग्लिश में सरल सामुदायिक संवाद।')}</p>
            </div>
          </div>
        </div>

        <div class="timeline-box" id="timeline">
          <div class="section-head timeline-head">
            <div>
              <span class="eyebrow">${t('Organisation History', 'संगठन इतिहास')}</span>
              <h3 class="timeline-title">${t('Interactive Journey & Context Timeline', 'इंटरैक्टिव यात्रा और संदर्भ समयरेखा')}</h3>
            </div>
            <span class="badge badge-demo">${t('Unverified entries clearly labeled', 'असत्यापित प्रविष्टियाँ स्पष्ट रूप से चिह्नित')}</span>
          </div>
          <div class="timeline-nav" role="tablist" aria-label="${t('Timeline milestones', 'समयरेखा चरण')}">
            ${C.timeline.map((m, i) => `<button type="button" class="timeline-btn" role="tab" data-timeline="${m.id}" aria-selected="${i === 0 ? 'true' : 'false'}">${esc(hi ? m.labelHi : m.labelEn)}</button>`).join('')}
          </div>
          <div class="timeline-panel" id="timeline-panel" role="tabpanel"></div>
        </div>
      </div>
    </section>

    <section class="section" id="team">
      <div class="container">
        <div class="section-center">
          <span class="eyebrow">${t('Founders & Team', 'संस्थापक और टीम')}</span>
          <h2>${t('People Behind the Coordination', 'समन्वय के पीछे समर्पित लोग')}</h2>
          <p>${t(
            'Official founder biographies, verified committee names, and approved portraits have not yet been supplied. Replace these honest placeholders once confirmed by Mukti Sanstha.',
            'आधिकारिक संस्थापक परिचय, सत्यापित समिति के नाम और स्वीकृत चित्र अभी प्राप्त नहीं हुए हैं। मुक्ति संस्था की पुष्टि के बाद इन्हें बदला जा सकता है।'
          )}</p>
        </div>
        <div class="team-grid">
          <div class="team-card">
            <div class="avatar-monogram accent" aria-hidden="true">MS</div>
            <h3>${t('Founder Profile', 'संस्थापक परिचय')}</h3>
            <div class="team-role">${t('Placeholder · Replaceable', 'स्थान धारक · अद्यतन योग्य')}</div>
            <p>${t('Insert verified founder name, photograph, and guiding message upon organisational approval.', 'संस्था की स्वीकृति के बाद संस्थापक का सत्यापित नाम, चित्र और संदेश जोड़ें।')}</p>
            <span class="badge badge-demo">${t('Awaiting Verification', 'सत्यापन प्रतीक्षित')}</span>
          </div>
          <div class="team-card">
            <div class="avatar-monogram" aria-hidden="true">LP</div>
            <h3>${t('Lalitpur Branch', 'ललितपुर शाखा')}</h3>
            <div class="team-role">${t('Branch Coordination Team', 'शाखा समन्वय दल')}</div>
            <p>${t('Oversees demo Mukti Rath, freezer, donor, and volunteer coordination in Lalitpur.', 'ललितपुर में मुक्ति रथ, फ्रीज़र, रक्तदाता और स्वयंसेवक समन्वय।')}</p>
            <span class="badge badge-ocean">${t('Proposed Area', 'प्रस्तावित क्षेत्र')}</span>
          </div>
          <div class="team-card">
            <div class="avatar-monogram alt" aria-hidden="true">MH</div>
            <h3>${t('Mahroni Branch', 'महरौनी शाखा')}</h3>
            <div class="team-role">${t('Branch Coordination Team', 'शाखा समन्वय दल')}</div>
            <p>${t('Scoped branch operations for community requests, inventory, and registrations.', 'महरौनी क्षेत्र के अनुरोध, उपकरण और पंजीकरण संचालन।')}</p>
            <span class="badge badge-ocean">${t('Proposed Area', 'प्रस्तावित क्षेत्र')}</span>
          </div>
          <div class="team-card">
            <div class="avatar-monogram" aria-hidden="true">TB</div>
            <h3>${t('Talbehat Branch', 'तालबेहट शाखा')}</h3>
            <div class="team-role">${t('Branch Coordination Team', 'शाखा समन्वय दल')}</div>
            <p>${t('Supports neighbourhood requests, plantation plots, and volunteer readiness.', 'तालबेहट में स्थानीय अनुरोध, वृक्षारोपण और स्वयंसेवक सहयोग।')}</p>
            <span class="badge badge-ocean">${t('Proposed Area', 'प्रस्तावित क्षेत्र')}</span>
          </div>
        </div>
        <div class="capstone-strip">
          <div>
            <strong>${t('Academic Prototype Attribution', 'शैक्षणिक प्रोटोटाइप श्रेय')}</strong>
            <small>${t('Dev Aryan Jain · VIT Vellore · B.Tech Information Technology (2023–2027) · Software Developer (not an official Mukti officer)', 'देव आर्यन जैन · VIT वेल्लोर · B.Tech IT (2023–2027) · सॉफ्टवेयर डेवलपर (आधिकारिक पदाधिकारी नहीं)')}</small>
          </div>
          <span class="badge badge-lav">${t('VIT Capstone Project', 'VIT कैप्सटोन परियोजना')}</span>
        </div>
      </div>
    </section>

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
            <p>${t('Record your interest in joining Mukti Sanstha community activities. Demo contribution records are tracked offline by administrators.', 'मुक्ति संस्था की गतिविधियों से जुड़ने की रुचि दर्ज करें। ऑनलाइन भुगतान बंद है।')}</p>
            <div class="note">${t('Interest only · No online payments, fees, or bank transfers are collected.', 'केवल रुचि पंजीकरण · कोई ऑनलाइन भुगतान या शुल्क नहीं लिया जाता।')}</div>
            <div class="involve-actions"><a href="#member" class="btn btn-accent">${t('Register interest', 'रुचि दर्ज करें')} →</a></div>
          </article>
        </div>
      </div>
    </section>

    <section class="section" id="activities">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow">${t('Activities & Campaigns', 'गतिविधियाँ और अभियान')}</span>
            <h2>${t('Recent Programmes & Focus Areas', 'प्रमुख कार्यक्रम और पहल क्षेत्र')}</h2>
          </div>
          <p>${t('Representative campaign cards structured around Mukti Sanstha’s reported humanitarian areas, ready for verified field updates.', 'मुक्ति संस्था के बताए गए मानवीय सेवा क्षेत्रों पर आधारित अद्यतन योग्य अभियान कार्ड।')}</p>
        </div>
        <div class="activities-grid">
          ${C.activities.map(a => `<article class="activity-card">
            <img src="${a.image}" alt="${esc(hi ? a.titleHi : a.titleEn)}" loading="lazy">
            <div class="activity-body">
              <span class="badge badge-lav">${esc(hi ? a.statusHi : a.statusEn)}</span>
              <h3>${esc(hi ? a.titleHi : a.titleEn)}</h3>
              <p>${esc(hi ? a.descHi : a.descEn)}</p>
              <a href="${a.href}" class="card-primary">${t('Learn more', 'और जानें')} →</a>
            </div>
          </article>`).join('')}
        </div>
      </div>
    </section>

    <section class="section section-lav" id="gallery">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow">${t('Categorized Gallery', 'वर्गीकृत गैलरी')}</span>
            <h2>${t('Visual Archive (Representative Assets)', 'दृश्य अभिलेखागार (प्रतीकात्मक चित्र)')}</h2>
          </div>
          <p>${t(
            'Filter by programme category and select any frame to inspect it in full view. All stock photos and illustrations are clearly labeled and replaceable with approved Mukti photographs.',
            'श्रेणी के अनुसार फ़िल्टर करें और बड़े दृश्य के लिए चित्र पर क्लिक करें। सभी प्रतीकात्मक चित्र आधिकारिक फ़ोटो से बदलने योग्य हैं।'
          )}</p>
        </div>
        <div class="filter-bar" role="group" aria-label="${t('Filter gallery by category', 'श्रेणी के अनुसार फ़िल्टर करें')}">
          ${C.galleryCategories.map(([id, en, h], idx) => `<button type="button" class="filter-btn" data-filter="${id}" aria-pressed="${idx === 0 ? 'true' : 'false'}">${esc(hi ? h : en)}</button>`).join('')}
        </div>
        <div class="gallery-grid" id="gallery-grid"></div>
      </div>
    </section>

    <section class="section" id="media">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow">${t('Newspaper & Media', 'समाचार पत्र और मीडिया')}</span>
            <h2>${t('Press Coverage & Archive', 'प्रेस कवरेज और अभिलेखागार')}</h2>
          </div>
          <p>${t('No fabricated newspaper headlines or quotes are displayed. Verified scanned clippings can be placed cleanly into these archive slots.', 'कोई काल्पनिक समाचार शीर्षक नहीं दिखाया गया है। सत्यापित अख़बार कतरनें इन अभिलेख स्लॉट में जोड़ी जा सकती हैं।')}</p>
        </div>
        <div class="media-layout">
          <div class="media-feature">
            <img src="/static/images/gallery/newspaper/media-01.jpg" alt="${t('Folded newspapers archive representative photo', 'समाचार पत्र अभिलेखागार प्रतीकात्मक चित्र')}" loading="lazy">
            <div class="media-feature-overlay">
              <span class="badge badge-glass">${t('Press Archive · Ready', 'प्रेस अभिलेखागार · तैयार')}</span>
              <h3>${t('Documenting community trust through verified press records.', 'सत्यापित प्रेस रिकॉर्ड से सामुदायिक विश्वास का दस्तावेज़ीकरण।')}</h3>
              <p>${t('Representative photo (Unsplash) · Upload official Mukti clippings inside static/images/gallery/newspaper/.', 'प्रतीकात्मक चित्र (Unsplash) · आधिकारिक कतरनें static/images/gallery/newspaper/ में जोड़ें।')}</p>
            </div>
          </div>
          <div class="press-list">
            ${C.mediaSlots.map(m => `<article class="press-card">
              <span class="badge badge-demo">${esc(hi ? m.tagHi : m.tagEn)}</span>
              <h4>${esc(hi ? m.titleHi : m.titleEn)}</h4>
              <p>${esc(hi ? m.descHi : m.descEn)}</p>
            </article>`).join('')}
          </div>
        </div>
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
            <small class="fb-privacy">${t('Privacy note: External Facebook embed scripts are intentionally kept off under our strict same-origin local security policy.', 'गोपनीयता सूचना: स्थानीय सुरक्षा नीति के अंतर्गत बाहरी फेसबुक एम्बेड स्क्रिप्ट बंद रखी गई हैं।')}</small>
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
          <p>${t('Official branch addresses and phone numbers await verification with Mukti Sanstha. Use the demo request form or multilingual AI assistant to explore the workflow.', 'आधिकारिक शाखा पते और फ़ोन नंबर सत्यापन के अधीन हैं। कार्यप्रणाली देखने के लिए डेमो फ़ॉर्म या AI सहायक उपयोग करें।')}</p>
        </div>
        <div class="contact-grid">
          <div class="branch-list" id="branch-list">
            ${['Lalitpur', 'Mahroni', 'Talbehat'].map(b => `<div class="branch-card">
              <div>
                <h3>${esc(translate(b))}</h3>
                <p>${t('Official street address & helpline awaiting verification', 'आधिकारिक पता और हेल्पलाइन सत्यापन के अधीन')}</p>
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
          <li><a href="#member">${t('Membership Interest', 'सदस्यता रुचि')}</a></li>
          <li><a href="${C.publicApps.rath}" ${extAttrs}>${t('Mukti Rath Form ↗', 'मुक्ति रथ फ़ॉर्म ↗')}</a></li>
          <li><a href="${C.publicApps.freezer}" ${extAttrs}>${t('Mukti Freezer Form ↗', 'फ्रीज़र फ़ॉर्म ↗')}</a></li>
        </ul>
      </div>
      <div>
        <h4>${t('Organisation', 'संगठन')}</h4>
        <ul class="footer-links">
          <li><a href="#about">${t('About & Mission', 'परिचय और उद्देश्य')}</a></li>
          <li><a href="#timeline">${t('History & Timeline', 'इतिहास और समयरेखा')}</a></li>
          <li><a href="#team">${t('Founders & Team', 'संस्थापक और टीम')}</a></li>
          <li><a href="#activities">${t('Activities', 'गतिविधियाँ')}</a></li>
          <li><a href="#gallery">${t('Categorized Gallery', 'वर्गीकृत गैलरी')}</a></li>
          <li><a href="#media">${t('Press & Media', 'प्रेस व मीडिया')}</a></li>
          <li><a href="#contact">${t('Contact', 'संपर्क')}</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <div class="footer-bottom-inner">
        <span>Mukti · Dev Aryan Jain · VIT Vellore (B.Tech IT 2023–2027)</span>
        <span>${t('Local synthetic demo · Same-origin architecture', 'स्थानीय काल्पनिक डेमो · सुरक्षित संरचना')}</span>
      </div>
    </div>`;

  // Interactive Timeline rendering
  function renderTimeline(id) {
    const item = C.timeline.find(m => m.id === id) || C.timeline[0];
    document.querySelectorAll('[data-timeline]').forEach(btn => {
      btn.setAttribute('aria-selected', String(btn.dataset.timeline === item.id));
    });
    $('#timeline-panel').innerHTML = `
      <div>
        <div class="timeline-year">${esc(hi ? item.yearHi : item.yearEn)}</div>
        <span class="badge ${item.badgeClass}">${esc(hi ? item.badgeHi : item.badgeEn)}</span>
      </div>
      <div>
        <h4 class="timeline-heading">${esc(hi ? item.titleHi : item.titleEn)}</h4>
        <p>${esc(hi ? item.bodyHi : item.bodyEn)}</p>
      </div>`;
  }
  document.addEventListener('click', e => {
    const tb = e.target.closest('[data-timeline]');
    if (tb) renderTimeline(tb.dataset.timeline);
  });
  renderTimeline(C.timeline[0].id);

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
    $('#stat-completed').textContent = String(d.completed ?? 0);
    $('#stat-branches').textContent = String(locations.length);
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
      d.mode,
      d.summary,
      t('Suggested priority: ', 'सुझाई गई प्राथमिकता: ') + translate(d.urgency),
      checks.length ? t('Check: ', 'जाँचें: ') + checks.map(translate).join(', ') : '',
    ].filter(Boolean).join('\n');
    for (const key of ['phone', 'location', 'service']) f.elements[key].value = d[key] || '';
    if (k) f.elements.service.value = k;
    function toggleBlood() {
      const bf = f.elements.blood_group;
      bf.disabled = bf.parentElement.hidden = f.elements.service.value !== 'blood';
    }
    f.elements.service.onchange = toggleBlood;
    toggleBlood();
  }

  const kinds = {
    volunteer: t('Volunteer Registration', 'स्वयंसेवक पंजीकरण'),
    member: t('Membership interest · No payments', 'सदस्यता रुचि · कोई भुगतान नहीं'),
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
      const chips = bot
        ? `<div class="chip-row">${(hi ? ['मुक्ति रथ', 'फ्रीज़र सेवा', 'रक्त सहायता', 'वृक्षारोपण'] : ['Mukti Rath', 'Freezer support', 'Blood assistance', 'Tree planting']).map(q => `<button type="button" class="chip" data-prompt="${esc(q)}">${esc(q)}</button>`).join('')}</div>`
        : '';
      const form = show(
        bot ? t('Ask Mukti AI Assistant', 'मुक्ति AI सहायक') : askLabel,
        `<label>${bot ? t('Ask about services without personal details', 'निजी जानकारी के बिना सेवाओं के बारे में पूछें') : t('Describe the need and location', 'ज़रूरत और स्थान बताएँ')}<textarea name="text" rows="4" required minlength="3" maxlength="500" placeholder="Lalitpur mein Mukti Rath chahiye"></textarea></label>`,
        bot ? send : t('Review details', 'विवरण जाँचें'),
        async (data, out, f) => {
          const d = await api(bot ? 'chat' : 'intake', data);
          if (bot) out.textContent = [d.mode, d.answer, ...(d.sources || [])].join('\n');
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
    } else if (Object.hasOwn(kinds, k)) {
      show(
        kinds[k],
        field(t('Name', 'नाम'), 'name') + details + (k === 'donor' ? blood(false) : '') + consent('consent'),
        send,
        async (data, out, form) => {
          await api('register', { ...data, kind: k, consent: true });
          form.reset();
          out.textContent = t('Registration received for review.', 'पंजीकरण समीक्षा के लिए प्राप्त हुआ।');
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
