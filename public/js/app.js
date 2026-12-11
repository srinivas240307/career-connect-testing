// Shared CareerConnect Frontend Utilities

const API_BASE = '/api';

// Initialize theme immediately
(function initTheme() {
  const saved = localStorage.getItem('cc_theme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);
})();

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('cc_theme', next);
  const btn = document.getElementById('themeToggleBtn');
  if (btn) btn.textContent = next === 'dark' ? '☀️ Light' : '🌙 Dark';
}

function getToken() {
  return localStorage.getItem('cc_token');
}

function getUser() {
  const raw = localStorage.getItem('cc_user');
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setAuth(token, user) {
  localStorage.setItem('cc_token', token);
  localStorage.setItem('cc_user', JSON.stringify(user));
}

function logout() {
  localStorage.removeItem('cc_token');
  localStorage.removeItem('cc_user');
  window.location.href = '/index.html';
}

async function apiFetch(endpoint, options = {}) {
  const token = getToken();
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Request failed');
  }
  return data;
}

function showToast(message, type = 'info') {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

// Render shared Navigation Bar
function renderNavbar(activePage = '') {
  const user = getUser();
  const nav = document.getElementById('navbar');
  if (!nav) return;

  const dashboardUrl = user?.role === 'recruiter' ? '/recruiter-dashboard.html' : '/seeker-dashboard.html';

  nav.innerHTML = `
    <div class="container nav-inner">
      <a href="/index.html" class="logo">
        <span class="logo-icon">C</span>
        <span>CareerConnect</span>
      </a>
      <ul class="nav-links" id="navLinks">
        <li><a href="/index.html" class="${activePage === 'home' ? 'active' : ''}">Home</a></li>
        <li><a href="/jobs.html" class="${activePage === 'jobs' ? 'active' : ''}">Browse Jobs</a></li>
        ${user ? `<li><a href="${dashboardUrl}" class="${activePage === 'dashboard' ? 'active' : ''}">Dashboard</a></li>` : ''}
      </ul>
      <div class="nav-actions">
        <button id="themeToggleBtn" onclick="toggleTheme()" class="btn btn-ghost btn-sm" title="Toggle Dark/Light Mode">
          ${(document.documentElement.getAttribute('data-theme') === 'dark') ? '☀️ Light' : '🌙 Dark'}
        </button>
        ${user ? `
          <span style="font-size:0.9rem;color:var(--text-muted);">Hi, <strong>${escapeHtml(user.name.split(' ')[0])}</strong></span>
          <a href="${dashboardUrl}" class="btn btn-outline btn-sm">Dashboard</a>
          <button onclick="logout()" class="btn btn-ghost btn-sm">Logout</button>
        ` : `
          <a href="/login.html" class="btn btn-outline btn-sm">Login</a>
          <a href="/login.html?tab=register" class="btn btn-primary btn-sm">Sign Up</a>
        `}
      </div>
      <button class="mobile-menu-btn" onclick="document.getElementById('navLinks').classList.toggle('open')">☰</button>
    </div>
  `;
}

// Render shared Footer
function renderFooter() {
  const footer = document.getElementById('footer');
  if (!footer) return;

  footer.innerHTML = `
    <div class="container">
      <div class="footer-grid">
        <div>
          <div class="logo" style="color:#fff;margin-bottom:12px;">
            <span class="logo-icon">C</span>
            <span>CareerConnect</span>
          </div>
          <p style="font-size:0.9rem;max-width:300px;">
            Connecting talented professionals with top companies worldwide. Find your dream job or hire your next great team member.
          </p>
        </div>
        <div>
          <h4>For Job Seekers</h4>
          <ul>
            <li><a href="/jobs.html">Browse Jobs</a></li>
            <li><a href="/seeker-dashboard.html">Seeker Dashboard</a></li>
            <li><a href="/login.html?tab=register">Create Account</a></li>
          </ul>
        </div>
        <div>
          <h4>For Recruiters</h4>
          <ul>
            <li><a href="/recruiter-dashboard.html">Post a Job</a></li>
            <li><a href="/recruiter-dashboard.html">Manage Applicants</a></li>
            <li><a href="/login.html?tab=register">Recruiter Sign Up</a></li>
          </ul>
        </div>
        <div>
          <h4>Contact Us</h4>
          <ul>
            <li>support@careerconnect.com</li>
            <li>+1 (800) 555-0199</li>
            <li>San Francisco, CA</li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        &copy; ${new Date().getFullYear()} CareerConnect. All rights reserved.
      </div>
    </div>
  `;
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Reusable Job Card HTML
function createJobCardHTML(job, isSaved = false) {
  return `
    <div class="card job-card">
      <div>
        <div class="job-card-header">
          <div style="display:flex;gap:12px;align-items:center;">
            <div class="company-badge">${escapeHtml(job.companyLogo || job.company.charAt(0))}</div>
            <div>
              <a href="/job-details.html?id=${job.id}" class="job-title">${escapeHtml(job.title)}</a>
              <div class="job-company">${escapeHtml(job.company)}</div>
            </div>
          </div>
          <button class="btn btn-ghost btn-sm" onclick="toggleSaveJob('${job.id}', this)" title="Save Job">
            ${isSaved ? '★ Saved' : '☆ Save'}
          </button>
        </div>
        <div class="job-meta" style="margin-top:14px;">
          <span class="tag">${escapeHtml(job.type)}</span>
          <span class="tag tag-grey">${escapeHtml(job.experience)}</span>
          <span class="tag tag-grey">📍 ${escapeHtml(job.location)}</span>
        </div>
      </div>
      <div class="job-card-footer">
        <span class="salary-text">${escapeHtml(job.salary)}</span>
        <div style="display:flex;gap:8px;">
          <a href="/job-details.html?id=${job.id}" class="btn btn-outline btn-sm">Details</a>
          <button onclick="quickApply('${job.id}')" class="btn btn-primary btn-sm">Apply Now</button>
        </div>
      </div>
    </div>
  `;
}

async function toggleSaveJob(jobId, btn) {
  const user = getUser();
  if (!user) {
    showToast('Please log in as a Job Seeker to save jobs.', 'error');
    setTimeout(() => (window.location.href = '/login.html'), 1000);
    return;
  }
  if (user.role !== 'seeker') {
    showToast('Only Job Seekers can save jobs.', 'error');
    return;
  }
  try {
    const res = await apiFetch(`/applications/save/${jobId}`, { method: 'POST' });
    btn.textContent = res.saved ? '★ Saved' : '☆ Save';
    showToast(res.saved ? 'Job saved to your dashboard!' : 'Removed from saved jobs.', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function quickApply(jobId) {
  const user = getUser();
  if (!user) {
    showToast('Please log in as a Job Seeker to apply.', 'error');
    setTimeout(() => (window.location.href = '/login.html'), 1000);
    return;
  }
  if (user.role !== 'seeker') {
    showToast('Recruiters cannot apply to jobs.', 'error');
    return;
  }
  try {
    await apiFetch(`/applications/apply/${jobId}`, {
      method: 'POST',
      body: JSON.stringify({ coverNote: 'Applied via CareerConnect' })
    });
    showToast('Application submitted successfully!', 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
}
