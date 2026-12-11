let recruiterJobs = [];

document.addEventListener('DOMContentLoaded', () => {
  const user = getUser();
  if (!user || user.role !== 'recruiter') {
    window.location.href = '/login.html';
    return;
  }

  renderNavbar('dashboard');
  renderFooter();
  loadRecruiterDashboard();

  document.getElementById('postJobForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const editId = document.getElementById('editJobId').value;
    const payload = {
      title: document.getElementById('jobTitle').value.trim(),
      company: document.getElementById('jobCompany').value.trim(),
      location: document.getElementById('jobLocation').value.trim(),
      category: document.getElementById('jobCategory').value,
      type: document.getElementById('jobType').value,
      experience: document.getElementById('jobExperience').value.trim(),
      salary: document.getElementById('jobSalary').value.trim(),
      skills: document.getElementById('jobSkills').value.split(',').map(s => s.trim()).filter(Boolean),
      description: document.getElementById('jobDescription').value.trim()
    };

    try {
      if (editId) {
        await apiFetch(`/jobs/${editId}`, { method: 'PUT', body: JSON.stringify(payload) });
        showToast('Job updated successfully!', 'success');
      } else {
        await apiFetch('/jobs', { method: 'POST', body: JSON.stringify(payload) });
        showToast('Job published successfully!', 'success');
      }
      resetJobForm();
      await loadRecruiterDashboard();
      showRecruiterSection('jobs', document.querySelectorAll('.sidebar-btn')[0]);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.getElementById('recProfileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      name: document.getElementById('rProfName').value.trim(),
      companyName: document.getElementById('rProfCompany').value.trim(),
      companyIndustry: document.getElementById('rProfIndustry').value.trim(),
      location: document.getElementById('rProfLocation').value.trim(),
      companyDescription: document.getElementById('rProfDesc').value.trim()
    };
    try {
      const res = await apiFetch('/auth/profile', { method: 'PUT', body: JSON.stringify(payload) });
      setAuth(getToken(), res.user);
      showToast('Company profile updated!', 'success');
      document.getElementById('recName').textContent = res.user.name;
      document.getElementById('recCompany').textContent = res.user.companyName || 'Recruiter';
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
});

function showRecruiterSection(name, btn) {
  ['jobs', 'post', 'applicants', 'profile'].forEach(s => {
    document.getElementById(`rec-${s}`).style.display = s === name ? 'block' : 'none';
  });
  document.querySelectorAll('.sidebar-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
}

async function loadRecruiterDashboard() {
  try {
    const [{ user }, jobsRes, appsRes] = await Promise.all([
      apiFetch('/auth/profile'),
      apiFetch('/jobs/recruiter/my-jobs'),
      apiFetch('/applications/recruiter')
    ]);

    recruiterJobs = jobsRes.jobs;
    document.getElementById('recAvatar').textContent = (user.companyName || user.name).charAt(0).toUpperCase();
    document.getElementById('recName').textContent = user.name;
    document.getElementById('recCompany').textContent = user.companyName || 'Recruiter';
    document.getElementById('jobCompany').value = user.companyName || '';

    // Profile form
    document.getElementById('rProfName').value = user.name || '';
    document.getElementById('rProfCompany').value = user.companyName || '';
    document.getElementById('rProfIndustry').value = user.companyIndustry || '';
    document.getElementById('rProfLocation').value = user.location || '';
    document.getElementById('rProfDesc').value = user.companyDescription || '';

    // Posted Jobs Table
    const jobsBody = document.getElementById('recJobsBody');
    if (recruiterJobs.length === 0) {
      jobsBody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:24px;">No jobs posted yet.</td></tr>`;
    } else {
      jobsBody.innerHTML = recruiterJobs.map(j => `
        <tr>
          <td><strong>${escapeHtml(j.title)}</strong></td>
          <td><span class="tag">${escapeHtml(j.type)}</span></td>
          <td>${escapeHtml(j.location)}</td>
          <td>${j.applicantCount || 0}</td>
          <td style="display:flex;gap:8px;">
            <button class="btn btn-outline btn-sm" onclick="editJob('${j.id}')">Edit</button>
            <button class="btn btn-danger btn-sm" onclick="deleteJob('${j.id}')">Delete</button>
          </td>
        </tr>
      `).join('');
    }

    // Applicants Table
    const appsBody = document.getElementById('applicantsBody');
    if (appsRes.applications.length === 0) {
      appsBody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:24px;">No applicants yet.</td></tr>`;
    } else {
      appsBody.innerHTML = appsRes.applications.map(a => `
        <tr>
          <td>
            <strong>${escapeHtml(a.seeker?.name || 'Candidate')}</strong><br/>
            <span style="font-size:0.82rem;color:var(--text-muted);">${escapeHtml(a.seeker?.email || '')}</span>
          </td>
          <td>${escapeHtml(a.jobTitle)}</td>
          <td>
            ${a.seeker?.resumeUrl
              ? `<a href="${a.seeker.resumeUrl}" target="_blank" class="btn btn-outline btn-sm">Download Resume</a>`
              : `<span style="color:var(--text-muted);font-size:0.85rem;">No resume</span>`
            }
          </td>
          <td><span class="status-badge status-${escapeHtml(a.status)}">${escapeHtml(a.status)}</span></td>
          <td>
            <select class="form-control" style="padding:6px 10px;font-size:0.85rem;" onchange="updateAppStatus('${a.id}', this.value)">
              <option value="Pending" ${a.status === 'Pending' ? 'selected' : ''}>Pending</option>
              <option value="Shortlisted" ${a.status === 'Shortlisted' ? 'selected' : ''}>Shortlisted</option>
              <option value="Rejected" ${a.status === 'Rejected' ? 'selected' : ''}>Rejected</option>
            </select>
          </td>
        </tr>
      `).join('');
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function editJob(jobId) {
  const job = recruiterJobs.find(j => j.id === jobId);
  if (!job) return;
  document.getElementById('editJobId').value = job.id;
  document.getElementById('jobTitle').value = job.title;
  document.getElementById('jobCompany').value = job.company;
  document.getElementById('jobLocation').value = job.location;
  document.getElementById('jobCategory').value = job.category;
  document.getElementById('jobType').value = job.type;
  document.getElementById('jobExperience').value = job.experience;
  document.getElementById('jobSalary').value = job.salary;
  document.getElementById('jobSkills').value = (job.skills || []).join(', ');
  document.getElementById('jobDescription').value = job.description;

  document.getElementById('postFormTitle').textContent = 'Edit Job Posting';
  document.getElementById('postSubmitBtn').textContent = 'Update Job';
  showRecruiterSection('post', document.querySelectorAll('.sidebar-btn')[1]);
}

function resetJobForm() {
  document.getElementById('postJobForm').reset();
  document.getElementById('editJobId').value = '';
  document.getElementById('postFormTitle').textContent = 'Post a New Job';
  document.getElementById('postSubmitBtn').textContent = 'Publish Job';
}

async function deleteJob(jobId) {
  if (!confirm('Are you sure you want to delete this job posting?')) return;
  try {
    await apiFetch(`/jobs/${jobId}`, { method: 'DELETE' });
    showToast('Job deleted.', 'success');
    loadRecruiterDashboard();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function updateAppStatus(appId, status) {
  try {
    await apiFetch(`/applications/${appId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
    showToast(`Status updated to ${status}`, 'success');
    loadRecruiterDashboard();
  } catch (err) {
    showToast(err.message, 'error');
  }
}
