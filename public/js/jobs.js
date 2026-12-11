document.addEventListener('DOMContentLoaded', () => {
  renderNavbar('jobs');
  renderFooter();

  const params = new URLSearchParams(window.location.search);
  if (params.get('q')) document.getElementById('filterQuery').value = params.get('q');
  if (params.get('location')) document.getElementById('filterLocation').value = params.get('location');
  if (params.get('category')) document.getElementById('filterCategory').value = params.get('category');
  if (params.get('type')) document.getElementById('filterType').value = params.get('type');

  loadJobs();

  document.getElementById('filterForm').addEventListener('submit', (e) => {
    e.preventDefault();
    loadJobs();
  });

  document.getElementById('resetFilters').addEventListener('click', () => {
    document.getElementById('filterQuery').value = '';
    document.getElementById('filterLocation').value = '';
    document.getElementById('filterCategory').value = 'All';
    document.getElementById('filterType').value = 'All';
    loadJobs();
  });
});

async function loadJobs() {
  const params = new URLSearchParams();
  const q = document.getElementById('filterQuery').value.trim();
  const location = document.getElementById('filterLocation').value.trim();
  const category = document.getElementById('filterCategory').value;
  const type = document.getElementById('filterType').value;

  if (q) params.set('q', q);
  if (location) params.set('location', location);
  if (category !== 'All') params.set('category', category);
  if (type !== 'All') params.set('type', type);

  try {
    const data = await apiFetch(`/jobs?${params.toString()}`);
    let savedIds = [];
    const user = getUser();
    if (user && user.role === 'seeker') {
      const savedRes = await apiFetch('/applications/saved').catch(() => ({ jobs: [] }));
      savedIds = savedRes.jobs.map(j => j.id);
    }

    document.getElementById('jobsCountText').textContent = `Showing ${data.jobs.length} job${data.jobs.length === 1 ? '' : 's'}`;
    const grid = document.getElementById('jobsGrid');

    if (data.jobs.length === 0) {
      grid.innerHTML = `<div class="card" style="grid-column:1/-1;text-align:center;padding:48px;">
        <h3>No matching jobs found</h3>
        <p style="color:var(--text-muted);margin-top:8px;">Try adjusting your search keywords or filters.</p>
      </div>`;
      return;
    }

    grid.innerHTML = data.jobs.map(job => createJobCardHTML(job, savedIds.includes(job.id))).join('');
  } catch (err) {
    showToast(err.message, 'error');
  }
}
