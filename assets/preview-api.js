/**
 * OmniIntell preview API shim.
 *
 * GitHub Pages can only serve static files, so the original PHP API is not
 * available there. This shim intercepts the handful of /api/portfolio calls the
 * React app makes and stores the result in localStorage instead.
 *
 * It makes the admin panel fully usable in the preview, but it is NOT a
 * security boundary: everything runs in the visitor's browser. The real
 * deployment must keep using a server-side backend.
 *
 * Default preview admin password: omnintell-preview
 * (override with localStorage.setItem('om_preview_admin_password', '...'))
 */
(function () {
  'use strict';

  var DB_KEY = 'om_preview_db_v1';
  var TOKEN_KEY = 'om_preview_token';
  var PWD_KEY = 'om_preview_admin_password';
  var INQUIRY_KEY = 'om_preview_inquiries_v1';
  var DEFAULT_PASSWORD = 'omnintell-preview';
  var MAX_UPLOAD_BYTES = 800 * 1024;

  var SEED = {
  "userName": "Omkareshwar Sinha",
  "userTagline": "CEO & Founder — Omnintell Technologies · CEO & Founder — Omnintell Labs · AI Architect & Systems Engineer",
  "userBio": "CEO & Founder of Omnintell Technologies and Omnintell Labs based in Chhattisgarh, India. 10th Grade Innovator from Mothers Pride School (MPS) Khamariya. Full stack developer, ethical hacker, and AI architect building intelligent technology for the real world — creator of Jarvis AI, Om AI, and Aegisv18 Elite.",
  "location": "Khamariya, Chhattisgarh, India",
  "skills": [
    {
      "id": 1,
      "name": "AI Architecture & LLM Systems",
      "level": 98,
      "category": "Intelligence"
    },
    {
      "id": 2,
      "name": "Defensive Cybersecurity & Hardening",
      "level": 95,
      "category": "Security"
    },
    {
      "id": 3,
      "name": "Interactive 3D & WebGL Shaders",
      "level": 94,
      "category": "3D & Motion"
    },
    {
      "id": 4,
      "name": "Autonomous Edge R&D Systems",
      "level": 96,
      "category": "Engineering"
    },
    {
      "id": 5,
      "name": "Enterprise Full-Stack Cloud Meshes",
      "level": 93,
      "category": "Engineering"
    },
    {
      "id": 6,
      "name": "Quantum Cognitive Heuristics",
      "level": 91,
      "category": "Intelligence"
    }
  ],
  "certificates": [
    {
      "id": 1,
      "title": "AI & Deep Learning Architecture",
      "issuer": "Omnintell Labs / Advanced Research Program",
      "date": "2024"
    },
    {
      "id": 2,
      "title": "Ethical Hacking & Web Penetration Testing",
      "issuer": "Cyber Defense Initiative · MPS Khamariya",
      "date": "2024"
    },
    {
      "id": 3,
      "title": "Advanced 3D Modeling & Cinematic Animation",
      "issuer": "Global Motion & 3D Creators Guild",
      "date": "2023"
    },
    {
      "id": 4,
      "title": "Full-Stack Enterprise Systems & Cloud Deployment",
      "issuer": "Omnintell Technologies Technical Division",
      "date": "2023"
    }
  ],
  "projects": []
};

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function loadDB() {
    try {
      var raw = localStorage.getItem(DB_KEY);
      if (!raw) return clone(SEED);
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : clone(SEED);
    } catch (err) {
      return clone(SEED);
    }
  }

  function saveDB(db) {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  }

  function json(body, status) {
    return new Response(JSON.stringify(body), {
      status: status || 200,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  }

  function safeLink(value) {
    if (typeof value !== 'string') return '';
    var trimmed = value.trim();
    if (!trimmed) return '';
    if (/^(https?:\/\/|mailto:|tel:|#|\/)/i.test(trimmed)) return trimmed;
    return '';
  }

  function readFile(file) {
    if (!file || typeof file !== 'object' || typeof file.size !== 'number') {
      return Promise.resolve(null);
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return Promise.reject(new Error('File too large for preview storage (max 800 KB).'));
    }
    if (file.type && !/^image\//.test(file.type)) {
      return Promise.reject(new Error('Only image uploads are supported in the preview.'));
    }
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result || '')); };
      reader.onerror = function () { reject(new Error('Could not read the uploaded file.')); };
      reader.readAsDataURL(file);
    });
  }

  function tokenIsValid(token) {
    try {
      return !!token && token === localStorage.getItem(TOKEN_KEY);
    } catch (err) {
      return false;
    }
  }

  function randomToken() {
    var bytes = new Uint8Array(24);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (var i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    return Array.prototype.map.call(bytes, function (b) {
      return ('0' + b.toString(16)).slice(-2);
    }).join('');
  }

  function listAdd(db, key, item) {
    if (!Array.isArray(db[key])) db[key] = [];
    item.id = item.id || Date.now();
    db[key].push(item);
    return item.id;
  }

  function listEdit(db, key, item) {
    if (!Array.isArray(db[key])) db[key] = [];
    var id = String(item.id);
    db[key] = db[key].map(function (entry) {
      return String(entry.id) === id ? Object.assign({}, entry, item) : entry;
    });
  }

  function listDelete(db, key, id) {
    if (!Array.isArray(db[key])) db[key] = [];
    db[key] = db[key].filter(function (entry) {
      return String(entry.id) !== String(id);
    });
  }

  function fields(form) {
    var out = {};
    form.forEach(function (value, key) {
      if (key === 'action' || key === 'token') return;
      if (typeof value === 'string') out[key] = value;
    });
    return out;
  }

  async function handleAction(action, form, db) {
    var data = fields(form);

    if (action === 'save_theme') {
      try { db.themeConfig = JSON.parse(data.themeConfig || '{}'); } catch (err) { db.themeConfig = {}; }
    } else if (action === 'save_hero') {
      db.hero = data;
    } else if (action === 'save_about') {
      db.about = data;
    } else if (action === 'save_seo') {
      db.seo = data;
    } else if (action === 'save_global') {
      db.siteSettings = data;
      if (data.location) db.location = data.location;
      if (data.institutionLocation) db.institutionLocation = data.institutionLocation;
    } else if (action === 'save_services') {
      try { db.services = JSON.parse(data.services || '[]'); } catch (err) { db.services = []; }
    } else if (action === 'delete_service') {
      listDelete(db, 'services', data.id);
    } else if (action === 'add_contact') {
      listAdd(db, 'contacts', { platform: data.platform, label: data.label, url: safeLink(data.url), isPrimary: data.isPrimary === 'true' });
    } else if (action === 'edit_contact') {
      listEdit(db, 'contacts', { id: data.id, platform: data.platform, label: data.label, url: safeLink(data.url), isPrimary: data.isPrimary === 'true' });
    } else if (action === 'delete_contact') {
      listDelete(db, 'contacts', data.id);
    } else if (action === 'add_milestone' || action === 'edit_milestone') {
      var milestone = {
        id: data.id,
        year: data.year,
        period: data.period,
        title: data.title,
        subtitle: data.subtitle,
        description: data.description,
        highlights: data.highlights,
        tag: data.tag
      };
      if (action === 'add_milestone') listAdd(db, 'milestones', milestone);
      else listEdit(db, 'milestones', milestone);
    } else if (action === 'delete_milestone') {
      listDelete(db, 'milestones', data.id);
    } else if (action === 'add_skill' || action === 'edit_skill') {
      var skill = {
        id: data.id,
        name: data.name,
        category: data.category,
        description: data.description,
        technologies: data.technologies
      };
      if (action === 'add_skill') listAdd(db, 'skills', skill);
      else listEdit(db, 'skills', skill);
    } else if (action === 'delete_skill') {
      listDelete(db, 'skills', data.id);
    } else if (action === 'add_project' || action === 'edit_project') {
      var project = {
        id: data.id,
        title: data.title,
        category: data.category,
        shortDescription: data.shortDescription,
        description: data.description,
        url: safeLink(data.url),
        sourceUrl: safeLink(data.sourceUrl),
        tags: data.tags,
        technologies: data.technologies
      };
      if (data.image) project.image = data.image;
      if (data.file) project.file = data.file;
      if (action === 'add_project') listAdd(db, 'projects', project);
      else listEdit(db, 'projects', project);
    } else if (action === 'delete_project') {
      listDelete(db, 'projects', data.id);
    } else if (action === 'add_certificate' || action === 'edit_certificate') {
      var certificate = {
        id: data.id,
        title: data.title,
        issuer: data.issuer,
        date: data.date,
        credentialId: data.credentialId,
        credentialUrl: safeLink(data.credentialUrl),
        description: data.description
      };
      if (data.image) certificate.image = data.image;
      if (action === 'add_certificate') listAdd(db, 'certificates', certificate);
      else listEdit(db, 'certificates', certificate);
    } else if (action === 'delete_certificate') {
      listDelete(db, 'certificates', data.id);
    } else {
      throw new Error('Unsupported action in preview: ' + action);
    }
  }

  var originalFetch = window.fetch.bind(window);

  window.fetch = async function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var parsed;
    try { parsed = new URL(url, window.location.href); } catch (err) { parsed = null; }

    var isApi = parsed && (parsed.pathname === '/api/portfolio' ||
      parsed.pathname === '/index.php' ||
      parsed.pathname.slice(-14) === '/api/portfolio' ||
      parsed.pathname.slice(-10) === '/index.php');

    if (!isApi) return originalFetch(input, init);

    var action = parsed.searchParams.get('action');
    var method = ((init && init.method) || 'GET').toUpperCase();

    if (method === 'GET') {
      if (action === 'get_all') return json(loadDB());
      if (action === 'check_auth') {
        return json({ auth: tokenIsValid(parsed.searchParams.get('token')) });
      }
      return json({ error: 'Unknown preview action.' }, 404);
    }

    var form = init && init.body;
    if (form instanceof FormData) {
      action = form.get('action') || action;
    }

    if (action === 'login') {
      var expected = localStorage.getItem(PWD_KEY) || DEFAULT_PASSWORD;
      if (form.get('password') === expected) {
        var token = randomToken();
        localStorage.setItem(TOKEN_KEY, token);
        return json({ success: true, token: token });
      }
      return json({ success: false, error: 'Authentication failed. Invalid password.' }, 401);
    }

    if (action === 'submit_contact') {
      var inquiry = {};
      try { inquiry = JSON.parse((init && init.body) || '{}'); } catch (err) { inquiry = {}; }
      var all = [];
      try { all = JSON.parse(localStorage.getItem(INQUIRY_KEY) || '[]'); } catch (err) { all = []; }
      all.push({ name: inquiry.name || '', email: inquiry.email || '', message: inquiry.message || '', at: new Date().toISOString() });
      localStorage.setItem(INQUIRY_KEY, JSON.stringify(all));
      return json({ success: true });
    }

    if (!(form instanceof FormData) || !tokenIsValid(form.get('token'))) {
      return json({ success: false, error: 'Unauthorized.' }, 401);
    }

    if (action === 'logout') {
      localStorage.removeItem(TOKEN_KEY);
      return json({ success: true });
    }

    var db = loadDB();
    try {
      // Uploads first: File entries are converted to data URLs.
      var files = [];
      form.forEach(function (value, key) {
        if (value && typeof value === 'object' && typeof value.size === 'number') files.push([key, value]);
      });
      for (var i = 0; i < files.length; i++) {
        var dataUrl = await readFile(files[i][1]);
        if (dataUrl) form.set(files[i][0], dataUrl);
      }
      await handleAction(action, form, db);
      saveDB(db);
      return json({ success: true });
    } catch (err) {
      var message = err && err.message ? err.message : 'Preview storage error.';
      if (err && err.name === 'QuotaExceededError') message = 'Preview storage is full. Clear site data and retry.';
      return json({ success: false, error: message }, 500);
    }
  };

  // Small convenience: expose the stored inquiries for the founder.
  window.omPreviewInquiries = function () {
    try { return JSON.parse(localStorage.getItem(INQUIRY_KEY) || '[]'); } catch (err) { return []; }
  };
  window.omPreviewReset = function () {
    localStorage.removeItem(DB_KEY);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(INQUIRY_KEY);
    window.location.reload();
  };

  console.info(
    '%cOmniIntell preview backend',
    'color:#00f0ff;font-weight:bold',
    '- GitHub Pages is static, so admin edits are stored in this browser only.\n' +
    'Admin: open ?admin or press Ctrl+Shift+A. Default password: ' + DEFAULT_PASSWORD
  );
})();
