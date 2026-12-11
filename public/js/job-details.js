document.addEventListener('DOMContentLoaded', () => {
  renderNavbar('jobs');
  renderFooter();
  loadJobDetails();
});

async function loadJobDetails() {
  const params = new URLSearchParams(window.location.search);
  const jobId = params.get('id');
  const container = document.getElementById('jobDetailsContainer');

  if (!jobId) {
    container.innerHTML = `<div class="card"><h3>Job not specified</h3><a href="/jobs.html" class="btn btn-primary" style="margin-top:12px;">Browse Jobs</a></div>`;
    return;
  }

  try {
    const { job } = await apiFetch(`/jobs/${jobId}`);
    document.title = `${job.title} at ${job.company} — CareerConnect`;

    container.innerHTML = `
      <div class="card" style="padding:32px;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:16px;padding-bottom:24px;border-bottom:1px solid var(--border);">
          <div style="display:flex;gap:16px;align-items:center;">
            <div class="company-badge" style="width:60px;height:60px;font-size:1.5rem;">${escapeHtml(job.companyLogo || job.company.charAt(0))}</div>
            <div>
              <h1 style="font-size:1.75rem;font-weight:800;">${escapeHtml(job.title)}</h1>
              <div style="color:var(--text-muted);font-size:1.05rem;font-weight:500;">${escapeHtml(job.company)} • 📍 ${escapeHtml(job.location)}</div>
            </div>
          </div>
          <div style="display:flex;gap:10px;">
            <button onclick="toggleSaveJob('${job.id}', this)" class="btn btn-outline">☆ Save Job</button>
            <button onclick="quickApply('${job.id}')" class="btn btn-primary">Apply for this Job</button>
          </div>
        </div>

        <div class="job-meta" style="margin:20px 0;gap:14px;">
          <span class="tag">${escapeHtml(job.type)}</span>
          <span class="tag tag-grey">💼 ${escapeHtml(job.experience)}</span>
          <span class="tag tag-grey">💰 ${escapeHtml(job.salary)}</span>
          <span class="tag tag-grey">🏷️ ${escapeHtml(job.category)}</span>
        </div>

        <div style="margin-top:24px;">
          <h3 style="margin-bottom:10px;">Job Description</h3>
          <p style="color:var(--text-muted);line-height:1.75;">${escapeHtml(job.description)}</p>
        </div>

        ${job.responsibilities?.length ? `
          <div style="margin-top:24px;">
            <h3 style="margin-bottom:10px;">Key Responsibilities</h3>
            <ul style="padding-left:20px;color:var(--text-muted);display:flex;flex-direction:column;gap:8px;">
              ${job.responsibilities.map(r => `<li>${escapeHtml(r)}</li>`).join('')}
            </ul>
          </div>
        ` : ''}

        ${job.requirements?.length ? `
          <div style="margin-top:24px;">
            <h3 style="margin-bottom:10px;">Required Skills & Qualifications</h3>
            <ul style="padding-left:20px;color:var(--text-muted);display:flex;flex-direction:column;gap:8px;">
              ${job.requirements.map(r => `<li>${escapeHtml(r)}</li>`).join('')}
            </ul>
          </div>
        ` : ''}

        ${job.skills?.length ? `
          <div style="margin-top:24px;">
            <h3 style="margin-bottom:10px;">Skills</h3>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              ${job.skills.map(s => `<span class="tag">${escapeHtml(s)}</span>`).join('')}
            </div>
          </div>
        ` : ''}

        <div style="margin-top:28px;padding:20px;background:var(--surface-alt);border-radius:var(--radius-sm);">
          <h4 style="margin-bottom:6px;">About ${escapeHtml(job.company)}</h4>
          <p style="color:var(--text-muted);font-size:0.95rem;">${escapeHtml(job.companyInfo || `${job.company} is hiring talented professionals on CareerConnect.`)}</p>
        </div>
      </div>
    `;
  } catch (err) {
    container.innerHTML = `<div class="card"><h3>Job not found</h3><p style="color:var(--text-muted);">${escapeHtml(err.message)}</p></div>`;
  }
}
