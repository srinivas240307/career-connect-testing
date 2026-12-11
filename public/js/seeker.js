document.addEventListener('DOMContentLoaded', () => {
  const user = getUser();
  if (!user || user.role !== 'seeker') {
    window.location.href = '/login.html';
    return;
  }

  renderNavbar('dashboard');
  renderFooter();
  loadSeekerDashboard();

  document.getElementById('resumeForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fileInput = document.getElementById('resumeFile');
    if (!fileInput.files[0]) return;
    const formData = new FormData();
    formData.append('resume', fileInput.files[0]);

    try {
      const res = await apiFetch('/auth/resume', { method: 'POST', body: formData });
      setAuth(getToken(), res.user);
      showToast('Resume uploaded successfully!', 'success');
      updateResumeUI(res.user);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('seekerProfileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      name: document.getElementById('profName').value.trim(),
      title: document.getElementById('profTitle').value.trim(),
      location: document.getElementById('profLocation').value.trim(),
      experience: document.getElementById('profExperience').value.trim(),
      skills: document.getElementById('profSkills').value.split(',').map(s => s.trim()).filter(Boolean),
      bio: document.getElementById('profBio').value.trim()
    };

    try {
      const res = await apiFetch('/auth/profile', { method: 'PUT', body: JSON.stringify(payload) });
      setAuth(getToken(), res.user);
      showToast('Profile updated!', 'success');
      document.getElementById('seekerName').textContent = res.user.name;
      document.getElementById('seekerTitle').textContent = res.user.title || 'Job Seeker';
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
});

function showSeekerSection(name, btn) {
  ['applied', 'saved', 'resume', 'profile'].forEach(s => {
    document.getElementById(`sec-${s}`).style.display = s === name ? 'block' : 'none';
  });
  document.querySelectorAll('.sidebar-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
}

async function loadSeekerDashboard() {
  try {
    const [{ user }, appsRes, savedRes] = await Promise.all([
      apiFetch('/auth/profile'),
      apiFetch('/applications/my'),
      apiFetch('/applications/saved')
    ]);

    document.getElementById('seekerAvatar').textContent = user.name.charAt(0).toUpperCase();
    document.getElementById('seekerName').textContent = user.name;
    document.getElementById('seekerTitle').textContent = user.title || 'Job Seeker';

    // Fill profile form
    document.getElementById('profName').value = user.name || '';
    document.getElementById('profTitle').value = user.title || '';
    document.getElementById('profLocation').value = user.location || '';
    document.getElementById('profExperience').value = user.experience || '';
    document.getElementById('profSkills').value = (user.skills || []).join(', ');
    document.getElementById('profBio').value = user.bio || '';
    updateResumeUI(user);

    // Applied jobs
    const tbody = document.getElementById('appliedJobsBody');
    if (appsRes.applications.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:24px;">You haven't applied to any jobs yet. <a href="/jobs.html" style="color:var(--primary);">Browse Jobs</a></td></tr>`;
    } else {
      tbody.innerHTML = appsRes.applications.map(a => `
        <tr>
          <td><strong>${escapeHtml(a.job?.title || 'Job Removed')}</strong></td>
          <td>${escapeHtml(a.job?.company || '-')}</td>
          <td>${escapeHtml(a.job?.location || '-')}</td>
          <td><span class="status-badge status-${escapeHtml(a.status)}">${escapeHtml(a.status)}</span></td>
          <td>${a.job ? `<a href="/job-details.html?id=${a.job.id}" class="btn btn-outline btn-sm">View</a>` : '-'}</td>
        </tr>
      `).join('');
    }

    // Saved jobs
    const savedGrid = document.getElementById('savedJobsGrid');
    if (savedRes.jobs.length === 0) {
      savedGrid.innerHTML = `<p style="color:var(--text-muted);">No saved jobs yet.</p>`;
    } else {
      savedGrid.innerHTML = savedRes.jobs.map(j => createJobCardHTML(j, true)).join('');
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function updateResumeUI(user) {
  const box = document.getElementById('currentResumeBox');
  if (user.resumeUrl) {
    box.innerHTML = `Current Resume: <strong>${escapeHtml(user.resumeName || 'Resume')}</strong> — <a href="${user.resumeUrl}" target="_blank" style="color:var(--primary);font-weight:600;">Download / View</a>`;
  } else {
    box.textContent = 'No resume uploaded yet.';
  }
}
