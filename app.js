/**
 * PRC Nurse Review — Standalone Web App
 * All data persisted in localStorage (no server required).
 */

(function () {
  'use strict';

  const STORAGE_KEYS = {
    users: 'prc_users',
    subscriptions: 'prc_subscriptions',
    session: 'prc_session',
    serverSubscription: 'prc_server_subscription',
  };

  // When app is served from Node server (e.g. http://localhost:3000), use same-origin API
  function getApiBase() {
    return '';
  }

  const PLANS = [
    { id: 'monthly', name: 'Monthly', price: '₱299', period: 'per month', durationDays: 30 },
    { id: 'quarterly', name: 'Quarterly', price: '₱799', period: '3 months', durationDays: 90 },
    { id: 'annual', name: 'Annual', price: '₱2,499', period: 'per year', durationDays: 365 },
  ];

  var REVIEW_CONTENT = [
    { id: 'fundamentals', title: 'Fundamentals of Nursing', description: 'Core concepts and skills', locked: false },
    { id: 'maternal', title: 'Maternal and Child Health', description: 'Obstetrics and pediatric nursing', locked: false },
    { id: 'community', title: 'Community Health Nursing', description: 'Public health and community care', locked: false },
    { id: 'medical', title: 'Medical-Surgical Nursing', description: 'Adult health and surgical care', locked: false },
    { id: 'psychiatric', title: 'Psychiatric Nursing', description: 'Mental health and psychiatric care', locked: false },
    { id: 'quizzes', title: 'Practice Quizzes', description: 'Sample PRC-style questions', locked: true },
    { id: 'mock', title: 'Mock Examinations', description: 'Full-length practice exams', locked: true },
  ];

  // Reviewer text and sample exam questions (admin can override via dashboard; sources: PRC NLE, RNpedia, 1nurse.com)
  var CONTENT_MODULES = {
    fundamentals: {
      overview: 'Fundamentals of Nursing covers the basic concepts and skills essential for nursing practice. Key areas include: patient assessment (subjective vs. objective data, vital signs, body planes); safe medication administration (syringe parts, needle gauge, eye drops, geriatric considerations); patient safety (wrist restraints, circulation assessment); professional roles (educator, caregiver, advocate); and surgical asepsis (scrub nurse responsibilities). The nursing process is the framework for care delivery. Always document subjective data as the patient’s own words; assess symptomatic areas last during abdominal exam to avoid guarding; discard unlabeled syringes to prevent medication errors.',
      questions: [
        { q: 'When examining a patient with abdominal pain the nurse should assess:', options: ['The symptomatic quadrant first', 'The symptomatic quadrant last', 'The symptomatic quadrant second', 'Any quadrant first'], correct: 1, rationale: 'The nurse should systematically assess all areas, concluding with the symptomatic area. Otherwise, pain in the symptomatic area may cause muscles to tighten and interfere with further assessment.' },
        { q: 'Which should the nurse document as subjective data?', options: ['ECG waveforms', "Patient's description of pain", 'Laboratory test result', 'Vital signs'], correct: 1, rationale: 'Subjective data come directly from the patient, often as direct quotations. Vital signs, lab results, and ECG are objective data.' },
        { q: 'A patient has a soft wrist-safety device. Which finding should the nurse consider abnormal?', options: ['Pink nail beds', 'Cool, pale fingers', 'A palpable ulnar pulse', 'A palpable radial pulse'], correct: 1, rationale: 'A safety device on the wrist may impair circulation. Cool, pale fingers suggest restricted blood supply. Palpable pulses and pink nail beds are normal.' },
        { q: 'Which plane divides the body longitudinally into anterior and posterior regions?', options: ['Transverse plane', 'Midsagittal plane', 'Sagittal plane', 'Frontal plane'], correct: 3, rationale: 'The frontal (coronal) plane runs longitudinally at a right angle to the sagittal plane, dividing the body into anterior and posterior regions.' },
        { q: 'Before administering a prescribed medication, the nurse finds an unlabeled filled syringe. What should the nurse do?', options: ['Call the day nurse to verify contents', 'Use the syringe if it looks like the same medication', 'Obtain a label from the pharmacy', 'Discard the syringe to avoid a medication error'], correct: 3, rationale: 'As a safety precaution, discard an unlabeled syringe that contains medication. The other options promote error.' },
      ],
    },
    maternal: {
      overview: 'Maternal and Child Health Nursing covers preconception through postpartum and child development. Maternal: Preconception care (nutrition, folic acid, managing chronic conditions). Prenatal care (blood pressure, weight, fetal growth; screenings for gestational diabetes and preeclampsia). Intrapartum care (labor progress, fetal heart rate, pain management). Postpartum care (hemorrhage/infection monitoring, breastfeeding support, family planning). Child: Neonatal care (APGAR, thermoregulation, feeding). Infant/toddler (growth, immunizations, developmental screening). School-age and adolescents (health promotion, chronic conditions, psychosocial support).',
      questions: [
        { q: 'At nine months old, which behavior suggests delayed development? The child can only:', options: ['Sit with support', 'Pull himself up to his feet with assistance', 'Swallow liquid from a cup', 'Handle semi-solid food'], correct: 0, rationale: 'At 4–6 months an infant sits with support; at 9 months the child typically pulls to stand. Sitting only with support at 9 months suggests delay.' },
        { q: 'After ventriculo-peritoneal shunting, what is the best position for the child post-operatively?', options: ['Flat on bed', 'Trendelenburg', "High-Fowler's", 'Side-lying'], correct: 0, rationale: 'The patient should be supine with the head oriented so the VP shunt reservoir lies uppermost to avoid over-drainage.' },
        { q: 'The nurse expects a child with epiglottitis to undergo which radiologic test?', options: ['Antero-posterior chest x-ray', 'Postero-anterior chest x-ray', 'Lateral neck x-ray', 'Lateral chest x-ray'], correct: 2, rationale: 'With epiglottitis, a lateral neck x-ray may show a thumbprint sign (enlarged epiglottis).' },
        { q: 'Which intervention should NOT be included in caring for a patient with epiglottitis?', options: ['Maintain the patient NPO', 'Regularly monitor oral temperature', 'Administer acetaminophen for fever as prescribed', 'Provide prescribed cool mist oxygen therapy'], correct: 1, rationale: 'Regular manipulation of the oral cavity can increase the risk of airway obstruction in epiglottitis.' },
        { q: 'Which imaging result does NOT confirm the diagnosis of hydrocephalus?', options: ['Site of CSF blockage', 'Enlarged cranium', 'Atrophied brain', 'Enlarged ventricles'], correct: 2, rationale: 'Hydrocephalus is characterized by enlarged ventricles and cranium; atrophied brain is not a confirming finding.' },
      ],
    },
    community: {
      overview: 'Community Health Nursing (Nursing Practice I) covers care of individuals, families, and population groups in the community. Topics include: communicable disease control (TB, dengue, hepatitis, measles, pertussis, leptospirosis, rabies, malaria, typhoid, etc.); chain of infection and standard precautions; immunization and types of immunity; environmental sanitation; and health education. Ethical practice: respect client confidentiality (e.g., HIV status); disclose only within limits allowed by law. RA 9173 governs professional nursing in the Philippines. The Code of Ethics guides ethical and legal nursing behavior.',
      questions: [
        { q: 'A barangay captain asks the nurse to reveal a resident\'s HIV status for contact tracing. What should the nurse do?', options: ['Provide the information since the request is from a local authority', "Respect the client's right to confidentiality and explain the limits of disclosure", 'Disclose verbally but avoid documenting', 'Refer the captain to the client\'s family for consent'], correct: 1, rationale: 'The nurse must respect the client\'s right to confidentiality and explain the legal limits of disclosure.' },
        { q: 'Which law governs the practice of professional nursing in the Philippines?', options: ['RA 1080', 'RA 9173', 'RA 7610', 'RA 6725'], correct: 1, rationale: 'RA 9173 is the Philippine Nursing Act of 2002 governing the practice of professional nursing.' },
        { q: 'What is the main purpose of the Code of Ethics for Nurses in the Philippines?', options: ['To regulate nursing education standards', 'To standardize clinical protocols', 'To determine nurse salary grades', 'To promote ethical and legal nursing behavior'], correct: 3, rationale: 'The Code of Ethics guides nurses in ethical and legal conduct in practice.' },
        { q: 'Dengue hemorrhagic fever prevention at the community level emphasizes:', options: ['Isolation of cases only', 'Environmental sanitation and vector control', 'Antibiotic prophylaxis', 'Blood transfusion readiness'], correct: 1, rationale: 'Prevention focuses on eliminating mosquito breeding sites and vector control, plus case reporting.' },
      ],
    },
    medical: {
      overview: 'Medical-Surgical Nursing (Nursing Practice III & IV) covers care of clients with problems in: surgery and oxygenation; fluid and electrolytes; infectious, inflammatory, and immunologic response; cellular aberrations; nutrition and GI; metabolism and endocrine; and perception and coordination. Key skills: pre/postoperative care, wound care, medication administration (e.g., heparin dosing), I.V. therapy, and assessment of complications (bleeding, infection, hypoxia). Use ABG analysis to evaluate oxygenation. Geriatric patients need special alertness to adverse drug effects due to aging-related physiological changes.',
      questions: [
        { q: 'To evaluate a patient for hypoxia, the physician is most likely to order which test?', options: ['Arterial blood gas (ABG) analysis', 'Total hemoglobin', 'Sputum culture', 'Red blood cell count'], correct: 0, rationale: 'ABG analysis evaluates gas exchange in the lungs and oxygenation status.' },
        { q: 'A patient receiving an anticoagulant should be assessed for signs of:', options: ['An increased number of erythrocytes', 'An elevated hemoglobin count', 'Hypertension', 'Hypotension'], correct: 3, rationale: 'A major side effect of anticoagulant therapy is bleeding, which can present as hypotension.' },
        { q: 'The physician orders heparin 7,500 units subcutaneously every 6 hours. The vial reads 10,000 units per ml. How much should the nurse give per dose?', options: ['1¼ ml', '¾ ml', '½ ml', '¼ ml'], correct: 1, rationale: '7,500 ÷ 10,000 = 0.75 ml (¾ ml).' },
        { q: 'Which factor makes geriatric patients more susceptible to adverse drug effects?', options: ['Enhanced blood flow to the GI tract', 'Increased number of neurons', 'Aging-related physiological changes', 'Faster drug clearance'], correct: 2, rationale: 'Aging-related changes in renal and hepatic function cause slower drug clearance and increase adverse effects.' },
      ],
    },
    psychiatric: {
      overview: 'Psychiatric Nursing (Nursing Practice V) covers care of clients with maladaptive patterns of behavior; life-threatening conditions; and high-acuity and emergency situations. Topics include: therapeutic communication (e.g., reducing anxiety by encouraging expression of feelings); stages of grief (denial—shock, dismay; depression—preparatory grief, stoicism); mental status assessment; and crisis intervention. The nurse acts as educator when teaching medications and as advocate when supporting the patient’s wishes. Avoid blocking communication; support the patient to express what is bothering them.',
      questions: [
        { q: 'A patient with a terminal illness is in denial. Indicators of denial include:', options: ['Preparatory grief', 'Stoicism', 'Numbness', 'Shock and dismay'], correct: 3, rationale: 'Shock and dismay are early signs of denial (first stage of grief). Other options are more associated with depression.' },
        { q: 'A patient exhibits heightened anxiety. Which response is most likely to reduce anxiety?', options: ['"Let\'s talk about what\'s bothering you."', '"Why don\'t you listen to the radio?"', '"Read this manual and then ask me questions."', '"Everything will be fine. Don\'t worry."'], correct: 0, rationale: 'Encouraging the patient to express feelings helps reduce anxiety; the other options block communication.' },
        { q: 'After teaching a patient about a newly prescribed drug, the nurse asks the patient to repeat the instructions. The nurse is performing which role?', options: ['Patient advocate', 'Caregiver', 'Educator', 'Manager'], correct: 2, rationale: 'Teaching and verifying understanding are part of the educator role.' },
      ],
    },
    quizzes: {
      overview: 'Practice Quizzes combine sample questions from Fundamentals, Maternal and Child, Community Health, Medical-Surgical, and Psychiatric Nursing in the style of the PRC NLE. Answer each question, then check the rationale to reinforce learning.',
      questions: [
        { q: 'When examining a patient with abdominal pain the nurse should assess the symptomatic quadrant:', options: ['First', 'Last', 'Second', 'Any order'], correct: 1, rationale: 'Conclude with the symptomatic area to avoid guarding that would interfere with the rest of the exam.' },
        { q: 'Which law governs professional nursing in the Philippines?', options: ['RA 1080', 'RA 9173', 'RA 7610', 'RA 6725'], correct: 1, rationale: 'RA 9173 is the Philippine Nursing Act of 2002.' },
        { q: 'To evaluate for hypoxia the physician is most likely to order:', options: ['ABG analysis', 'Total hemoglobin', 'Sputum culture', 'RBC count'], correct: 0, rationale: 'ABG analysis evaluates gas exchange and oxygenation.' },
      ],
    },
    mock: {
      overview: 'Mock Examinations simulate the full PRC NLE experience with multiple-choice questions across Nursing Practice I–V. Time yourself and review rationales after each set.',
      questions: [
        { q: 'The nurse documents as subjective data:', options: ['ECG waveforms', "Patient's description of pain", 'Laboratory result', 'Vital signs'], correct: 1, rationale: 'Subjective data come from the patient in their own words.' },
        { q: 'A community health nurse should respect client confidentiality when asked to reveal HIV status by:', options: ['Providing the information to authorities', 'Explaining limits of disclosure and respecting confidentiality', 'Disclosing verbally only', 'Referring to family for consent'], correct: 1, rationale: 'Respect the client\'s right to confidentiality and explain legal limits.' },
        { q: 'At 9 months, delayed development is suggested if the child can only:', options: ['Sit with support', 'Pull to stand with assistance', 'Drink from a cup', 'Handle semi-solid food'], correct: 0, rationale: 'By 9 months, pulling to stand is expected; sitting only with support suggests delay.' },
        { q: 'An unlabeled filled syringe in the medication drawer should be:', options: ['Verified with the day nurse', 'Used if it looks correct', 'Discarded to avoid medication error', 'Sent to pharmacy for labeling'], correct: 2, rationale: 'Discard unlabeled medication to prevent errors.' },
      ],
    },
  };

  // —— Helpers ——
  function storageGet(key, defaultValue) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : (defaultValue !== undefined ? defaultValue : null);
    } catch {
      return defaultValue !== undefined ? defaultValue : null;
    }
  }

  function storageSet(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2);
  }

  function generateReferralCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 8; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return code;
  }

  function simpleHash(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) h = ((h << 5) - h) + str.charCodeAt(i) | 0;
    return Math.abs(h).toString(36);
  }

  function getUsers() {
    return storageGet(STORAGE_KEYS.users, []);
  }

  function setUsers(users) {
    return storageSet(STORAGE_KEYS.users, users);
  }

  function getSubscriptions() {
    return storageGet(STORAGE_KEYS.subscriptions, []);
  }

  function setSubscriptions(subs) {
    return storageSet(STORAGE_KEYS.subscriptions, subs);
  }

  function getSession() {
    return storageGet(STORAGE_KEYS.session);
  }

  function setSession(session) {
    return storageSet(STORAGE_KEYS.session, session);
  }

  function clearSession() {
    localStorage.removeItem(STORAGE_KEYS.session);
  }

  function findUserByEmail(email) {
    return getUsers().find(function (u) { return u.email.toLowerCase() === email.toLowerCase(); });
  }

  function findUserById(id) {
    return getUsers().find(function (u) { return u.id === id; });
  }

  function ensureUniqueReferralCode(excludeUserId) {
    const users = getUsers();
    let code;
    do {
      code = generateReferralCode();
    } while (users.some(function (u) { return u.id !== excludeUserId && u.referralCode === code; }));
    return code;
  }

  function getServerSubscription() {
    return storageGet(STORAGE_KEYS.serverSubscription);
  }

  function setServerSubscription(data) {
    storageSet(STORAGE_KEYS.serverSubscription, data);
  }

  function getActiveSubscription(userOrUserId) {
    var user = typeof userOrUserId === 'string' ? findUserById(userOrUserId) : userOrUserId;
    var now = new Date().toISOString().slice(0, 10);
    var serverSub = getServerSubscription();
    if (user && user.email && serverSub && serverSub.email && user.email.toLowerCase() === serverSub.email.toLowerCase() && serverSub.endDate >= now) {
      return { planName: serverSub.planName, endDate: serverSub.endDate, status: 'active' };
    }
    var subs = getSubscriptions();
    var userId = user ? user.id : userOrUserId;
    return subs.find(function (s) {
      return s.userId === userId && s.status === 'active' && s.endDate >= now;
    });
  }

  function getReferredUsers(referrerUserId) {
    return getUsers().filter(function (u) { return u.referredBy === referrerUserId; });
  }

  // —— Auth ——
  function register(name, email, password, referralCodeInput) {
    if (findUserByEmail(email)) return { ok: false, message: 'An account with this email already exists.' };
    const users = getUsers();
    const referralCode = ensureUniqueReferralCode(null);
    let referredBy = null;
    if (referralCodeInput && referralCodeInput.trim()) {
      const referrer = users.find(function (u) {
        return u.referralCode && u.referralCode.toUpperCase() === referralCodeInput.trim().toUpperCase();
      });
      if (referrer) referredBy = referrer.id;
    }
    const user = {
      id: generateId(),
      email: email.trim(),
      passwordHash: simpleHash(password),
      name: (name || '').trim(),
      referralCode: referralCode,
      referredBy: referredBy,
      createdAt: new Date().toISOString(),
    };
    users.push(user);
    setUsers(users);
    setSession({ userId: user.id });
    return { ok: true, user: user };
  }

  function login(email, password) {
    const user = findUserByEmail(email);
    if (!user) return { ok: false, message: 'Invalid email or password.' };
    if (user.passwordHash !== simpleHash(password)) return { ok: false, message: 'Invalid email or password.' };
    setSession({ userId: user.id });
    return { ok: true, user: user };
  }

  function logout() {
    clearSession();
    render();
  }

  // —— Subscription (simulated) ——
  function subscribeUser(userId, planId) {
    const plan = PLANS.find(function (p) { return p.id === planId; });
    if (!plan) return false;
    const user = findUserById(userId);
    const subs = getSubscriptions();
    const start = new Date();
    const end = new Date(start);
    end.setDate(end.getDate() + plan.durationDays);
    subs.push({
      userId: userId,
      planId: plan.id,
      planName: plan.name,
      status: 'active',
      startDate: start.toISOString().slice(0, 10),
      endDate: end.toISOString().slice(0, 10),
    });
    setSubscriptions(subs);
    // Referrer benefit: if this user was referred, give referrer extended access
    if (user && user.referredBy) {
      applyReferrerBenefit(user.referredBy, 7);
    }
    return true;
  }

  // —— Referrer benefit: extend subscription by 7 days when someone you referred subscribes (demo) ——
  function applyReferrerBenefit(referrerUserId, extraDays) {
    extraDays = extraDays || 7;
    const subs = getSubscriptions();
    const active = subs.filter(function (s) { return s.userId === referrerUserId && s.status === 'active'; });
    if (active.length === 0) return;
    const last = active[active.length - 1];
    const end = new Date(last.endDate);
    end.setDate(end.getDate() + extraDays);
    last.endDate = end.toISOString().slice(0, 10);
    setSubscriptions(subs);
  }

  // —— UI: Show message ——
  function showAuthMessage(text, isError) {
    const el = document.getElementById('auth-message');
    if (!el) return;
    el.textContent = text || '';
    el.className = 'auth-message' + (text ? (isError ? ' error' : ' success') : '');
  }

  // —— UI: Auth tabs ——
  function bindAuthTabs() {
    document.querySelectorAll('.auth-tabs .tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        const t = tab.getAttribute('data-tab');
        document.querySelectorAll('.auth-tabs .tab').forEach(function (x) { x.classList.remove('active'); });
        tab.classList.add('active');
        document.getElementById('login-form').classList.toggle('hidden', t !== 'login');
        document.getElementById('register-form').classList.toggle('hidden', t !== 'register');
        showAuthMessage('');
      });
    });
  }

  document.getElementById('login-form').addEventListener('submit', function (e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    const result = login(email, password);
    if (result.ok) {
      showAuthMessage('Welcome back! Redirecting…', false);
      setTimeout(render, 400);
    } else {
      showAuthMessage(result.message, true);
    }
  });

  document.getElementById('register-form').addEventListener('submit', function (e) {
    e.preventDefault();
    const name = document.getElementById('register-name').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;
    const referral = document.getElementById('register-referral').value;
    const result = register(name, email, password, referral);
    if (result.ok) {
      showAuthMessage('Account created! Redirecting…', false);
      setTimeout(render, 400);
    } else {
      showAuthMessage(result.message, true);
    }
  });

  // —— UI: Main nav & routing ——
  function showPage(pageId) {
    document.querySelectorAll('.main-content .page').forEach(function (p) {
      p.classList.toggle('hidden', p.id !== 'page-' + pageId);
    });
    document.querySelectorAll('.nav-link').forEach(function (a) {
      const href = a.getAttribute('href');
      a.classList.toggle('active', href === '#' + pageId);
    });
  }

  function bindNavigation() {
    document.querySelectorAll('.nav-link').forEach(function (a) {
      a.addEventListener('click', function (e) {
        const href = a.getAttribute('href');
        if (href && href.startsWith('#')) {
          e.preventDefault();
          window.location.hash = href.slice(1);
          showPage(href.slice(1));
        }
      });
    });
    window.addEventListener('hashchange', function () {
          const hash = (window.location.hash || '#dashboard').slice(1);
          showPage(hash || 'dashboard');
        });
    document.getElementById('logout-btn').addEventListener('click', logout);
  }

  // —— UI: Dashboard ——
  function renderDashboard(user) {
    const sub = getActiveSubscription(user.id);
    document.getElementById('dashboard-sub-status').textContent = sub
      ? 'Active — ' + sub.planName + ' until ' + sub.endDate
      : 'No active subscription';
    document.getElementById('dashboard-sub-status').className = 'status-text ' + (sub ? 'active' : 'inactive');
    document.getElementById('dashboard-referral-code').textContent = user.referralCode || '—';
    document.getElementById('copy-referral-btn').onclick = function () {
      copyToClipboard(user.referralCode);
    };
  }

  // —— UI: Content (paywall + list + detail) ——
  function openContentModule(moduleId) {
    const mod = CONTENT_MODULES[moduleId];
    if (!mod) return;
    const listView = document.getElementById('content-list-view');
    const detailView = document.getElementById('content-detail-view');
    const item = REVIEW_CONTENT.find(function (c) { return c.id === moduleId; });
    if (!listView || !detailView) return;
    listView.classList.add('hidden');
    detailView.classList.remove('hidden');
    document.getElementById('content-detail-title').textContent = item ? item.title : moduleId;
    document.getElementById('content-detail-overview').innerHTML = '<h3>Reviewer overview</h3><p class="reviewer-text">' + escapeHtml(mod.overview) + '</p>';
    const qList = document.getElementById('content-detail-questions-list');
    qList.innerHTML = '';
    (mod.questions || []).forEach(function (qq, idx) {
      const qDiv = document.createElement('div');
      qDiv.className = 'sample-question';
      let optsHtml = '';
      (qq.options || []).forEach(function (opt, oi) {
        const isCorrect = oi === qq.correct;
        optsHtml += '<div class="q-option' + (isCorrect ? ' correct' : '') + '">' + (oi + 1) + '. ' + escapeHtml(opt) + (isCorrect ? ' ✓' : '') + '</div>';
      });
      qDiv.innerHTML =
        '<p class="q-stem"><strong>' + (idx + 1) + '.</strong> ' + escapeHtml(qq.q) + '</p>' +
        '<div class="q-options">' + optsHtml + '</div>' +
        '<p class="q-rationale"><strong>Rationale:</strong> ' + escapeHtml(qq.rationale || '') + '</p>';
      qList.appendChild(qDiv);
    });
  }

  function backToContentList() {
    document.getElementById('content-list-view').classList.remove('hidden');
    document.getElementById('content-detail-view').classList.add('hidden');
  }

  function renderContent(user) {
    const sub = getActiveSubscription(user.id);
    const paywall = document.getElementById('content-paywall');
    const list = document.getElementById('content-list');
    paywall.classList.toggle('hidden', !!sub);
    list.innerHTML = '';
    REVIEW_CONTENT.forEach(function (item) {
      const locked = item.locked && !sub;
      const div = document.createElement('div');
      div.className = 'content-item' + (locked ? ' locked' : '');
      var openLink = locked
        ? '<a href="#subscription">Subscribe to unlock</a>'
        : '<a href="#" class="open-module-link" data-module="' + escapeHtml(item.id) + '">Open module</a>';
      div.innerHTML =
        '<div><strong>' + escapeHtml(item.title) + '</strong><br><span class="muted">' + escapeHtml(item.description) + '</span>' +
        (locked ? ' <span class="lock-icon" title="Subscribe to unlock">🔒</span>' : '') +
        '</div>' + openLink;
      list.appendChild(div);
      if (!locked) {
        div.querySelector('.open-module-link').addEventListener('click', function (e) {
          e.preventDefault();
          openContentModule(item.id);
        });
      }
    });
    document.getElementById('content-detail-back').onclick = function (e) {
      e.preventDefault();
      backToContentList();
    };
  }

  // —— UI: Subscription & payment modal ——
  var pendingPaymentPlanId = null;

  function openPaymentModal(plan) {
    if (!plan) return;
    pendingPaymentPlanId = plan.id;
    document.getElementById('payment-plan-name').textContent = plan.name;
    document.getElementById('payment-plan-price').textContent = plan.price;
    var radios = document.querySelectorAll('input[name="payment-method"]');
    if (radios.length) radios[0].checked = true;
    updatePaymentDetailsPanel('gcash');
    document.getElementById('payment-modal-overlay').classList.remove('hidden');
  }

  function closePaymentModal() {
    pendingPaymentPlanId = null;
    document.getElementById('payment-modal-overlay').classList.add('hidden');
  }

  function updatePaymentDetailsPanel(method) {
    var el = document.getElementById('payment-details');
    if (!el) return;
    if (method === 'gcash' || method === 'gotyme' || method === 'paypal') {
      el.innerHTML = '<p class="payment-detail-text">Click <strong>Pay now</strong> to go to secure checkout (Stripe). Card and other payment methods are accepted. Your subscription activates after successful payment.</p>';
    } else if (method === 'card') {
      el.innerHTML =
        '<p class="payment-detail-text">Click <strong>Pay now</strong> to go to secure checkout. You will enter your card details on the next page (Stripe). Your subscription activates after successful payment.</p>';
    } else {
      el.innerHTML = '<p class="payment-detail-text">Click <strong>Pay now</strong> below to continue to secure payment.</p>';
    }
  }

  function handleSubscribeClick(planId) {
    var session = getSession();
    if (!session || !session.userId) return;
    var user = findUserById(session.userId);
    if (!user) return;
    var plan = PLANS.find(function (p) { return p.id === planId; });
    if (!plan) return;
    openPaymentModal(plan);
  }

  function confirmPayment() {
    if (!pendingPaymentPlanId) return;
    var session = getSession();
    if (!session || !session.userId) return;
    var user = findUserById(session.userId);
    if (!user) return;
    var plan = PLANS.find(function (p) { return p.id === pendingPaymentPlanId; });
    if (!plan) return;
    closePaymentModal();
    var base = getApiBase();
    var successUrl = window.location.origin + window.location.pathname + '?payment=success&session_id={CHECKOUT_SESSION_ID}';
    var cancelUrl = window.location.origin + window.location.pathname + '#subscription';
    fetch(base + '/api/create-checkout-session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        planId: pendingPaymentPlanId,
        customerEmail: user.email,
        successUrl: successUrl,
        cancelUrl: cancelUrl,
      }),
    })
      .then(function (r) {
        if (r.status === 503) {
          alert('Payments are not configured on the server. Set STRIPE_SECRET_KEY to enable real payments.\n\nUsing demo mode: subscription activated locally.');
          subscribeUser(user.id, pendingPaymentPlanId);
          renderSubscription(user);
          renderDashboard(user);
          renderContent(user);
          showPage('subscription');
          return;
        }
        if (!r.ok) return r.json().then(function (d) { throw new Error(d.error || 'Request failed'); });
        return r.json();
      })
      .then(function (data) {
        if (data && data.url) {
          window.location.href = data.url;
          return;
        }
        if (data && data.error) throw new Error(data.error);
      })
      .catch(function (err) {
        alert('Could not start payment: ' + (err.message || 'Network error') + '.\n\nUsing demo mode: subscription activated locally.');
        subscribeUser(user.id, pendingPaymentPlanId);
        renderSubscription(user);
        renderDashboard(user);
        renderContent(user);
        showPage('subscription');
      });
  }

  function bindPaymentModal() {
    var overlay = document.getElementById('payment-modal-overlay');
    var cancelBtn = document.getElementById('payment-cancel-btn');
    var confirmBtn = document.getElementById('payment-confirm-btn');
    if (overlay) {
      overlay.addEventListener('click', function (e) {
        if (e.target === overlay) closePaymentModal();
      });
    }
    if (cancelBtn) cancelBtn.addEventListener('click', closePaymentModal);
    if (confirmBtn) confirmBtn.addEventListener('click', confirmPayment);
    document.querySelectorAll('input[name="payment-method"]').forEach(function (radio) {
      radio.addEventListener('change', function () {
        updatePaymentDetailsPanel(radio.value);
      });
    });
  }

  function renderSubscription(user) {
    const sub = getActiveSubscription(user.id);
    const container = document.getElementById('subscription-plans');
    const currentEl = document.getElementById('current-subscription');
    const detailsEl = document.getElementById('current-plan-details');
    if (!container || !currentEl || !detailsEl) return;
    currentEl.classList.toggle('hidden', !sub);
    if (sub) {
      detailsEl.textContent = sub.planName + ' — Active until ' + sub.endDate;
    }
    container.innerHTML = '';
    PLANS.forEach(function (plan) {
      const card = document.createElement('div');
      card.className = 'plan-card';
      card.innerHTML =
        '<h4>' + escapeHtml(plan.name) + '</h4>' +
        '<p class="price">' + escapeHtml(plan.price) + '</p>' +
        '<p class="period">' + escapeHtml(plan.period) + '</p>' +
        '<ul><li>Full access to review content</li><li>Quizzes & mock exams</li><li>All platforms</li></ul>' +
        '<button type="button" class="btn btn-primary" data-plan="' + plan.id + '">Subscribe</button>';
      const btn = card.querySelector('button');
      if (btn) {
        btn.onclick = function () {
          handleSubscribeClick(plan.id);
        };
      }
      container.appendChild(card);
    });
  }

  // —— UI: Referral ——
  function renderReferral(user) {
    document.getElementById('referral-page-code').textContent = user.referralCode || '—';
    document.getElementById('copy-referral-page-btn').onclick = function () {
      copyToClipboard(user.referralCode);
    };
    const referred = getReferredUsers(user.id);
    const list = document.getElementById('referred-list');
    list.innerHTML = '';
    if (referred.length === 0) {
      list.innerHTML = '<li class="empty">No one has used your referral code yet.</li>';
    } else {
      referred.forEach(function (u) {
        const li = document.createElement('li');
        li.textContent = u.name || u.email + ' (joined ' + (u.createdAt ? u.createdAt.slice(0, 10) : '') + ')';
        list.appendChild(li);
      });
    }
  }

  // —— UI: Profile ——
  function renderProfile(user) {
    document.getElementById('profile-name').value = user.name || '';
    document.getElementById('profile-email').value = user.email || '';
    document.getElementById('profile-password').value = '';
  }

  document.getElementById('profile-form').addEventListener('submit', function (e) {
    e.preventDefault();
    const session = getSession();
    if (!session || !session.userId) return;
    const users = getUsers();
    const user = users.find(function (u) { return u.id === session.userId; });
    if (!user) return;
    user.name = document.getElementById('profile-name').value.trim();
    const newPassword = document.getElementById('profile-password').value;
    if (newPassword && newPassword.length >= 6) {
      user.passwordHash = simpleHash(newPassword);
    }
    setUsers(users);
    renderProfile(user);
    render();
  });

  function copyToClipboard(text) {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        alert('Referral code copied to clipboard.');
      }).catch(function () {
        fallbackCopy(text);
      });
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      alert('Referral code copied to clipboard.');
    } catch (err) {}
    document.body.removeChild(ta);
  }

  function escapeHtml(s) {
    if (s == null) return '';
    const div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }

  // —— Main render ——
  function render() {
    const session = getSession();
    const authView = document.getElementById('auth-view');
    const mainView = document.getElementById('main-view');
    if (!session || !session.userId) {
      authView.classList.remove('hidden');
      mainView.classList.add('hidden');
      return;
    }
    const user = findUserById(session.userId);
    if (!user) {
      clearSession();
      authView.classList.remove('hidden');
      mainView.classList.add('hidden');
      return;
    }
    authView.classList.add('hidden');
    mainView.classList.remove('hidden');

    renderDashboard(user);
    renderContent(user);
    renderSubscription(user);
    renderReferral(user);
    renderProfile(user);

    const hash = (window.location.hash || '#dashboard').slice(1);
    showPage(hash || 'dashboard');
    if (user.email) syncSubscriptionFromServer(user.email);
  }

  function handlePaymentReturn(done) {
    var params = new URLSearchParams(window.location.search);
    var sessionId = params.get('session_id');
    var paymentSuccess = params.get('payment') === 'success';
    if (!paymentSuccess || !sessionId) return false;
    fetch(getApiBase() + '/api/verify-session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: sessionId }),
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data && data.active && data.email) {
          setServerSubscription({ email: data.email, planName: data.planName, endDate: data.endDate || '' });
        }
        window.history.replaceState({}, '', window.location.pathname + window.location.hash);
        if (data && data.active) alert('Payment successful! Your subscription is now active.');
        if (done) done();
      })
      .catch(function () {
        window.history.replaceState({}, '', window.location.pathname + window.location.hash);
        if (done) done();
      });
    return true;
  }

  function syncSubscriptionFromServer(email) {
    if (!email) return;
    fetch(getApiBase() + '/api/subscription-status?email=' + encodeURIComponent(email))
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data && data.active && data.endDate) {
          setServerSubscription({ email: email, planName: data.planName || '', endDate: data.endDate });
        }
      })
      .catch(function () {});
  }

  function loadContentFromServer() {
    fetch(getApiBase() + '/api/content')
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (data && Array.isArray(data.reviewContent)) REVIEW_CONTENT = data.reviewContent;
        if (data && data.contentModules && typeof data.contentModules === 'object') CONTENT_MODULES = data.contentModules;
        var session = getSession();
        if (session && session.userId) {
          var u = findUserById(session.userId);
          if (u) {
            renderContent(u);
            renderSubscription(u);
          }
        }
      })
      .catch(function () {});
  }

  bindAuthTabs();
  bindNavigation();
  bindPaymentModal();
  loadContentFromServer();
  if (handlePaymentReturn(render)) {
    // Render will be called after verify-session completes
  } else {
    render();
    var session = getSession();
    if (session && session.userId) {
      var u = findUserById(session.userId);
      if (u && u.email) syncSubscriptionFromServer(u.email);
    }
  }
})();
