document.addEventListener('DOMContentLoaded', () => {
  renderNavbar('home');
  renderFooter();
  loadHomeData();

  document.getElementById('heroSearchForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const q = document.getElementById('heroQuery').value.trim();
    const loc = document.getElementById('heroLocation').value.trim();
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (loc) params.set('location', loc);
    window.location.href = `/jobs.html?${params.toString()}`;
  });
});

const CATEGORY_ICONS = {
  'Software Engineering': '💻',
  'Design & Creative': '🎨',
  'Data Science': '📊',
  'Marketing': '📣',
  'Cloud & DevOps': '☁️',
  'Product Management': '🚀'
};

async function loadHomeData() {
  try {
    const [stats, jobsData] = await Promise.all([
      apiFetch('/jobs/stats'),
      apiFetch('/jobs')
    ]);

    document.getElementById('statJobs').textContent = stats.totalJobs;
    document.getElementById('statCompanies').textContent = stats.totalCompanies;
    document.getElementById('statCandidates').textContent = `${stats.totalCandidates}+`;

    // Render Categories
    const categoriesGrid = document.getElementById('categoriesGrid');
    const categories = Object.entries(stats.categoryCounts);
    categoriesGrid.innerHTML = categories.map(([cat, count]) => `
      <div class="card category-card" onclick="window.location.href='/jobs.html?category=${encodeURIComponent(cat)}'">
        <div class="category-icon">${CATEGORY_ICONS[cat] || '💼'}</div>
        <div>
          <div style="font-weight:700;font-size:1rem;">${escapeHtml(cat)}</div>
          <div style="color:var(--text-muted);font-size:0.85rem;">${count} Open Position${count > 1 ? 's' : ''}</div>
        </div>
      </div>
    `).join('');

    // Render Featured / Latest Jobs (up to 6)
    const featured = jobsData.jobs.slice(0, 6);
    document.getElementById('featuredJobsGrid').innerHTML = featured
      .map(job => createJobCardHTML(job))
      .join('');

    // Render Companies Hiring
    const companiesMap = new Map();
    for (const job of jobsData.jobs) {
      if (!companiesMap.has(job.company)) {
        companiesMap.set(job.company, {
          name: job.company,
          logo: job.companyLogo || job.company.charAt(0),
          location: job.location,
          openings: 1
        });
      } else {
        companiesMap.get(job.company).openings++;
      }
    }

    document.getElementById('companiesGrid').innerHTML = Array.from(companiesMap.values())
      .slice(0, 4)
      .map(c => `
        <div class="card" style="text-align:center;cursor:pointer;" onclick="window.location.href='/jobs.html?q=${encodeURIComponent(c.name)}'">
          <div class="company-badge" style="margin:0 auto 12px;width:54px;height:54px;font-size:1.4rem;">${escapeHtml(c.logo)}</div>
          <div style="font-weight:700;font-size:1.05rem;">${escapeHtml(c.name)}</div>
          <div style="color:var(--text-muted);font-size:0.85rem;margin:4px 0 10px;">${escapeHtml(c.location)}</div>
          <span class="tag">${c.openings} Open Role${c.openings > 1 ? 's' : ''}</span>
        </div>
      `).join('');
  } catch (err) {
    console.error(err);
  }
}
