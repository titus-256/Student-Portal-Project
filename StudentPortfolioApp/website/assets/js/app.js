(() => {
  'use strict';

  // Configuration and shared application state.
  const API_BASE = (window.PORTFOLIO_CONFIG?.apiBase || '/student-portfolio-api').replace(/\/$/, '');
  const STORE = { token: 'sp_token', user: 'sp_user' };
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const esc = (value = '') => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const state = { user: null, token: null, page: 'home', detailId: null, cache: {}, filters: {}, admin: false };

  // Field schemas define the portfolio and administrator forms.
  const resourceConfig = {
    education: {
      title: 'Education',
      icon: '🎓',
      endpoint: 'api/education.php',
      fields: [
        ['institution', 'Institution', 'text', true],
        ['degree', 'Qualification / degree', 'text', true],
        ['field_of_study', 'Field of study', 'text'],
        ['start_date', 'Start date', 'date'],
        ['end_date', 'End date', 'date'],
        ['grade', 'Grade / result', 'text'],
      ],
    },
    experience: {
      title: 'Work Experience',
      icon: '💼',
      endpoint: 'api/experience.php',
      fields: [
        ['company', 'Company', 'text', true],
        ['position', 'Position', 'text', true],
        ['description', 'Description', 'textarea'],
        ['start_date', 'Start date', 'date'],
        ['end_date', 'End date', 'date'],
        ['current', 'Currently working here', 'checkbox'],
      ],
    },
    skills: {
      title: 'Skills',
      icon: '⚡',
      endpoint: 'api/skills.php',
      fields: [
        ['skill_name', 'Skill name', 'text', true],
        ['proficiency_level', 'Proficiency', 'select', false, ['1', '2', '3', '4', '5']],
      ],
    },
    projects: {
      title: 'Projects',
      icon: '📁',
      endpoint: 'api/projects.php',
      fields: [
        ['title', 'Project title', 'text', true],
        ['description', 'Description', 'textarea', true],
        ['technologies', 'Technologies (comma separated)', 'text'],
        ['project_url', 'Project URL', 'url'],
        ['github_url', 'GitHub URL', 'url'],
        ['image_url', 'Image URL', 'url'],
      ],
    },
    certifications: {
      title: 'Certifications',
      icon: '📜',
      endpoint: 'api/certifications.php',
      fields: [
        ['name', 'Certification name', 'text', true],
        ['issuer', 'Issuing organization', 'text'],
        ['certification_type', 'Type', 'text'],
        ['issue_date', 'Issue date', 'date'],
        ['expiry_date', 'Expiry date', 'date'],
        ['credential_id', 'Credential ID', 'text'],
        ['credential_url', 'Credential URL', 'url'],
      ],
    },
    achievements: {
      title: 'Achievements',
      icon: '🏆',
      endpoint: 'api/achievements.php',
      fields: [
        ['title', 'Achievement title', 'text', true],
        ['description', 'Description', 'textarea'],
        ['achievement_type', 'Type', 'text'],
        ['issuer', 'Awarded by', 'text'],
        ['issue_date', 'Date', 'date'],
      ],
    },
    languages: {
      title: 'Languages',
      icon: '🗣️',
      endpoint: 'api/languages.php',
      fields: [
        ['language', 'Language', 'text', true],
        ['proficiency_level', 'Proficiency', 'select', false, ['Basic', 'Conversational', 'Fluent', 'Native']],
      ],
    },
    social: {
      title: 'Social Media',
      icon: '🌐',
      endpoint: 'api/social_media.php',
      fields: [
        ['platform', 'Platform', 'text', true],
        ['url', 'Profile URL', 'url', true],
        ['username', 'Username', 'text'],
        ['is_active', 'Active', 'checkbox'],
      ],
    },
  };

  const adminConfig = {
    students: {
      title: 'Students',
      icon: '👩‍🎓',
      endpoint: 'index.php?path=admin-students',
      fields: [
        ['name', 'Full name', 'text', true],
        ['email', 'Email', 'email', true],
        ['department', 'Department', 'text'],
        ['year', 'Year', 'text'],
        ['enrollment_status', 'Status', 'select', false, ['Active', 'Suspended', 'Graduated']],
        ['bio', 'Bio', 'textarea'],
      ],
    },
    trades: {
      title: 'Trade Categories',
      icon: '🛠️',
      endpoint: 'index.php?path=admin-trade-categories',
      fields: [
        ['name', 'Trade name', 'text', true],
        ['code', 'Code', 'text', true],
        ['description', 'Description', 'textarea'],
        ['icon', 'Icon', 'text'],
        ['is_active', 'Active', 'checkbox'],
      ],
    },
    courses: {
      title: 'Courses',
      icon: '📚',
      endpoint: 'index.php?path=admin-courses',
      fields: [
        ['trade_category_id', 'Trade category ID', 'number', true],
        ['name', 'Course name', 'text', true],
        ['code', 'Course code', 'text', true],
        ['description', 'Description', 'textarea'],
        ['duration_weeks', 'Duration (weeks)', 'number'],
        ['level', 'Level', 'text'],
        ['tuition_fee', 'Tuition fee', 'number'],
        ['is_active', 'Active', 'checkbox'],
      ],
    },
    equipmentAdmin: {
      title: 'Equipment',
      icon: '🔧',
      endpoint: 'index.php?path=admin-equipment',
      fields: [
        ['name', 'Equipment name', 'text', true],
        ['trade_category_id', 'Trade category ID', 'number', true],
        ['model', 'Model', 'text'],
        ['serial_number', 'Serial number', 'text'],
        ['condition', 'Condition', 'text'],
        ['status', 'Status', 'text'],
        ['location', 'Location', 'text'],
        ['is_active', 'Active', 'checkbox'],
      ],
    },
    partners: {
      title: 'Industry Partners',
      icon: '🏢',
      endpoint: 'index.php?path=admin-partners',
      fields: [
        ['company_name', 'Company name', 'text', true],
        ['contact_person', 'Contact person', 'text'],
        ['contact_email', 'Contact email', 'email'],
        ['contact_phone', 'Contact phone', 'tel'],
        ['address', 'Address', 'text'],
        ['industry_sector', 'Industry sector', 'text'],
        ['website', 'Website', 'url'],
        ['partnership_type', 'Partnership type', 'text'],
        ['is_active', 'Active', 'checkbox'],
      ],
    },
    jobsAdmin: {
      title: 'Job Listings',
      icon: '💼',
      endpoint: 'index.php?path=admin-jobs',
      fields: [
        ['industry_partner_id', 'Partner ID', 'number', true],
        ['title', 'Job title', 'text', true],
        ['description', 'Description', 'textarea'],
        ['requirements', 'Requirements', 'textarea'],
        ['location', 'Location', 'text'],
        ['employment_type', 'Employment type', 'text'],
        ['salary_range', 'Salary range', 'text'],
        ['application_deadline', 'Application deadline', 'date'],
        ['is_active', 'Active', 'checkbox'],
      ],
    },
    applicationsAdmin: {
      title: 'Job Applications',
      icon: '📨',
      endpoint: 'index.php?path=admin-applications',
      fields: [
        ['status', 'Status', 'select', true, ['Pending', 'Reviewing', 'Shortlisted', 'Interview', 'Accepted', 'Rejected']],
        ['interview_date', 'Interview date', 'datetime-local'],
        ['feedback', 'Feedback', 'textarea'],
      ],
    },
    reservationsAdmin: {
      title: 'Equipment Reservations',
      icon: '📅',
      endpoint: 'index.php?path=admin-reservations',
      fields: [
        ['status', 'Status', 'select', true, ['Pending', 'Approved', 'Denied', 'Completed', 'Cancelled']],
      ],
    },
    verification: {
      title: 'Verify Credentials',
      icon: '✅',
      endpoint: 'index.php?path=admin-verify&type=certification',
      fields: [['is_verified', 'Verified', 'checkbox']],
    },
    settings: {
      title: 'System Settings',
      icon: '⚙️',
      endpoint: 'index.php?path=admin-settings',
      fields: [
        ['setting_key', 'Setting key', 'text', true],
        ['setting_value', 'Value', 'textarea'],
        ['description', 'Description', 'textarea'],
      ],
    },
  };

  // Navigation groups map each sidebar label to its page, icon, and title.
  const navStudent = [
    [
      'MAIN',
      [
        ['home', '⌂', 'Home'],
        ['projects', '▤', 'Projects'],
        ['skills', '✦', 'Skills'],
        ['jobs', '▣', 'Career & Jobs'],
      ],
    ],
    [
      'PORTFOLIO',
      [
        ['profile', '◉', 'My Profile'],
        ['education', '▤', 'Education'],
        ['experience', '▣', 'Experience'],
        ['certifications', '♧', 'Certifications'],
        ['achievements', '♛', 'Achievements'],
        ['languages', '文', 'Languages'],
        ['social', '◎', 'Social Media'],
        ['stats', '▥', 'Portfolio Analytics'],
      ],
    ],
    [
      'CAMPUS',
      [
        ['equipment', '⚒', 'Equipment'],
        ['reservations', '◷', 'My Reservations'],
        ['messages', '✉', 'Messages'],
        ['share', '↗', 'Share Portfolio'],
      ],
    ],
  ];
  const navAdmin = [
    [
      'OVERVIEW',
      [
        ['adminDashboard', '⌂', 'Dashboard'],
      ],
    ],
    [
      'MANAGEMENT',
      [
        ['students', '♙', 'Students'],
        ['trades', '⌘', 'Trade Categories'],
        ['courses', '▤', 'Courses'],
        ['equipmentAdmin', '⚒', 'Equipment'],
        ['reservationsAdmin', '◷', 'Reservations'],
        ['partners', '▦', 'Industry Partners'],
        ['jobsAdmin', '▣', 'Job Listings'],
        ['applicationsAdmin', '✉', 'Applications'],
        ['verification', '✓', 'Verifications'],
        ['settings', '⚙', 'System Settings'],
      ],
    ],
  ];

  // API, session, and shared display helpers.
  const toast = (message, error = false) => {
    const node = document.createElement('div');
    node.className = `toast${error ? ' error' : ''}`;
    node.textContent = message;
    $('#toast-region').append(node);
    setTimeout(() => node.remove(), 3600);
  };
  const sessionLoad = () => {
    state.token = localStorage.getItem(STORE.token);
    try {
      state.user = JSON.parse(localStorage.getItem(STORE.user) || 'null');
    } catch {
      state.user = null;
    }
    state.admin = state.user?.role === 'admin';
  };
  const clearSession = () => {
    localStorage.removeItem(STORE.token);
    localStorage.removeItem(STORE.user);
    state.user = null;
    state.token = null;
    state.admin = false;
    state.cache = {};
  };
  const request = async (endpoint, method = 'GET', data = null) => {
    const url = `${API_BASE}/${endpoint.replace(/^\//, '')}`;
    const headers = { Accept: 'application/json' };
    if (state.token) headers.Authorization = state.token;
    const options = { method, headers };
    if (data instanceof FormData) options.body = data;
    else if (data !== null) {
      headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(data);
    }
    let response;
    try {
      response = await fetch(url, options);
    } catch (error) {
      throw new Error(`Could not connect to API at ${API_BASE}. Check the server and API URL.`);
    }
    const raw = await response.text();
    let payload;
    try {
      payload = JSON.parse(raw.replace(/^\uFEFF/, '').trim());
    } catch {
      throw new Error('The API returned an invalid response. Check the backend URL and PHP server.');
    }
    if (response.status === 401) {
      clearSession();
      render();
      throw new Error(payload.error || 'Your session expired. Please sign in again.');
    }
    if (!response.ok) {
      const error = new Error(payload.error || 'Request failed');
      error.fields = payload.fields;
      error.status = response.status;
      throw error;
    }
    return payload;
  };
  const apiData = (payload) => payload?.data ?? payload;
  const initials = (name = 'Student') => name.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] || '')
    .join('')
    .toUpperCase();
  const img = (src, className = 'avatar', label = 'User') => src
    ? `<img class="${className}" src="${esc(src)}" alt="${esc(label)}" onerror="this.style.display='none'">`
    : `<span class="${className}">${esc(initials(label))}</span>`;
  const formatDate = (date) => date
    ? new Date(String(date).replace(' ', 'T')).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
    : '';
  const dateField = (field) => /date/.test(field) ? 'date' : 'text';
  const showError = (error) => {
    console.error(error);
    toast(error.message || 'Something went wrong', true);
  };

  function render() {
    sessionLoad();
    if (window.PORTFOLIO_RESET_TOKEN) {
      renderResetPassword();
      return;
    }
    if (!state.user || !state.token) {
      renderAuth();
      return;
    }
    if (!state.page || state.page === 'login' || state.page === 'register' || state.page === 'forgot') {
      state.page = 'home';
    }
    if (
      state.admin
      && !String(state.page).startsWith('admin')
      && !['students', 'trades', 'courses', 'equipmentAdmin', 'reservationsAdmin', 'partners', 'jobsAdmin', 'applicationsAdmin', 'verification', 'settings'].includes(state.page)
    ) {
      state.page = 'adminDashboard';
    }
    renderShell();
    loadPageData();
  }

  // Sign-in, registration, and password reset flows.
  function renderAuth(mode = 'login') {
    state.page = mode;
    const register = mode === 'register';
    const forgot = mode === 'forgot';
    $('#app').innerHTML = `<main class="auth-layout"><section class="auth-hero"><div class="auth-brand"><div class="brand-mark">SV</div><div>SmearView Vocational School<br><small style="font-weight:500;opacity:.8">Excellence in Education</small></div></div><div class="hero-message"><span class="eyebrow">Skills for every industry</span><h1>Build your future.<br>Show your skills.</h1><p>Your portfolio is more than a CV. Capture your learning, showcase your work and connect with opportunities.</p></div><div class="hero-foot">© ${new Date().getFullYear()} SmearView Vocational School · Student Portfolio</div></section><section class="auth-panel"><div class="auth-card"><div class="brand-mark" style="margin-bottom:22px">SV</div><h2>${forgot ? 'Reset your password' : register ? 'Create your account' : 'Welcome back'}</h2><p class="muted">${forgot ? 'We’ll send instructions to the email address linked to your account.' : register ? 'Start building a portfolio employers can remember.' : 'Sign in to continue to your student portfolio.'}</p><form id="auth-form" class="form-stack">${forgot ? fieldHtml(['email','Email address','email',true]) : register ? `${fieldHtml(['name','Full name','text',true])}${fieldHtml(['student_id','Student ID','text',true])}${fieldHtml(['email','Email address','email',true])}${fieldHtml(['department','Department / trade','text'])}${fieldHtml(['year','Year of study','text'])}${fieldHtml(['password','Password','password',true])}<small class="muted">Password: 8+ characters including uppercase, lowercase, number and special character.</small>` : `${fieldHtml(['email','Email address','email',true])}${fieldHtml(['password','Password','password',true])}`}<button class="btn btn-primary" type="submit">${forgot ? 'Send reset instructions' : register ? 'Create account' : 'Sign in'} <span>→</span></button></form><div class="auth-links">${forgot ? `<a href="#login" data-auth="login">← Back to login</a>` : register ? `<span>Already registered?</span><a href="#login" data-auth="login">Sign in</a>` : `<a href="#forgot" data-auth="forgot">Forgot password?</a><a href="#register" data-auth="register">Create account →</a>`}</div></div></section></main>`;
    $('#auth-form').addEventListener('submit', (event) => authSubmit(event, mode));
    $$('[data-auth]').forEach((link) => link.addEventListener('click', (event) => { event.preventDefault(); renderAuth(link.dataset.auth); }));
  }
  function renderResetPassword() {
    const tokenFromLink = window.PORTFOLIO_RESET_TOKEN || new URLSearchParams(location.search).get('token') || '';
    $('#app').innerHTML = `<main class="auth-layout"><section class="auth-hero"><div class="auth-brand"><div class="brand-mark">SV</div><div>SmearView Vocational School<br><small style="font-weight:500;opacity:.8">Excellence in Education</small></div></div><div class="hero-message"><span class="eyebrow">Account security</span><h1>Choose a new password.</h1><p>Set a strong password to secure your student portfolio.</p></div><div class="hero-foot">Student Portfolio · SmearView Vocational School</div></section><section class="auth-panel"><div class="auth-card"><div class="brand-mark" style="margin-bottom:22px">SV</div><h2>Reset your password</h2><p class="muted">Use at least 8 characters, including uppercase, lowercase, a number, and a special character.</p><form id="reset-form" class="form-stack">${tokenFromLink ? '' : '<div class="field"><label for="reset-token">Reset token</label><textarea id="reset-token" name="token" required placeholder="Paste the token from your reset email"></textarea></div>'}${fieldHtml(['new_password','New password','password',true])}${fieldHtml(['confirm_password','Confirm new password','password',true])}<button class="btn btn-primary" type="submit">Save new password →</button></form><div class="auth-links"><a href="?" data-reset-login>← Back to login</a></div></div></section></main>`;
    $('#reset-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const values = Object.fromEntries(new FormData(form).entries());
      const password = values.new_password || '';
      if (password !== values.confirm_password) {
        toast('Passwords do not match.', true);
        return;
      }
      if (password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
        toast('Password must include uppercase, lowercase, a number, and a special character.', true);
        return;
      }
      const button = $('button[type="submit"]', form);
      button.disabled = true;
      button.textContent = 'Updating…';
      try {
        const result = await request('api/auth.php?action=reset', 'POST', { token: tokenFromLink || values.token, new_password: password });
        if (!result.success) throw new Error(result.error || 'Password reset failed');
        history.replaceState({}, '', location.pathname);
        window.PORTFOLIO_RESET_TOKEN = '';
        renderAuth('login');
        toast(result.message || 'Password reset. Sign in with your new password.');
      } catch (error) {
        showError(error);
        button.disabled = false;
        button.textContent = 'Save new password →';
      }
    });
    $('[data-reset-login]').addEventListener('click', (event) => {
      event.preventDefault();
      history.replaceState({}, '', location.pathname);
      window.PORTFOLIO_RESET_TOKEN = '';
      renderAuth('login');
    });
  }
  function fieldHtml(field) {
    const [name, label, type = 'text', required = false] = field;
    return `<div class="field"><label for="f-${esc(name)}">${esc(label)}${required ? ' *' : ''}</label><input id="f-${esc(name)}" name="${esc(name)}" type="${esc(type)}" ${required ? 'required' : ''} autocomplete="${name === 'password' ? 'current-password' : name === 'email' ? 'email' : 'on'}" ${type === 'email' ? 'inputmode="email"' : ''}></div>`;
  }
  async function authSubmit(event, mode) {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = $('button[type=submit]', form);
    submit.disabled = true;
    const values = Object.fromEntries(new FormData(form).entries());
    try {
      if (mode === 'forgot') {
        const result = await request('api/auth.php?action=forgot', 'POST', { email: values.email.trim().toLowerCase() });
        toast(result.message || 'If an account exists, reset instructions have been sent.');
        renderAuth('login');
        return;
      }
      if (mode === 'register') {
        const result = await request('api/auth.php?action=register', 'POST', values);
        const account = apiData(result);
        if (!result.success || !account?.token) throw new Error(result.error || 'Could not create account');
        saveLogin(account);
        toast('Account created. Welcome aboard!');
        return;
      }
      const result = await request('api/auth.php?action=login', 'POST', { email: values.email.trim().toLowerCase(), password: values.password });
      const account = apiData(result);
      if (!result.success || !account?.token) throw new Error(result.error || 'Invalid email or password');
      saveLogin(account);
      toast(`Welcome back, ${account.name || 'student'}!`);
    } catch (error) {
      showError(error);
      submit.disabled = false;
    }
  }
  function saveLogin(account) {
    state.user = account;
    state.token = account.token;
    state.admin = account.role === 'admin';
    state.userId = account.id;
    localStorage.setItem(STORE.token, account.token);
    localStorage.setItem(STORE.user, JSON.stringify(account));
    state.page = state.admin ? 'adminDashboard' : 'home';
    render();
  }

  // Navigation and shared authenticated application shell.
  function renderShell() {
    const nav = state.admin ? navAdmin : navStudent;
    const side = nav.map(([group, items]) => `<div class="side-label">${group}</div>${items.map(([page, icon, title]) => `<button class="nav-link ${state.page === page ? 'active' : ''}" data-page="${page}"><span class="nav-icon">${icon}</span>${title}</button>`).join('')}`).join('');
    const user = state.user || {};
    $('#app').innerHTML = `<div class="app-shell"><header class="topbar"><button class="mobile-menu" aria-label="Toggle navigation">☰</button><a class="top-brand" href="#home"><span class="brand-mark">SV</span><span>Student Portfolio</span></a><div class="top-actions">${!state.admin ? `<button class="btn btn-light" data-page="messages">✉ <span>Messages</span></button>` : ''}<div class="user-chip">${img(user.profile_image,'avatar',user.name)}<span>${esc(user.name || 'Account')} ${state.admin ? '<small class="badge">ADMIN</small>' : ''}</span></div></div></header><div class="shell-body"><aside class="sidebar ${state.admin?'admin-sidebar':''}">${side}<div class="side-bottom"><button class="nav-link" data-action="logout"><span class="nav-icon">↪</span>Sign out</button></div></aside><main id="main-content" class="main-content"><div class="spinner"></div></main></div></div>`;
    $$('[data-page]').forEach((button) => button.addEventListener('click', () => navigate(button.dataset.page)));
    $('[data-action="logout"]').addEventListener('click', logout);
    $('.mobile-menu').addEventListener('click', () => $('.sidebar').classList.toggle('open'));
  }
  function navigate(page, id = null) {
    state.page = page;
    state.detailId = id;
    state.cache = {};
    renderShell();
    loadPageData();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function loadPageData() {
    if (!state.user || !state.token) return;
    const page = state.page;
    if (page === 'home') return loadDashboard();
    if (page === 'adminDashboard') return loadAdminDashboard();
    if (page === 'profile') return loadProfile();
    if (resourceConfig[page]) return loadResource(page);
    if (adminConfig[page]) return loadAdminResource(page);
    if (['jobs', 'jobDetail', 'applications'].includes(page)) return loadJobs(page);
    if (['equipment', 'equipmentDetail', 'reservations'].includes(page)) return loadEquipment(page);
    if (['messages', 'chat', 'newMessage'].includes(page)) return loadMessages(page);
    if (page === 'stats') return loadStats();
    if (page === 'share') return loadShare();
    $('#main-content').innerHTML = emptyHtml('Page unavailable', 'Choose a section from the navigation.');
  }
  const userId = () => state.user?.id || state.user?.student_id;
  // Dashboard and administrator overview screens.
  async function loadDashboard() {
    const main = $('#main-content');
    main.innerHTML = '<div class="spinner"></div>';
    try {
      const [profileResult, countResults, analyticsResult] = await Promise.allSettled([
        request(`api/students.php?id=${encodeURIComponent(userId())}`),
        Promise.allSettled(Object.entries(resourceConfig).map(async ([key,cfg]) => [key, await request(cfg.endpoint)])),
        request('api/portfolio_analytics.php'),
      ]);
      const profile = profileResult.status==='fulfilled' ? apiData(profileResult.value) : state.user;
      if (profile?.id) {
        state.user = {...state.user,...profile};
        localStorage.setItem(STORE.user,JSON.stringify(state.user));
      }
      const counts = Object.fromEntries(Object.keys(resourceConfig).map(key=>[key,0]));
      if (countResults.status==='fulfilled') {
        countResults.value.forEach(result=>{
          if(result.status==='fulfilled'){
            const [key,rows]=result.value;
            counts[key]=Array.isArray(rows)?rows.length:0;
          }
        });
      }
      for (const key of ['education','experience','skills','projects']) {
        if (Array.isArray(profile?.[key])) counts[key]=profile[key].length;
      }
      const analytics = analyticsResult.status==='fulfilled' ? analyticsResult.value : {};
      state.cache.dashboard={profile,counts,analytics};
      const total = Object.values(counts).reduce((a,b)=>a+b,0);
      const completion = Math.min(100,Math.round(total/20*100));
      main.innerHTML = `<section class="welcome-card"><div><h2>Welcome back, ${esc(profile?.name || 'Student')} 👋</h2><p>${esc(profile?.student_id || '')}${profile?.department ? ` · ${esc(profile.department)}`:''} · Keep building your future one skill at a time.</p><div class="completion"><div class="completion-line"><span>📊 Portfolio completion</span><b>${completion}%</b></div><div class="progress"><span style="width:${completion}%"></span></div></div></div>${img(profile?.profile_image,'welcome-avatar',profile?.name || 'Student')}</section><div class="grid stats-grid">${[['👁️','Portfolio views',analytics?.views||0],['⬇️','Downloads',analytics?.downloads||0],['📤','Shares',analytics?.shares||0],['❤️','Likes',analytics?.likes||0]].map(([icon,label,value])=>`<div class="stat-card"><div class="stat-icon">${icon}</div><div><strong>${esc(value)}</strong><span>${label}</span></div></div>`).join('')}</div><h2 class="section-title">🎓 My Portfolio <span class="muted" style="font:500 12px 'DM Sans'">· ${total} items</span></h2><div class="grid portfolio-grid">${Object.entries(resourceConfig).map(([key,cfg])=>`<button class="portfolio-tile" data-page="${key}"><span class="tile-icon">${cfg.icon}</span><strong>${counts[key]||0}</strong><span>${cfg.title}</span></button>`).join('')}</div><h2 class="section-title">Make your next move</h2><div class="grid two-col"><section class="panel"><h3>Quick actions</h3><div class="quick-list"><button class="quick-action" data-page="profile">✎ &nbsp;Complete or update your profile</button><button class="quick-action" data-page="projects">＋ &nbsp;Showcase a new project</button><button class="quick-action" data-page="jobs">↗ &nbsp;Explore career opportunities</button><button class="quick-action" data-page="equipment">⚒ &nbsp;Browse campus equipment</button></div></section><section class="panel"><h3>Your profile</h3><p class="muted" style="font-size:13px;line-height:1.6">${esc(profile?.bio || 'Add a short bio to tell employers what you are passionate about.')}</p><div class="item-meta"><span class="badge">${esc(profile?.department || 'Add your trade')}</span><span class="badge">${esc(profile?.year || 'Add your year')}</span></div><button class="btn btn-light" style="margin-top:16px" data-page="profile">View profile →</button></section></div>`;
      attachPageButtons(main);
    } catch(error) {
      showError(error);
      main.innerHTML = emptyHtml('We couldn’t load your dashboard',error.message,'Try again','data-reload');
      $('[data-reload]',main)?.addEventListener('click',loadDashboard);
    }
  }
  async function loadAdminDashboard() {
    const main = $('#main-content');
    main.innerHTML = '<div class="spinner"></div>';
    try {
      const result = await request('index.php?path=admin-dashboard');
      const data = apiData(result) || {};
      const entries = Object.entries(data).filter(([, value]) => typeof value === 'number');
      main.innerHTML=`${heading('Admin dashboard','Manage students, opportunities and campus resources from one place.',[['↻ Refresh','data-refresh']])}<div class="grid stats-grid">${(entries.length?entries:[['students',0],['jobs',0],['applications',0],['equipment',0]]).slice(0,8).map(([label,value])=>`<div class="stat-card"><div class="stat-icon">${({students:'👩‍🎓',jobs:'💼',applications:'📨',equipment:'🔧'}[label]||'▥')}</div><div><strong>${esc(value)}</strong><span>${esc(label.replaceAll('_',' '))}</span></div></div>`).join('')}</div><h2 class="section-title">Management</h2><div class="grid portfolio-grid">${navAdmin[1][1].map(([page,icon,title])=>`<button class="portfolio-tile" data-page="${page}"><span class="tile-icon">${icon}</span><strong>Manage</strong><span>${title}</span></button>`).join('')}</div><h2 class="section-title">Recent activity</h2><div class="panel">${Array.isArray(data.recent_activity)&&data.recent_activity.length?`<div class="item-list">${data.recent_activity.slice(0,8).map(item=>`<div class="detail-box"><strong>${esc(item.action || item.activity || 'Activity')}</strong><span>${esc(item.description || item.created_at || '')}</span></div>`).join('')}</div>`:'<p class="muted">No recent activity to show.</p>'}</div>`;
      attachPageButtons(main);
      $('[data-refresh]', main)?.addEventListener('click', loadAdminDashboard);
    } catch (error) {
      showError(error);
      main.innerHTML = emptyHtml('Could not load admin overview', error.message, 'Retry', 'data-reload');
      $('[data-reload]', main)?.addEventListener('click', loadAdminDashboard);
    }
  }
  function heading(title, subtitle, actions = []) {
    const actionList = Array.isArray(actions) ? actions : [];
    return `<header class="page-heading"><div><h1>${esc(title)}</h1><p>${esc(subtitle)}</p></div><div class="heading-actions">${actionList.map(([label, attr, cls = 'btn-light']) => `<button class="btn ${cls}" ${attr}>${label}</button>`).join('')}</div></header>`;
  }
  const collectionLabel = (key) => ({
    projects: 'Project',
    skills: 'Skill',
    education: 'Education record',
    experience: 'Experience',
    certifications: 'Certification',
    achievements: 'Achievement',
    languages: 'Language',
    social: 'Social link',
    trades: 'Trade category',
    courses: 'Course',
    equipmentAdmin: 'Equipment',
    partners: 'Industry partner',
    jobsAdmin: 'Job',
  }[key] || key);
  function attachPageButtons(root = document) {
    $$('[data-page]', root).forEach((button) => {
      button.addEventListener('click', () => navigate(button.dataset.page));
    });
  }
  function emptyHtml(title, description, button = '', attr = '') {
    return `<section class="empty-state"><div class="empty-icon">✨</div><h3>${esc(title)}</h3><p>${esc(description)}</p>${button ? `<button class="btn btn-primary" ${attr}>${esc(button)}</button>` : ''}</section>`;
  }

  // Portfolio CRUD, resource forms, and reusable portfolio cards.
  async function loadResource(key) {
    const cfg = resourceConfig[key];
    const main = $('#main-content');
    main.innerHTML = '<div class="spinner"></div>';
    try {
      const rows = await request(cfg.endpoint);
      state.cache[key] = Array.isArray(rows) ? rows : [];
      renderResource(key);
    } catch (error) {
      showError(error);
      main.innerHTML = emptyHtml(`Could not load ${cfg.title}`, error.message, 'Retry', 'data-reload');
      $('[data-reload]', main)?.addEventListener('click', () => loadResource(key));
    }
  }
  function renderResource(key, filter = '') {
    const cfg = resourceConfig[key];
    const rows = state.cache[key] || [];
    const main = $('#main-content');
    const filtered = rows.filter((row) => JSON.stringify(row).toLowerCase().includes(filter.toLowerCase()));
    const descriptions = {
      projects: 'Selected work, practical experience, and the ideas you brought to life.',
      skills: 'Your technical strengths and proficiency, presented at a glance.',
      education: 'A clear timeline of your training, qualifications, and academic progress.',
      certifications: 'Credentials that validate your knowledge, trade, and professional standards.',
      achievements: 'Awards, milestones, and recognition earned along your journey.',
      languages: 'Languages you use and your confidence communicating in each one.',
      social: 'Professional profiles and online work, collected in one place.',
    };
    const totalLabel = `${filtered.length} ${filtered.length === 1 ? 'record' : 'records'}`;
    main.innerHTML=`${heading(cfg.title,descriptions[key]||`Your ${cfg.title.toLowerCase()} make your portfolio unique.`,[['＋ Add '+collectionLabel(key),'data-create','btn-primary']])}<div class="resource-overview resource-overview-${key}"><div class="resource-overview-icon">${cfg.icon}</div><div class="resource-overview-copy"><strong>${esc(totalLabel)}</strong><span>${esc(key==='projects'?'Build a portfolio employers can explore.':key==='skills'?'Show your strengths with confidence.':`Keep your ${cfg.title.toLowerCase()} organized and up to date.`)}</span></div><div class="resource-overview-accent">${key==='projects'?'PROJECT SHOWCASE':key==='skills'?'YOUR TOOLKIT':key==='education'?'LEARNING JOURNEY':key==='certifications'?'VERIFIED CREDENTIALS':key==='achievements'?'MILESTONES':key==='languages'?'COMMUNICATION':'PROFESSIONAL LINKS'}</div></div><div class="list-toolbar resource-toolbar"><span class="muted">${filtered.length===rows.length?'All '+rows.length+' items':`${filtered.length} of ${rows.length} items`}</span><label class="resource-search"><span>⌕</span><input class="search-input" id="list-search" placeholder="Search ${cfg.title.toLowerCase()}…" value="${esc(filter)}"></label></div>${filtered.length?`<div class="item-list resource-list resource-list-${key}">${filtered.map((row,index)=>resourceCard(key,row,index)).join('')}</div>`:emptyHtml(rows.length?'No matching items':`Your ${cfg.title.toLowerCase()} space is ready`,rows.length?'Try a different search term.':`Add your first ${collectionLabel(key).toLowerCase()} to make this section yours.`,rows.length?'':'＋ Add '+collectionLabel(key),'data-create')}`;
    $('[data-create]', main)?.addEventListener('click', () => openForm(key));
    $('#list-search', main)?.addEventListener('input', (event) => renderResource(key, event.target.value));
    $$('[data-edit]', main).forEach((button) => {
      button.addEventListener('click', () => openForm(key, rows.find((row) => String(row.id) === button.dataset.edit)));
    });
    $$('[data-delete]', main).forEach((button) => {
      button.addEventListener('click', () => deleteResource(key, button.dataset.delete));
    });
    if (key === 'skills') {
      $$('.skill-card', main).forEach((card) => card.classList.add('skill-card'));
    }
  }
  function resourceCard(key,row,index=0) {
    const cfg = resourceConfig[key];
    const title = row.title || row.name || row.skill_name || row.language || row.platform || row.institution || row.company || 'Portfolio item';
    const summary = row.description || row.field_of_study || row.degree || row.position || row.issuer || '';
    const date = [row.start_date || row.issue_date, row.end_date || row.expiry_date]
      .filter(Boolean)
      .map(formatDate)
      .join(' – ');
    const actions = `<div class="item-actions">${key !== 'skills' ? `<button class="icon-btn" title="Edit" aria-label="Edit" data-edit="${esc(row.id)}">✎</button>` : ''}<button class="icon-btn" title="Delete" aria-label="Delete" data-delete="${esc(row.id)}">⌫</button></div>`;
    const verified = Number(row.is_verified) === 1 || row.is_verified === true;
    if (key === 'projects') {
      const tech = (row.technologies || '').split(',').map((value) => value.trim()).filter(Boolean);
      return `<article class="portfolio-card project-card ${row.image_url?'has-project-image':''}">${row.image_url?`<div class="project-art"><img src="${esc(safeUrl(row.image_url))}" alt="${esc(title)}" loading="lazy" onerror="this.closest('.project-art').classList.add('image-unavailable');this.remove()"><span>${cfg.icon}</span></div>`:`<div class="project-art project-art-placeholder"><span>${cfg.icon}</span><small>PROJECT ${String(index+1).padStart(2,'0')}</small></div>`}<div class="portfolio-card-body"><div class="portfolio-card-kicker"><span>FEATURED WORK</span>${row.project_type?`<span class="badge">${esc(row.project_type)}</span>`:''}</div><div class="portfolio-card-title-row"><h3>${esc(title)}</h3>${actions}</div>${summary?`<p class="portfolio-card-description">${esc(summary)}</p>`:''}${tech.length?`<div class="tag-list">${tech.slice(0,8).map(tag=>`<span class="skill-tag">${esc(tag)}</span>`).join('')}</div>`:''}<div class="portfolio-card-footer">${row.project_url?`<a class="card-link" href="${esc(safeUrl(row.project_url))}" target="_blank" rel="noopener">↗ Live project</a>`:''}${row.github_url?`<a class="card-link" href="${esc(safeUrl(row.github_url))}" target="_blank" rel="noopener">⌘ Source code</a>`:''}</div></div></article>`;
    }
    if (key === 'skills') {
      const level = Math.max(1, Math.min(5, Number(row.proficiency_level) || 1));
      const levels = ['Beginner', 'Elementary', 'Intermediate', 'Advanced', 'Expert'];
      return `<article class="portfolio-card skill-portfolio-card"><div class="skill-card-top"><span class="skill-symbol">✦</span><span class="skill-level-label">${levels[level-1]}</span></div><div class="skill-card-main"><h3>${esc(title)}</h3><span class="skill-card-caption">PROFICIENCY · ${level}/5</span></div><div class="skill-meter" aria-label="Proficiency ${level} out of 5">${[1,2,3,4,5].map(n=>`<i class="${n<=level?'filled':''}"></i>`).join('')}</div>${actions}</article>`;
    }
    if (key === 'education') {
      return `<article class="portfolio-card education-card"><div class="timeline-rail"><i></i><span>${String(index+1).padStart(2,'0')}</span></div><div class="portfolio-card-body"><div class="portfolio-card-kicker"><span>EDUCATION & TRAINING</span>${row.current==1||row.is_current==1?'<span class="badge success">In progress</span>':''}</div><div class="portfolio-card-title-row"><h3>${esc(title)}</h3>${actions}</div><p class="education-institution">${esc(row.institution||'Institution not provided')}</p>${row.field_of_study?`<p class="portfolio-card-description">${esc(row.field_of_study)}</p>`:''}<div class="portfolio-card-footer"><span class="date-pill">◷ ${esc(date||'Dates not provided')}</span>${row.grade?`<span class="grade-pill">Grade · ${esc(row.grade)}</span>`:''}</div></div></article>`;
    }
    if (key === 'certifications') {
      return `<article class="portfolio-card credential-card"><div class="credential-seal">${verified?'✓':'✧'}</div><div class="portfolio-card-body"><div class="portfolio-card-kicker"><span>CREDENTIAL</span><span class="badge ${verified?'success':'warning'}">${verified?'Verified':'Pending verification'}</span></div><div class="portfolio-card-title-row"><h3>${esc(title)}</h3>${actions}</div><p class="education-institution">${esc(row.issuer||'Issuing organization not provided')}</p>${row.credential_id?`<p class="credential-id">Credential ID <b>${esc(row.credential_id)}</b></p>`:''}<div class="portfolio-card-footer"><span class="date-pill">${date?`Issued ${esc(formatDate(row.issue_date))}${row.expiry_date?` · Expires ${esc(formatDate(row.expiry_date))}`:''}`:'Issue date not provided'}</span>${row.credential_url?`<a class="card-link" href="${esc(safeUrl(row.credential_url))}" target="_blank" rel="noopener">View credential ↗</a>`:''}</div></div></article>`;
    }
    if (key === 'achievements') {
      return `<article class="portfolio-card achievement-card"><div class="achievement-medal">🏆<small>${String(index+1).padStart(2,'0')}</small></div><div class="portfolio-card-body"><div class="portfolio-card-kicker"><span>${esc((row.achievement_type||'RECOGNITION').toUpperCase())}</span>${verified?'<span class="badge success">Verified</span>':''}</div><div class="portfolio-card-title-row"><h3>${esc(title)}</h3>${actions}</div>${summary?`<p class="portfolio-card-description">${esc(summary)}</p>`:''}<div class="portfolio-card-footer">${row.issuer?`<span class="issuer-label">Awarded by <b>${esc(row.issuer)}</b></span>`:''}${row.issue_date?`<span class="date-pill">${esc(formatDate(row.issue_date))}</span>`:''}</div></div></article>`;
    }
    if (key === 'languages') {
      const proficiency = String(row.proficiency_level || 'Conversational');
      const score = /native|fluent/i.test(proficiency) ? 5 : /advanced/i.test(proficiency) ? 4 : /conversational|intermediate/i.test(proficiency) ? 3 : /basic|elementary/i.test(proficiency) ? 2 : 1;
      return `<article class="portfolio-card language-card"><div class="language-globe">文</div><div class="language-details"><div class="portfolio-card-title-row"><h3>${esc(title)}</h3>${actions}</div><span class="language-level">${esc(proficiency)}</span><div class="language-meter">${[1,2,3,4,5].map(n=>`<i class="${n<=score?'filled':''}"></i>`).join('')}</div></div><span class="language-index">${String(index+1).padStart(2,'0')}</span></article>`;
    }
    if (key === 'social') {
      const platform = String(row.platform || 'Social profile');
      const socialIcons = { github: '⌘', linkedin: 'in', twitter: '𝕏', x: '𝕏', facebook: 'f', instagram: '◎', youtube: '▶', portfolio: '↗', behance: 'Bē', dribbble: '◉' };
      const icon = socialIcons[platform.toLowerCase()] || '↗';
      return `<article class="portfolio-card social-card"><div class="social-platform-icon social-${esc(platform.toLowerCase().replace(/[^a-z0-9]/g,''))}">${esc(icon)}</div><div class="social-details"><div class="portfolio-card-kicker"><span>CONNECTED PROFILE</span>${row.is_active==0?'<span class="badge">Inactive</span>':''}</div><div class="portfolio-card-title-row"><h3>${esc(platform)}</h3>${actions}</div>${row.username?`<span class="social-username">@${esc(row.username.replace(/^@/,''))}</span>`:''}<a class="social-url" href="${esc(safeUrl(row.url))}" target="_blank" rel="noopener">${esc(row.url||'No profile URL')} <span>↗</span></a></div></article>`;
    }
    return `<article class="portfolio-card"><div class="portfolio-card-body"><div class="portfolio-card-kicker"><span>${esc(cfg.title.toUpperCase())}</span></div><div class="portfolio-card-title-row"><h3>${esc(title)}</h3>${actions}</div>${summary?`<p class="portfolio-card-description">${esc(summary)}</p>`:''}${date?`<span class="date-pill">◷ ${esc(date)}</span>`:''}</div></article>`;
  }
  const safeUrl = (url) => {
    const value = String(url || '').trim();
    if (!value) return '#';
    try {
      const parsed = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
      return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : '#';
    } catch {
      return '#';
    }
  };
  function openForm(key, row = null) {
    const cfg = resourceConfig[key];
    const isEdit = Boolean(row);
    const formFields = cfg.fields.map(([name, label, type = 'text', required = false, options = []]) => {
      const value = row?.[name] ?? (key === 'skills' && name === 'proficiency_level' ? '3' : '');
      const full = type === 'textarea' ? 'full' : '';
      if (type === 'checkbox') {
        return `<label class="field ${full}"><span><input type="checkbox" name="${name}" ${value==1||value===true?'checked':''}> ${esc(label)}</span></label>`;
      }
      const control = type === 'textarea'
        ? `<textarea name="${name}" ${required ? 'required' : ''}>${esc(value)}</textarea>`
        : type === 'select'
          ? `<select name="${name}" ${required ? 'required' : ''}><option value="">Choose…</option>${options.map(option => `<option ${option === value ? 'selected' : ''}>${esc(option)}</option>`).join('')}</select>`
          : `<input name="${name}" type="${esc(type)}" value="${esc(type === 'date' ? String(value).slice(0, 10) : value)}" ${required ? 'required' : ''}>`;
      return `<div class="field ${full}"><label>${esc(label)}${required ? ' *' : ''}</label>${control}</div>`;
    }).join('');
    showModal(`<div class="modal-head"><h2>${isEdit ? 'Edit' : 'Add'} ${cfg.title.replace(/s$/, '')}</h2><button class="modal-close" type="button" data-close>✕</button></div><form id="record-form"><div class="modal-form">${formFields}</div><div class="modal-footer"><button class="btn btn-outline" type="button" data-close>Cancel</button><button class="btn btn-primary" type="submit">${isEdit ? 'Save changes' : 'Add to portfolio'}</button></div></form>`);
    $('#record-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const button = $('button[type=submit]', event.currentTarget);
      button.disabled = true;
      button.textContent = 'Updating…';
      const data = Object.fromEntries(new FormData(event.currentTarget).entries());
      for (const [name, , type] of cfg.fields) {
        if (type === 'checkbox') data[name] = event.currentTarget.elements[name].checked ? 1 : 0;
      }
      try {
        const endpoint = isEdit ? `${cfg.endpoint}?id=${encodeURIComponent(row.id)}` : cfg.endpoint;
        await request(endpoint, isEdit ? 'PUT' : 'POST', data);
        closeModal();
        toast(isEdit ? 'Changes saved' : 'Item added');
        await loadResource(key);
      } catch (error) {
        showError(error);
        button.disabled = false;
      }
    });
  }
  async function deleteResource(key, id) {
    if (!confirm('Delete this item? This cannot be undone.')) return;
    try {
      await request(`${resourceConfig[key].endpoint}?id=${encodeURIComponent(id)}`, 'DELETE');
      toast('Item deleted');
      await loadResource(key);
    } catch (error) {
      showError(error);
    }
  }
  function showModal(content) {
    const old = $('.modal-backdrop');
    old?.remove();
    const wrap = document.createElement('div');
    wrap.className = 'modal-backdrop';
    wrap.innerHTML = `<section class="modal" role="dialog" aria-modal="true">${content}</section>`;
    document.body.append(wrap);
    wrap.addEventListener('click', (event) => {
      if (event.target === wrap || event.target.closest('[data-close]')) closeModal();
    });
  }
  function closeModal() {
    $('.modal-backdrop')?.remove();
  }

  // Profile details, profile editing, and image uploads.
  async function loadProfile() {
    const main = $('#main-content');
    main.innerHTML = '<div class="spinner"></div>';
    try {
      const [profile] = await Promise.all([
        request(`api/students.php?id=${encodeURIComponent(userId())}`),
        request('api/portfolio_analytics.php?action=view', 'POST', {}).catch(() => null),
      ]);
      state.cache.profile = profile;
      state.user = { ...state.user, ...profile };
      localStorage.setItem(STORE.user, JSON.stringify(state.user));
      renderProfile(profile);
    } catch (error) {
      showError(error);
      main.innerHTML = emptyHtml('Profile unavailable', error.message);
    }
  }
  function renderProfile(p) {
    const main = $('#main-content');
    const counts = Object.fromEntries(Object.keys(resourceConfig).map((key) => [
      key,
      Array.isArray(p?.[key]) ? p[key].length : 0,
    ]));
    const coverImage = p.cover_image
      ? `<img class="profile-cover-image" src="${esc(p.cover_image)}" alt="${esc(p.name || 'Student')} cover photo">`
      : '';
    const profileImage = img(p.profile_image,'profile-avatar',p.name);

    main.innerHTML = `${heading('My Profile','Your professional identity and portfolio details.',[['✎ Edit profile','data-edit-profile','btn-primary'],['↗ Share portfolio','data-share']])}
      <div class="profile-banner">
        <div class="profile-cover">${coverImage}</div>
        <div class="profile-avatar-wrapper">${profileImage}</div>
      </div>
      <section class="panel profile-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:14px">
          <div>
            <h2 style="font:800 24px Manrope;margin:0 0 5px">${esc(p.name||'Student')}</h2>
            <p class="muted" style="margin:0">${esc(p.department||'Department not set')} ${p.year?`· ${esc(p.year)}`:''}</p>
          </div>
          <span class="badge success">${esc(p.role||'Student')}</span>
        </div>
        <p style="line-height:1.7;color:#52647a">${esc(p.bio||'Add a short bio so employers can learn about you.')}</p>
        <div class="profile-details">${[['Student ID',p.student_id],['Email',p.email],['Department',p.department],['Year',p.year]].map(([label,value])=>`<div class="detail-box"><span>${label}</span><strong>${esc(value||'Not provided')}</strong></div>`).join('')}</div>
      </section>
      <h2 class="section-title">Portfolio sections</h2>
      <div class="grid portfolio-grid">${Object.entries(resourceConfig).map(([key,cfg])=>`<button class="portfolio-tile" data-page="${key}"><span class="tile-icon">${cfg.icon}</span><strong>${counts[key]||0}</strong><span>${cfg.title}</span></button>`).join('')}</div>`;
    attachPageButtons(main);
    $('[data-edit-profile]', main).addEventListener('click', () => editProfile(p));
    $('[data-share]', main).addEventListener('click', () => navigate('share'));
  }
  function editProfile(p) {
    showModal(`<div class="modal-head"><h2>Edit profile</h2><button class="modal-close" type="button" data-close>✕</button></div><form id="profile-form"><div class="modal-form">${[['name','Full name','text'],['department','Department','text'],['year','Year','text'],['bio','About you','textarea']].map(([n,l,t])=>`<div class="field ${t==='textarea'?'full':''}"><label>${l}</label>${t==='textarea'?`<textarea name="${n}">${esc(p[n]||'')}</textarea>`:`<input name="${n}" type="${t}" value="${esc(p[n]||'')}">`}</div>`).join('')}<div class="field full"><label>Profile photo (JPG, PNG or WebP; up to 5 MB)</label>${p.profile_image?`<img class="avatar" src="${esc(p.profile_image)}" alt="Current profile photo">`:''}<input name="profile_image_file" type="file" accept="image/jpeg,image/png,image/webp"></div><div class="field full"><label>Cover photo (optional, up to 5 MB)</label>${p.cover_image?`<img src="${esc(p.cover_image)}" alt="Current cover photo" style="width:100%;height:100px;object-fit:cover;border-radius:10px"><button type="button" class="btn btn-danger" id="remove-cover-button">Remove current cover</button>`:''}<input name="cover_image_file" type="file" accept="image/jpeg,image/png,image/webp"></div></div><div class="modal-footer"><button type="button" class="btn btn-outline" data-close>Cancel</button><button type="submit" class="btn btn-primary" id="save-profile-button">Save profile</button></div></form>`);
    const form = $('#profile-form');
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const button = $('#save-profile-button', form);
      button.disabled = true;
      button.textContent = 'Saving…';
      const data = {
        name: form.elements.name.value.trim(),
        department: form.elements.department.value.trim(),
        year: form.elements.year.value.trim(),
        bio: form.elements.bio.value.trim(),
      };
      let profileSaved = false;
      try {
        if (!data.name) throw new Error('Name is required');
        const profileResult = await request(`api/students.php?id=${encodeURIComponent(userId())}`, 'PUT', data);
        if (!profileResult.success) throw new Error(profileResult.error || 'Profile details could not be saved');
        profileSaved = true;
        Object.assign(state.user, data);
        for (const [field, endpoint, key] of [
          ['profile_image_file', 'api/upload_profile.php', 'profile_image'],
          ['cover_image_file', 'api/upload_cover.php', 'cover_image'],
        ]) {
          const file = form.elements[field].files[0];
          if (!file) continue;
          if (file.size > 5 * 1024 * 1024) {
            throw new Error(`${key === 'cover_image' ? 'Cover' : 'Profile'} image exceeds the 5 MB limit`);
          }
          const body = new FormData();
          body.append(key, file, file.name);
          const result = await request(endpoint, 'POST', body);
          const uploaded = apiData(result);
          if (!result.success || !uploaded?.[key]) {
            throw new Error(result.error || `${key === 'cover_image' ? 'Cover' : 'Profile'} image upload failed`);
          }
          state.user[key] = uploaded[key];
        }
        localStorage.setItem(STORE.user, JSON.stringify(state.user));
        closeModal();
        toast('Profile and selected images saved');
        await loadProfile();
      } catch (error) {
        localStorage.setItem(STORE.user, JSON.stringify(state.user));
        showError(error);
        if (profileSaved) toast('Your text profile was saved; review the image error and retry that upload.');
        button.disabled = false;
        button.textContent = profileSaved ? 'Retry image upload' : 'Save profile';
      }
    });
    for (const [field, previewSelector] of [
      ['profile_image_file', '.avatar'],
      ['cover_image_file', '.field.full img'],
    ]) {
      form.elements[field].addEventListener('change', (event) => {
        const file = event.target.files?.[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) {
          toast('Select an image file.', true);
          event.target.value = '';
          return;
        }
        if (file.size > 5 * 1024 * 1024) {
          toast('Image must be 5 MB or smaller.', true);
          event.target.value = '';
          return;
        }
        const preview = $(previewSelector, form);
        if (preview) {
          preview.src = URL.createObjectURL(file);
        } else {
          const image = document.createElement('img');
          image.className = field === 'profile_image_file' ? 'avatar' : '';
          image.alt = field === 'profile_image_file' ? 'Selected profile photo' : 'Selected cover photo';
          image.style.cssText = field === 'cover_image_file' ? 'width:100%;height:100px;object-fit:cover;border-radius:10px' : '';
          image.src = URL.createObjectURL(file);
          event.target.before(image);
        }
      });
    }
    $('#remove-cover-button')?.addEventListener('click', async () => {
      if (!confirm('Remove your current cover photo?')) return;
      const button = $('#remove-cover-button');
      button.disabled = true;
      try {
        const result = await request('api/upload_cover.php', 'DELETE');
        if (!result.success) throw new Error(result.error || 'Could not remove cover photo');
        delete state.user.cover_image;
        localStorage.setItem(STORE.user, JSON.stringify(state.user));
        closeModal();
        toast('Cover photo removed');
        await loadProfile();
      } catch (error) {
        showError(error);
        button.disabled = false;
      }
    });
  }
  // Portfolio sharing, PDF export, and analytics.
  async function loadShare() {
    const main = $('#main-content');
    main.innerHTML = '<div class="spinner"></div>';
    try {
      const result = await request('api/generate_pdf.php');
      const data = apiData(result);
      main.innerHTML = `${heading('Share your portfolio','Showcase your skills to employers, mentors and friends.',[['← My profile','data-profile']])}<section class="welcome-card" style="display:block;text-align:center;padding:35px"><div style="font-size:38px">📤</div><h2 style="margin-top:12px">Make your skills visible</h2><p>Share a quick summary or create a professional PDF with your portfolio sections.</p></section><div class="grid two-col"><section class="panel"><div class="stat-icon">📄</div><h3 style="margin-top:14px">Download as PDF</h3><p class="muted" style="font-size:13px;line-height:1.6">Create a print-ready portfolio with your profile, education, work experience, skills, projects and credentials.</p><button class="btn btn-primary" data-pdf>📄 Generate PDF</button></section><section class="panel"><div class="stat-icon" style="background:#e8f5e9">💬</div><h3 style="margin-top:14px">Share as text</h3><p class="muted" style="font-size:13px;line-height:1.6">Share a concise profile summary through your browser’s available sharing options.</p><button class="btn btn-primary" data-share-text>💬 Share text</button></section></div><div class="notice">💡 PDF exports are a convenient way to share your portfolio with employers. Use your browser’s print dialog and choose “Save as PDF.”</div>`;
      state.cache.share = data;
      $('[data-profile]', main).addEventListener('click', () => navigate('profile'));
      $('[data-pdf]', main).addEventListener('click', () => printPortfolio(data));
      $('[data-share-text]', main).addEventListener('click', () => shareAsText(data));
    } catch (error) {
      showError(error);
      main.innerHTML = emptyHtml('Could not prepare your portfolio', error.message);
    }
  }
  function portfolioHtml(data){
    const profile = data.profile||{};
    const sections = [
      [
        'Education',
        data.education || [],
        (item) => `${item.degree || ''} — ${item.institution || ''}`,
        (item) => `${item.field_of_study || ''}${item.start_date ? ` · ${formatDate(item.start_date)}` : ''}`,
      ],
      [
        'Work Experience',
        data.experience || [],
        (item) => `${item.position || ''} — ${item.company || ''}`,
        (item) => item.description || '',
      ],
      [
        'Skills',
        data.skills || [],
        (item) => item.skill_name || '',
        (item) => `Proficiency: ${item.proficiency_level || '—'}`,
      ],
      [
        'Projects',
        data.projects || [],
        (item) => item.title || '',
        (item) => `${item.description || ''}${item.technologies ? ` · ${item.technologies}` : ''}`,
      ],
      [
        'Certifications',
        data.certifications || [],
        (item) => item.name || '',
        (item) => item.issuer || '',
      ],
      [
        'Achievements',
        data.achievements || [],
        (item) => item.title || '',
        (item) => item.description || '',
      ],
      [
        'Languages',
        data.languages || [],
        (item) => item.language || '',
        (item) => item.proficiency_level || '',
      ],
    ];
    // Keep per-record text escaped; line breaks in the surrounding template only format the source markup.
    const sectionsHtml = sections
      .map(([title, items, headingText, subText]) => items.length
        ? `<section class="section"><h2>${title}</h2>${items.map((item) => `
            <div class="item">
              <b>${esc(headingText(item))}</b>
              <span>${esc(subText(item))}</span>
            </div>`).join('')}</section>`
        : '')
      .join('');

    return `<!doctype html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>${esc(profile.name || 'Student')} — Portfolio</title>
          <style>
            body{font:14px Arial,sans-serif;color:#2c3e50;line-height:1.55;padding:34px}
            .head{text-align:center;border-bottom:3px solid #3498db;padding-bottom:18px;margin-bottom:24px}
            .head h1{font-size:28px;color:#2585cf;margin:0}
            .subtitle{color:#7f8c8d}
            .profile{display:grid;grid-template-columns:1fr 1fr;gap:6px 20px;margin-top:12px;text-align:left}
            section{margin:0 0 22px;page-break-inside:avoid}
            h2{font-size:16px;color:#2585cf;border-bottom:2px solid #e6edf5;padding-bottom:4px;text-transform:uppercase}
            article{margin:0 0 12px;padding-left:12px;border-left:3px solid #e6edf5}
            .title{font-weight:bold;font-size:13px}
            .sub{color:#7f8c8d}
            .foot{text-align:center;border-top:1px solid #e6edf5;padding-top:15px;color:#95a5a6;font-size:10px}
            @media print{body{margin:0;max-width:none}}
          </style>
        </head>
        <body>
          <header class="head">
            <h1>${esc(profile.name || 'Student Portfolio')}</h1>
            <p class="muted">Student Portfolio · SmearView Vocational School</p>
            <div class="facts">
              <span><b>Student ID:</b> ${esc(profile.student_id || 'N/A')}</span>
              <span><b>Department:</b> ${esc(profile.department || 'N/A')}</span>
              <span><b>Year:</b> ${esc(profile.year || 'N/A')}</span>
              <span><b>Email:</b> ${esc(profile.email || 'N/A')}</span>
            </div>
            ${profile.bio ? `<p>${esc(profile.bio)}</p>` : ''}
          </header>
          ${sectionsHtml}
          <footer class="foot">Generated ${new Date().toLocaleDateString()} · Student Portfolio</footer>
          <script>window.addEventListener('load',()=>setTimeout(()=>window.print(),300));</script>
        </body>
      </html>`;
  }
  async function printPortfolio(data) {
    const child = window.open('', '_blank');
    if (!child) {
      toast('Allow pop-ups to generate the PDF.', true);
      return;
    }
    child.document.open();
    child.document.write(portfolioHtml(data));
    child.document.close();
    setTimeout(() => child.print(), 500);
    try {
      await request('api/portfolio_analytics.php?action=download', 'POST', {});
    } catch {}
  }
  async function shareAsText(data) {
    const p = data.profile || state.user || {};
    let text = `🎓 STUDENT PORTFOLIO\n\n👤 ${p.name || ''}\n🎓 ${p.student_id || ''} • ${p.department || 'N/A'}\n📅 Year: ${p.year || 'N/A'}\n`;
    if (p.bio) text += `\n📝 About:\n${p.bio}\n`;
    for (const [title, items, field] of [
      ['Skills', data.skills, 'skill_name'],
      ['Projects', data.projects, 'title'],
      ['Certifications', data.certifications, 'name'],
    ]) {
      if (items?.length) text += `\n${title}:\n${items.map((item) => ` • ${item[field]}`).join('\n')}\n`;
    }
    text += '\nGenerated by Student Portfolio Builder';
    try {
      if (navigator.share) {
        await navigator.share({ title: 'My Student Portfolio', text });
      } else {
        await navigator.clipboard.writeText(text);
        toast('Portfolio summary copied to clipboard');
      }
      try {
        await request('api/portfolio_analytics.php?action=share', 'POST', {});
      } catch {}
    } catch (error) {
      if (error.name !== 'AbortError') showError(error);
    }
  }

  async function loadStats() {
    const main = $('#main-content');
    main.innerHTML = '<div class="spinner"></div>';
    try {
      const d = await request('api/portfolio_analytics.php');
      main.innerHTML = `${heading('Portfolio analytics','See how people are engaging with your portfolio.',[['↻ Refresh','data-refresh']])}<div class="grid stats-grid">${[['👁️','Views',d.views],['⬇️','Downloads',d.downloads],['📤','Shares',d.shares],['❤️','Likes',d.likes],['⚡','Total engagement',d.total_engagement],['🏅','Portfolio rank',d.rank],['👥','Students',d.total_students]].map(([icon,label,value])=>`<div class="stat-card"><div class="stat-icon">${icon}</div><div><strong>${esc(value??0)}</strong><span>${label}</span></div></div>`).join('')}</div><div class="panel" style="margin-top:20px"><h3>Share your portfolio</h3><p class="muted">Let employers and partners discover your skills and work.</p><button class="btn btn-primary" data-share>↗ Share portfolio</button> <button class="btn btn-light" data-pdf>↓ Download portfolio PDF</button></div>`;
      $('[data-refresh]', main).addEventListener('click', loadStats);
      $('[data-share]', main).addEventListener('click', () => navigate('share'));
      $('[data-pdf]', main).addEventListener('click', downloadPortfolio);
    } catch (error) {
      showError(error);
      main.innerHTML = emptyHtml('Analytics unavailable', error.message);
    }
  }
  async function downloadPortfolio(){try{const response=await request('api/generate_pdf.php');const data=apiData(response);const profile=data.profile||{};const escapeHtml=value=>esc(value).replace(/\n/g,'<br>');
      const section=(title,rows,renderItem)=>rows?.length
        ? `<section><h2>${title}</h2>${rows.map(renderItem).join('')}</section>`
        : '';
      const educationHtml = section('Education', data.education, (item) => `
        <article>
          <div class="title">${esc(item.degree || '')}</div>
          <div class="sub">${esc(item.institution || '')}</div>
          <div>${formatDate(item.start_date)} – ${item.is_current ? 'Present' : formatDate(item.end_date)} ${item.grade ? ` · Grade: ${esc(item.grade)}` : ''}</div>
        </article>`);
      const experienceHtml = section('Work experience', data.experience, (item) => `
        <article>
          <div class="title">${esc(item.position || '')}</div>
          <div class="sub">${esc(item.company || '')}</div>
          <div>${formatDate(item.start_date)} – ${item.current ? 'Present' : formatDate(item.end_date)}</div>
          <p>${escapeHtml(item.description || '')}</p>
        </article>`);
      const skillsHtml = section('Skills', data.skills, (item) => `
        <article><span class="title">${esc(item.skill_name || '')}</span> · ${esc(item.proficiency_level || '')}</article>`);
      const projectsHtml = section('Projects', data.projects, (item) => `
        <article>
          <div class="title">${esc(item.title || '')}</div>
          <div>${esc(item.technologies || '')}</div>
          <p>${escapeHtml(item.description || '')}</p>
        </article>`);
      const certificationsHtml = section('Certifications', data.certifications, (item) => `
        <article>
          <div class="title">${esc(item.name || '')}</div>
          <div class="sub">${esc(item.issuer || '')}</div>
          <div>${formatDate(item.issue_date)} ${item.expiry_date ? ` · Expires ${formatDate(item.expiry_date)}` : ''}</div>
        </article>`);
      const achievementsHtml = section('Achievements', data.achievements, (item) => `
        <article>
          <div class="title">${esc(item.title || '')}</div>
          <div class="sub">${esc(item.issuer || '')}</div>
          <p>${escapeHtml(item.description || '')}</p>
        </article>`);
      const languagesHtml = section('Languages', data.languages, (item) => `
        <article><span class="title">${esc(item.language || '')}</span> · ${esc(item.proficiency_level || '')}</article>`);
      const aboutHtml = profile.bio
        ? `<section><h2>About me</h2><p>${escapeHtml(profile.bio)}</p></section>`
        : '';
      const html = `<!doctype html>
        <html>
          <head>
            <meta charset="utf-8">
            <title>${esc(profile.name || 'Student')} — Portfolio</title>
            <style>
              *{box-sizing:border-box}
              body{font:12px Arial,sans-serif;color:#2c3e50;line-height:1.55;padding:34px}
              .head{text-align:center;border-bottom:3px solid #3498db;padding-bottom:18px;margin-bottom:24px}
              .head h1{font-size:28px;color:#2585cf;margin:0}
              .subtitle{color:#7f8c8d}
              .profile{display:grid;grid-template-columns:1fr 1fr;gap:6px 20px;margin-top:12px;text-align:left}
              section{margin:0 0 22px;page-break-inside:avoid}
              h2{font-size:16px;color:#2585cf;border-bottom:2px solid #e6edf5;padding-bottom:4px;text-transform:uppercase}
              article{margin:0 0 12px;padding-left:12px;border-left:3px solid #e6edf5}
              .title{font-weight:bold;font-size:13px}
              .sub{color:#7f8c8d}
              .foot{text-align:center;border-top:1px solid #e6edf5;padding-top:15px;color:#95a5a6;font-size:10px}
            </style>
          </head>
          <body>
            <header class="head">
              <h1>${esc(profile.name || 'Student Portfolio')}</h1>
              <div class="subtitle">Student Portfolio · SmearView Vocational School</div>
              <div class="profile"><div><b>Student ID:</b> ${esc(profile.student_id || 'N/A')}</div><div><b>Department:</b> ${esc(profile.department || 'N/A')}</div><div><b>Year:</b> ${esc(profile.year || 'N/A')}</div><div><b>Email:</b> ${esc(profile.email || 'N/A')}</div></div>
            </header>
            ${aboutHtml}
            ${educationHtml}
            ${experienceHtml}
            ${skillsHtml}
            ${projectsHtml}
            ${certificationsHtml}
            ${achievementsHtml}
            ${languagesHtml}
            <footer class="foot">Generated ${new Date().toLocaleDateString()} · Student Portfolio Builder</footer>
          </body>
        </html>`;
      const blob = new Blob([html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const win = window.open(url, '_blank');
      if (!win) {
        const link = document.createElement('a');
        link.href = url;
        link.download = 'student-portfolio.html';
        link.click();
      }
      await request('api/portfolio_analytics.php?action=download', 'POST', {});
      toast('Portfolio is ready to print or save as PDF');
    } catch (error) {
      showError(error);
    }
  }
  // Job listings, applications, and application status actions.
  async function loadJobs(page) {
    const main = $('#main-content');
    main.innerHTML = '<div class="spinner"></div>';
    try {
      if (page === 'applications') {
        const rows = await request('api/job_applications.php');
        state.cache.applications = rows;
        renderApplications(rows);
        return;
      }
      if (page === 'jobDetail' && state.detailId) {
        const job = await request(`api/job_listings.php?id=${state.detailId}`);
        renderJobDetail(job);
        return;
      }
      const jobs = await request(`api/job_listings.php${state.filters.jobSearch ? `?search=${encodeURIComponent(state.filters.jobSearch)}` : ''}`);
      state.cache.jobs = jobs;
      renderJobs(jobs);
    } catch (error) {
      showError(error);
      main.innerHTML = emptyHtml('Career listings unavailable', error.message);
    }
  }
  function renderJobs(rows) {
    const main = $('#main-content');
    main.innerHTML = `${heading('Career opportunities','Discover roles and apprenticeships from our industry partners.',[['My applications','data-applications']])}<div class="list-toolbar"><input id="job-search" class="search-input" placeholder="Search jobs, skills or location…" value="${esc(state.filters.jobSearch||'')}"><span class="muted">${rows.length} opportunities</span></div>${rows.length?`<div class="item-list">${rows.map(job=>`<article class="item-card"><div><h3>${esc(job.title)}</h3><p>🏢 ${esc(job.partner_name||job.company_name||'Industry partner')} ${job.location?` · 📍 ${esc(job.location)}`:''}</p><p>${esc((job.description||'').slice(0,240))}${job.description?.length>240?'…':''}</p><div class="item-meta"><span class="badge">${esc(job.employment_type||'Opportunity')}</span>${job.salary_range?`<span class="badge">${esc(job.salary_range)}</span>`:''}${job.application_deadline?`<span class="badge warning">Apply by ${formatDate(job.application_deadline)}</span>`:''}</div></div><div class="item-actions">${job.status==='Pending'?`<button class="btn btn-danger" data-cancel-application="${esc(job.id)}">Cancel application</button>`:''}</div></article>`).join('')}</div>`:emptyHtml('No opportunities found','Try another search or check back later.')}`;
    $('[data-applications]', main).addEventListener('click', () => navigate('applications'));
    $('#job-search', main)?.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        state.filters.jobSearch = event.target.value;
        loadJobs('jobs');
      }
    });
    $$('[data-job]', main).forEach((button) => {
      button.addEventListener('click', () => navigate('jobDetail', button.dataset.job));
    });
  }
  function renderJobDetail(job) {
    const main = $('#main-content');
    main.innerHTML = `${heading('Opportunity details','Review the role and apply when you are ready.',[['← Back to jobs','data-back']])}<article class="panel"><h2 style="font:800 24px Manrope;margin:0">${esc(job.title)}</h2><p class="muted">${esc(job.partner_name||'Industry partner')} · ${esc(job.location||'Location not specified')}</p><div class="item-meta"><span class="badge">${esc(job.employment_type||'Opportunity')}</span>${job.salary_range?`<span class="badge">${esc(job.salary_range)}</span>`:''}</div><h3 class="section-title">About this role</h3><p style="line-height:1.8;white-space:pre-line">${esc(job.description||'Details are not available.')}</p>${job.requirements?`<h3 class="section-title">Requirements</h3><p style="line-height:1.8;white-space:pre-line">${esc(job.requirements)}</p>`:''}${job.application_deadline?`<p class="muted">Application deadline: ${formatDate(job.application_deadline)}</p>`:''}<div class="heading-actions"><button class="btn btn-primary" data-apply="${esc(job.id)}" ${job.has_applied?'disabled':''}>${job.has_applied?'Application submitted':'Apply for this opportunity'}</button></div></article>`;
    $('[data-back]', main).addEventListener('click', () => navigate('jobs'));
    $('[data-apply]', main)?.addEventListener('click', () => applyJob(job));
  }
  function applyJob(job) {
    showModal(`<div class="modal-head"><h2>Apply for ${esc(job.title)}</h2><button class="modal-close" type="button" data-close>✕</button></div><form id="apply-form"><div class="form-stack"><div class="field"><label>Cover letter</label><textarea name="cover_letter" placeholder="Tell the employer why you're a strong fit…"></textarea></div><div class="field"><label>Resume URL (optional)</label><input name="resume_url" type="url" placeholder="https://…"></div></div><div class="modal-footer"><button type="button" class="btn btn-outline" data-close>Cancel</button><button type="submit" class="btn btn-primary">Submit application</button></div></form>`);
    $('#apply-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const button = $('button[type="submit"]', form);
      const data = Object.fromEntries(new FormData(form).entries());
      data.job_listing_id = job.id;
      button.disabled = true;
      try {
        await request('api/job_applications.php', 'POST', data);
        closeModal();
        toast('Application submitted');
        navigate('jobs');
      } catch (error) {
        showError(error);
        button.disabled = false;
      }
    });
  }
  function renderApplications(rows) {
    const main = $('#main-content');
    main.innerHTML = `${heading('My applications','Follow your progress with employers.',[['Browse opportunities','data-jobs']])}${rows.length?`<div class="item-list">${rows.map(row=>`<article class="item-card"><div><h3>${esc(row.job_title||row.title||'Job application')}</h3><p>${esc(row.partner_name||'Industry partner')} ${row.location?` · ${esc(row.location)}`:''}</p><div class="item-meta"><span class="badge">${esc(row.status||'Pending')}</span><span class="badge">Applied ${formatDate(row.applied_at||row.created_at)}</span></div></div><div class="item-actions">${row.status==='Pending'?`<button class="btn btn-danger" data-cancel-application="${esc(row.id)}">Cancel application</button>`:''}</div></article>`).join('')}</div>`:emptyHtml('No applications yet','When you apply for an opportunity, it will appear here.','Browse opportunities','data-jobs')}`;
    $('[data-jobs]', main).addEventListener('click', () => navigate('jobs'));
    $$('[data-cancel-application]', main).forEach((button) => {
      button.addEventListener('click', async () => {
        if (!confirm('Cancel this application?')) return;
        try {
          await request(`api/job_applications.php?id=${button.dataset.cancelApplication}`, 'PUT', { status: 'Cancelled' });
          toast('Application cancelled');
          loadJobs('applications');
        } catch (error) {
          showError(error);
        }
      });
    });
    $$('[data-withdraw]', main).forEach((button) => {
      button.addEventListener('click', async () => {
        if (!confirm('Withdraw this application? This removes it from your history.')) return;
        try {
          await request(`api/job_applications.php?id=${button.dataset.withdraw}`, 'DELETE');
          toast('Application withdrawn');
          loadJobs('applications');
        } catch (error) {
          showError(error);
        }
      });
    });
  }

  // Equipment browsing and reservation management.
  async function loadEquipment(page) {
    const main = $('#main-content');
    main.innerHTML = '<div class="spinner"></div>';
    try {
      if (page === 'reservations') {
        const rows = await request('api/equipment_reservations.php');
        renderReservations(rows);
        return;
      }
      if (page === 'equipmentDetail' && state.detailId) {
        const item = await request(`api/equipment.php?id=${state.detailId}`);
        renderEquipmentDetail(item);
        return;
      }
      const rows = await request('api/equipment.php');
      state.cache.equipment = rows;
      renderEquipment(rows);
    } catch (error) {
      showError(error);
      main.innerHTML = emptyHtml('Equipment unavailable', error.message);
    }
  }
  function renderEquipment(rows) {
    const main = $('#main-content');
    main.innerHTML = `${heading('Campus equipment','Find tools and equipment available for your training.',[['My reservations','data-reservations']])}<div class="list-toolbar"><span class="muted">${rows.length} items available</span></div>${rows.length?`<div class="item-list">${rows.map(item=>`<article class="item-card"><div><h3>${esc(item.name)}</h3><p>${esc(item.trade_name||item.model||'Campus equipment')} · ${esc(item.location||'Campus')}</p><div class="item-meta"><span class="badge">${esc(item.condition||'Available')}</span><span class="badge">${Number(item.active_reservations||0)} active reservations</span></div></div><button class="btn btn-primary" data-equipment="${esc(item.id)}">View & reserve →</button></article>`).join('')}</div>`:emptyHtml('No equipment listed','Please check back later.')}`;
    $('[data-reservations]', main).addEventListener('click', () => navigate('reservations'));
    $$('[data-equipment]', main).forEach((button) => {
      button.addEventListener('click', () => navigate('equipmentDetail', button.dataset.equipment));
    });
  }
  function renderEquipmentDetail(item) {
    const main = $('#main-content');
    main.innerHTML = `${heading('Equipment details','Reserve campus resources for your training.',[['← All equipment','data-back']])}<section class="panel"><h2 style="font:800 24px Manrope;margin:0">${esc(item.name)}</h2><p class="muted">${esc(item.trade_name||'Campus resource')} · ${esc(item.location||'Campus')}</p><div class="profile-details">${[['Model',item.model],['Condition',item.condition],['Status',item.status],['Availability',item.is_active?'Available':'Unavailable']].map(([k,v])=>`<div class="detail-box"><span>${k}</span><strong>${esc(v||'Not specified')}</strong></div>`).join('')}</div><button class="btn btn-primary" style="margin-top:18px" data-book>Request reservation</button></section>`;
    $('[data-back]', main).addEventListener('click', () => navigate('equipment'));
    $('[data-book]', main).addEventListener('click', () => bookEquipment(item));
  }
  function bookEquipment(item) {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    tomorrow.setSeconds(0, 0);
    const twoHoursLater = new Date(tomorrow.getTime() + 2 * 60 * 60 * 1000);
    const toLocalInput = (date) => {
      const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
      return local.toISOString().slice(0, 16);
    };
    showModal(`<div class="modal-head"><h2>Reserve ${esc(item.name)}</h2><button class="modal-close" type="button" data-close>✕</button></div><form id="booking-form"><div class="form-stack"><div class="field"><label>Start date & time</label><input type="datetime-local" name="start_time" value="${toLocalInput(tomorrow)}" required></div><div class="field"><label>End date & time</label><input type="datetime-local" name="end_time" value="${toLocalInput(twoHoursLater)}" required></div><div class="field"><label>Purpose (optional)</label><textarea name="purpose" placeholder="What will you use this equipment for?"></textarea></div></div><div class="modal-footer"><button type="button" class="btn btn-outline" data-close>Cancel</button><button type="submit" class="btn btn-primary">Request booking</button></div></form>`);
    $('#booking-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const button = $('button[type="submit"]', form);
      const data = Object.fromEntries(new FormData(form).entries());
      if (new Date(data.start_time) >= new Date(data.end_time)) {
        toast('End time must be after start time.', true);
        return;
      }
      if (new Date(data.start_time) < new Date()) {
        toast('Start time cannot be in the past.', true);
        return;
      }
      data.equipment_id = item.id;
      for (const key of ['start_time', 'end_time']) {
        data[key] = data[key].replace('T', ' ') + ':00';
      }
      button.disabled = true;
      try {
        await request('api/equipment_reservations.php', 'POST', data);
        closeModal();
        toast('Reservation request sent');
        navigate('reservations');
      } catch (error) {
        showError(error);
        button.disabled = false;
      }
    });
  }
  function renderReservations(rows) {
    const main = $('#main-content');
    main.innerHTML = `${heading('My reservations','Track and manage your equipment booking requests.',[['Browse equipment','data-equipment']])}${rows.length?`<div class="item-list">${rows.map(r=>`<article class="item-card"><div><h3>${esc(r.equipment_name||r.name||'Equipment reservation')}</h3><p>${esc(r.purpose||'Reservation')} · ${formatDate(r.start_time)} – ${formatDate(r.end_time)}</p><span class="badge ${r.status==='Approved'?'success':r.status==='Pending'?'warning':''}">${esc(r.status||'Pending')}</span></div><div class="item-actions">${r.status==='Pending'?`<button class="btn btn-danger" data-cancel="${esc(r.id)}">Cancel</button>`:''}${['Pending','Cancelled'].includes(r.status)?`<button class="icon-btn" title="Delete" data-delete-res="${esc(r.id)}">⌫</button>`:''}</div></article>`).join('')}</div>`:emptyHtml('No reservations yet','Browse equipment and request a booking.','Browse equipment','data-equipment')}`;
    $('[data-equipment]', main).addEventListener('click', () => navigate('equipment'));
    $$('[data-cancel]', main).forEach((button) => {
      button.addEventListener('click', async () => {
        try {
          await request(`api/equipment_reservations.php?id=${button.dataset.cancel}`, 'PUT', { status: 'Cancelled' });
          toast('Reservation cancelled');
          loadEquipment('reservations');
        } catch (error) {
          showError(error);
        }
      });
    });
    $$('[data-delete-res]', main).forEach((button) => {
      button.addEventListener('click', async () => {
        if (!confirm('Delete reservation?')) return;
        try {
          await request(`api/equipment_reservations.php?id=${button.dataset.deleteRes}`, 'DELETE');
          loadEquipment('reservations');
        } catch (error) {
          showError(error);
        }
      });
    });
  }

  // Messaging inbox, directory, conversation, and send actions.
  async function loadMessages(page) {
    const main = $('#main-content');
    main.innerHTML = '<div class="spinner"></div>';
    try {
      if (page === 'chat' && state.detailId) {
        const rows = await request(`api/messages.php?action=thread&with=${encodeURIComponent(state.detailId)}`);
        renderChat(rows, state.detailId);
        return;
      }
      if (page === 'newMessage') {
        const users = await request('api/students.php?action=directory');
        renderNewMessage(users);
        return;
      }
      const [conversations, count] = await Promise.all([
        request('api/messages.php?action=conversations'),
        request('api/messages.php?action=unread_count').catch(() => ({ count: 0 })),
      ]);
      renderConversations(conversations, count);
    } catch (error) {
      showError(error);
      main.innerHTML = emptyHtml('Messages unavailable', error.message);
    }
  }
  function renderConversations(rows, count) {
    const main = $('#main-content');
    main.innerHTML = `${heading('Messages','Connect with students and industry partners.',[['＋ New message','data-new','btn-primary']])}<div class="item-list">${rows.length?rows.map(c=>{const contact=c.other_user||{};return `<button class="item-card" style="width:100%;text-align:left" data-chat="${esc(c.other_user_id||contact.id||c.user_id||c.id)}"><div>${img(contact.profile_image,'avatar',contact.name||'Student')}</div><div style="flex:1"><h3>${esc(contact.name||'Conversation')}</h3><p>${esc(c.last_message||'Start a conversation')}</p></div>${Number(c.unread_count)>0?`<span class="badge success">${esc(c.unread_count)} new</span>`:''}</button>`;}).join(''):emptyHtml('Your inbox is clear','Start a conversation with a student.','＋ New message','data-new')}</div>`;
    $('[data-new]', main)?.addEventListener('click', () => navigate('newMessage'));
    $$('[data-chat]', main).forEach((button) => {
      button.addEventListener('click', () => navigate('chat', button.dataset.chat));
    });
  }
  function renderNewMessage(users) {
    const main = $('#main-content');
    main.innerHTML = `${heading('New message','Choose someone from the student directory.',[['← Inbox','data-inbox']])}<div class="list-toolbar"><input id="directory-search" class="search-input" placeholder="Search students…"></div><div id="directory-list" class="item-list">${users.map(u=>`<button class="item-card" style="width:100%;text-align:left" data-user="${esc(u.id)}"><div>${img(u.profile_image,'avatar',u.name)}</div><div style="flex:1"><h3>${esc(u.name)}</h3><p>${esc(u.department||'Student')} · ${esc(u.student_id||'')}</p></div><span>Message →</span></button>`).join('')}</div>`;
    $('[data-inbox]', main).addEventListener('click', () => navigate('messages'));
    $$('[data-user]', main).forEach((button) => {
      button.addEventListener('click', () => navigate('chat', button.dataset.user));
    });
    $('#directory-search', main).addEventListener('input', (event) => {
      $$('[data-user]', main).forEach((button) => {
        button.style.display = button.textContent.toLowerCase().includes(event.target.value.toLowerCase()) ? 'flex' : 'none';
      });
    });
  }
  function renderChat(rows, otherId) {
    const main = $('#main-content');
    main.innerHTML = `${heading('Conversation','Messages are visible to you and the recipient.',[['← Inbox','data-inbox']])}<section class="panel chat-layout"><div class="chat-list"><h3>Chat</h3><p class="muted">Conversation</p></div><div class="chat-thread"><div id="thread-messages" class="chat-thread-list">${rows.map(m=>`<div class="chat-message ${String(m.sender_id)===String(userId())?'mine':''}">${esc(m.message||m.content||'')}<small style="display:block;opacity:.7;margin-top:5px">${formatDate(m.created_at)}</small></div>`).join('')}</div><form id="send-message" class="inline-form"><input class="search-input" name="message" placeholder="Write a message…" required><button class="btn btn-primary">Send</button></form></div></section>`;
    $('[data-inbox]', main).addEventListener('click', () => navigate('messages'));
    $('#send-message').addEventListener('submit', async (event) => {
      event.preventDefault();
      const message = new FormData(event.currentTarget).get('message');
      try {
        await request('api/messages.php', 'POST', { receiver_id: otherId, message });
        await loadMessages('chat');
      } catch (error) {
        showError(error);
      }
    });
    const thread = $('#thread-messages');
    thread.scrollTop = thread.scrollHeight;
  }

  // Administrator CRUD screens and record forms.
  async function loadAdminResource(key) {
    const cfg = adminConfig[key];
    const main = $('#main-content');
    main.innerHTML = '<div class="spinner"></div>';
    try {
      const rows = await request(cfg.endpoint);
      state.cache[key] = Array.isArray(rows) ? rows : [];
      renderAdminResource(key);
    } catch (error) {
      showError(error);
      main.innerHTML = emptyHtml(`Could not load ${cfg.title}`, error.message);
    }
  }
  function renderAdminResource(key, filter = '') {
    const cfg = adminConfig[key];
    const rows = state.cache[key] || [];
    const main = $('#main-content');
    const filtered = rows.filter((row) => JSON.stringify(row).toLowerCase().includes(filter.toLowerCase()));
    const columns = key === 'students'
      ? ['name', 'email', 'student_id', 'department', 'enrollment_status']
      : key === 'applicationsAdmin'
        ? ['student_name', 'job_title', 'partner_name', 'status']
        : key === 'reservationsAdmin'
          ? ['student_name', 'equipment_name', 'start_time', 'status']
          : key === 'verification'
            ? ['student_name', 'title', 'issuer', 'is_verified']
            : Object.keys(rows[0] || {}).filter((field) => !['id', 'updated_at', 'created_at'].includes(field)).slice(0, 5);
    const headerActions = key === 'verification'
      ? [['☷ Filters', 'data-create', 'btn-primary']]
      : (['applicationsAdmin', 'reservationsAdmin', 'students'].includes(key) ? [] : [['＋ Add new', 'data-create', 'btn-primary']]);
    const statusFilter = ['applicationsAdmin', 'reservationsAdmin'].includes(key)
      ? `<select id="admin-status-filter" class="search-input" style="max-width:180px"><option value="">All statuses</option>${(key==='applicationsAdmin'?['Pending','Reviewing','Shortlisted','Interview','Accepted','Rejected']:['Pending','Approved','Denied','Completed','Cancelled']).map(status=>`<option value="${status}" ${new URLSearchParams(cfg.endpoint.split('?')[1]||'').get('status')===status?'selected':''}>${status}</option>`).join('')}</select>`
      : '';
    main.innerHTML=`${heading(cfg.title,`Review and manage ${cfg.title.toLowerCase()}.`,headerActions)}<div class="list-toolbar"><span class="muted">${filtered.length} records</span>${statusFilter}<input id="admin-search" class="search-input" placeholder="Search ${cfg.title.toLowerCase()}…" value="${esc(filter)}"></div>${filtered.length?`<div class="table-wrap"><table class="data-table"><thead><tr>${columns.map(c=>`<th>${esc(c.replaceAll('_',' '))}</th>`).join('')}<th>Actions</th></tr></thead><tbody>${filtered.map(row=>`<tr>${columns.map(c=>`<td>${esc(row[c]??'—')}</td>`).join('')}<td><div class="table-actions"><button class="icon-btn" title="${key==='verification'?(row.is_verified==1?'Unverify':'Verify'):'Edit'}" data-admin-edit="${esc(row.id)}">${key==='verification'?(row.is_verified==1?'✓':'☐'):'✎'}</button><button class="icon-btn" title="Delete" data-admin-delete="${esc(row.id)}">⌫</button></div></td></tr>`).join('')}</tbody></table></div>`:emptyHtml(`No ${cfg.title.toLowerCase()} found`,rows.length?'Try another search.':'There are no records yet.',key==='verification'?'☷ Filters':key==='applicationsAdmin'||key==='reservationsAdmin'||key==='students'?'':'＋ Add new','data-create')}`;
    const create = $('[data-create]', main);
    create?.addEventListener('click', () => openAdminForm(key));
    $('#admin-status-filter', main)?.addEventListener('change', (event) => {
      const base = key === 'applicationsAdmin' ? 'index.php?path=admin-applications' : 'index.php?path=admin-reservations';
      cfg.endpoint = event.target.value ? `${base}&status=${encodeURIComponent(event.target.value)}` : base;
      loadAdminResource(key);
    });
    $('#admin-search', main)?.addEventListener('input', (event) => renderAdminResource(key, event.target.value));
    $$('[data-admin-edit]', main).forEach((button) => {
      button.addEventListener('click', () => openAdminForm(key, rows.find((row) => String(row.id) === button.dataset.adminEdit)));
    });
    $$('[data-admin-delete]', main).forEach((button) => {
      button.addEventListener('click', () => deleteAdminRecord(key, button.dataset.adminDelete));
    });
  }
  function openAdminForm(key,row=null){
    const cfg = adminConfig[key];
    if (key === 'verification') {
      if (row) {
        const next = !(row.is_verified == 1 || row.is_verified === true);
        request(`${cfg.endpoint}&id=${encodeURIComponent(row.id)}`, 'PUT', { is_verified: next ? 1 : 0 })
          .then(() => {
            toast(next ? 'Credential verified' : 'Verification removed');
            loadAdminResource(key);
          })
          .catch(showError);
        return;
      }
      showModal(`<div class="modal-head"><h2>Verification filters</h2><button class="modal-close" type="button" data-close>✕</button></div><form id="admin-record-form"><div class="field"><label>Credential type</label><select name="type"><option value="certification">Certification</option><option value="achievement">Achievement</option></select></div><div class="field"><label>Verified status</label><select name="verified"><option value="">All</option><option value="0">Needs review</option><option value="1">Verified</option></select></div><div class="modal-footer"><button class="btn btn-outline" type="button" data-close>Cancel</button><button class="btn btn-primary" type="submit">Apply filters</button></div></form>`);
      $('#admin-record-form').addEventListener('submit', (event) => {
        event.preventDefault();
        const values = Object.fromEntries(new FormData(event.currentTarget).entries());
        cfg.endpoint = `index.php?path=admin-verify&type=${encodeURIComponent(values.type)}${values.verified !== '' ? `&verified=${values.verified}` : ''}`;
        closeModal();
        loadAdminResource(key);
      });
      return;
    }
    if (key === 'students' && !row) {
      toast('Student accounts are created through student registration.', true);
      return;
    }
    if (['applicationsAdmin', 'reservationsAdmin'].includes(key) && !row) return;

    const isEdit = Boolean(row);
    const editableFields = cfg.fields.filter(([name]) => !(
      isEdit
      && ((key === 'jobsAdmin' && name === 'industry_partner_id') || (key === 'settings' && name === 'setting_key'))
    ));
    const fields = editableFields.map(([name, label, type = 'text', required = false, options = []]) => {
      let value = row?.[name] ?? '';
      if (type === 'date' && value) value = String(value).slice(0, 10);
      if (type === 'datetime-local' && value) value = String(value).replace(' ', 'T').slice(0, 16);
      if (type === 'checkbox') {
        return `<label class="field"><span><input type="checkbox" name="${name}" ${value==1||value===true?'checked':''}> ${esc(label)}</span></label>`;
      }
      const input = type === 'textarea'
        ? `<textarea name="${name}" ${required ? 'required' : ''}>${esc(value)}</textarea>`
        : type === 'select'
          ? `<select name="${name}" ${required ? 'required' : ''}><option value="">Choose…</option>${options.map(option => `<option value="${esc(option)}" ${String(value) === String(option) ? 'selected' : ''}>${esc(option)}</option>`).join('')}</select>`
          : `<input name="${name}" type="${type}" value="${esc(value)}" ${required ? 'required' : ''}>`;
      return `<div class="field ${type === 'textarea' ? 'full' : ''}"><label>${esc(label)}${required ? ' *' : ''}</label>${input}</div>`;
    }).join('');
    showModal(`<div class="modal-head"><h2>${isEdit ? 'Edit' : 'Add'} ${esc(cfg.title.replace(/s$/, ''))}</h2><button class="modal-close" type="button" data-close>✕</button></div><form id="admin-record-form"><div class="modal-form">${fields}</div><div class="modal-footer"><button type="button" class="btn btn-outline" data-close>Cancel</button><button type="submit" class="btn btn-primary">${isEdit ? 'Save changes' : 'Create'}</button></div></form>`);
    $('#admin-record-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const button = $('button[type="submit"]', form);
      if (!button) return;
      button.disabled = true;
      button.textContent = 'Updating…';
      const data = Object.fromEntries(new FormData(form).entries());
      for (const [name, , type] of cfg.fields) {
        if (type === 'checkbox') data[name] = form.elements[name].checked ? 1 : 0;
      }
      try {
        const endpoint = isEdit ? `${cfg.endpoint}&id=${encodeURIComponent(row.id)}` : cfg.endpoint;
        await request(endpoint, isEdit ? 'PUT' : 'POST', data);
        closeModal();
        toast(isEdit ? 'Changes saved' : 'Record created');
        loadAdminResource(key);
      } catch (error) {
        showError(error);
        button.disabled = false;
      }
    });
  }
  async function deleteAdminRecord(key, id) {
    if (!confirm('Delete this record?')) return;
    try {
      await request(`${adminConfig[key].endpoint}&id=${encodeURIComponent(id)}`, 'DELETE');
      toast('Record deleted');
      loadAdminResource(key);
    } catch (error) {
      showError(error);
    }
  }

  async function downloadPortfolio() {
    const child = window.open('', '_blank');
    if (!child) {
      toast('Allow pop-ups to generate the PDF.', true);
      return;
    }
    try {
      const response = await request('api/generate_pdf.php');
      const data = apiData(response);
      const profile = data.profile || {};
      const escapeHtml = (value) => esc(value).replace(/\n/g, '<br>');
      // Each section stays omitted for empty data, as in the original download template.
      const section = (title, rows, renderItem) => rows?.length
        ? `<section><h2>${title}</h2>${rows.map(renderItem).join('')}</section>`
        : '';
      const educationHtml = section('Education', data.education, (item) => `
        <article>
          <div class="title">${esc(item.degree || '')}</div>
          <div class="sub">${esc(item.institution || '')}</div>
          <div>${formatDate(item.start_date)} – ${item.is_current ? 'Present' : formatDate(item.end_date)} ${item.grade ? ` · Grade: ${esc(item.grade)}` : ''}</div>
        </article>`);
      const experienceHtml = section('Work experience', data.experience, (item) => `
        <article>
          <div class="title">${esc(item.position || '')}</div>
          <div class="sub">${esc(item.company || '')}</div>
          <div>${formatDate(item.start_date)} – ${item.current ? 'Present' : formatDate(item.end_date)}</div>
          <p>${escapeHtml(item.description || '')}</p>
        </article>`);
      const skillsHtml = section('Skills', data.skills, (item) => `
        <article><span class="title">${esc(item.skill_name || '')}</span> · ${esc(item.proficiency_level || '')}</article>`);
      const projectsHtml = section('Projects', data.projects, (item) => `
        <article>
          <div class="title">${esc(item.title || '')}</div>
          <div>${esc(item.technologies || '')}</div>
          <p>${escapeHtml(item.description || '')}</p>
        </article>`);
      const certificationsHtml = section('Certifications', data.certifications, (item) => `
        <article>
          <div class="title">${esc(item.name || '')}</div>
          <div class="sub">${esc(item.issuer || '')}</div>
          <div>${formatDate(item.issue_date)} ${item.expiry_date ? ` · Expires ${formatDate(item.expiry_date)}` : ''}</div>
        </article>`);
      const achievementsHtml = section('Achievements', data.achievements, (item) => `
        <article>
          <div class="title">${esc(item.title || '')}</div>
          <div class="sub">${esc(item.issuer || '')}</div>
          <p>${escapeHtml(item.description || '')}</p>
        </article>`);
      const languagesHtml = section('Languages', data.languages, (item) => `
        <article><span class="title">${esc(item.language || '')}</span> · ${esc(item.proficiency_level || '')}</article>`);
      const aboutHtml = profile.bio
        ? `<section><h2>About me</h2><p>${escapeHtml(profile.bio)}</p></section>`
        : '';
      const html = `<!doctype html>
        <html>
          <head>
            <meta charset="utf-8">
            <title>${esc(profile.name || 'Student')} — Portfolio</title>
            <style>
              *{box-sizing:border-box}
              body{font:12px Arial,sans-serif;color:#2c3e50;line-height:1.55;padding:34px}
              .head{text-align:center;border-bottom:3px solid #3498db;padding-bottom:18px;margin-bottom:24px}
              .head h1{font-size:28px;color:#2585cf;margin:0}
              .subtitle{color:#7f8c8d}
              .profile{display:grid;grid-template-columns:1fr 1fr;gap:6px 20px;margin-top:12px;text-align:left}
              section{margin:0 0 22px;page-break-inside:avoid}
              h2{font-size:16px;color:#2585cf;border-bottom:2px solid #e6edf5;padding-bottom:4px;text-transform:uppercase}
              article{margin:0 0 12px;padding-left:12px;border-left:3px solid #e6edf5}
              .title{font-weight:bold;font-size:13px}
              .sub{color:#7f8c8d}
              .foot{text-align:center;border-top:1px solid #e6edf5;padding-top:15px;color:#95a5a6;font-size:10px}
            </style>
          </head>
          <body>
            <header class="head">
              <h1>${esc(profile.name || 'Student Portfolio')}</h1>
              <div class="subtitle">Student Portfolio · SmearView Vocational School</div>
              <div class="profile"><div><b>Student ID:</b> ${esc(profile.student_id || 'N/A')}</div><div><b>Department:</b> ${esc(profile.department || 'N/A')}</div><div><b>Year:</b> ${esc(profile.year || 'N/A')}</div><div><b>Email:</b> ${esc(profile.email || 'N/A')}</div></div>
            </header>
            ${aboutHtml}
            ${educationHtml}
            ${experienceHtml}
            ${skillsHtml}
            ${projectsHtml}
            ${certificationsHtml}
            ${achievementsHtml}
            ${languagesHtml}
            <footer class="foot">Generated ${new Date().toLocaleDateString()} · Student Portfolio Builder</footer>
          </body>
        </html>`;
      const blob = new Blob([html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const win = window.open(url, '_blank');
      if (!win) {
        const link = document.createElement('a');
        link.href = url;
        link.download = 'student-portfolio.html';
        link.click();
      }
      await request('api/portfolio_analytics.php?action=download', 'POST', {});
      toast('Portfolio is ready to print or save as PDF');
    } catch (error) {
      showError(error);
    }
  }
  // Logout and application startup listeners.
  async function logout() {
    try {
      await request('api/auth.php?action=logout', 'POST', {});
    } catch {}
    clearSession();
    state.page = 'login';
    renderAuth('login');
    toast('You are signed out.');
  }
  window.addEventListener('hashchange', () => {
    const page = location.hash.replace(/^#\/?/, '').split('/')[0];
    if (page && page !== state.page && state.user) {
      if (page === 'login') {
        logout();
      } else if (
        page === 'home'
        || resourceConfig[page]
        || adminConfig[page]
        || ['profile', 'jobs', 'applications', 'equipment', 'reservations', 'messages', 'stats', 'share', 'adminDashboard'].includes(page)
      ) {
        navigate(page);
      }
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeModal();
  });
  render();
})();