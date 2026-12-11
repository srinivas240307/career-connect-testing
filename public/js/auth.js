document.addEventListener('DOMContentLoaded', () => {
  renderNavbar('login');
  renderFooter();

  const params = new URLSearchParams(window.location.search);
  if (params.get('tab') === 'register') {
    switchAuthTab('register');
  }

  // Login Submit
  document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    try {
      const data = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      setAuth(data.token, data.user);
      showToast('Login successful!', 'success');
      redirectAfterAuth(data.user);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Register Submit
  document.getElementById('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const role = document.querySelector('input[name="regRole"]:checked').value;
    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const companyName = document.getElementById('regCompany').value.trim();
    const password = document.getElementById('regPassword').value;

    if (role === 'recruiter' && !companyName) {
      showToast('Please enter your company name.', 'error');
      return;
    }

    try {
      const data = await apiFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, role, companyName })
      });
      setAuth(data.token, data.user);
      showToast('Account created successfully!', 'success');
      redirectAfterAuth(data.user);
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // Forgot Password Submit
  document.getElementById('forgotForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('forgotEmail').value.trim();
    const newPassword = document.getElementById('forgotPassword').value;
    try {
      const data = await apiFetch('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email, newPassword })
      });
      showToast(data.message, 'success');
      switchAuthTab('login');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
});

function switchAuthTab(tab) {
  document.getElementById('loginForm').style.display = tab === 'login' ? 'block' : 'none';
  document.getElementById('registerForm').style.display = tab === 'register' ? 'block' : 'none';
  document.getElementById('forgotForm').style.display = tab === 'forgot' ? 'block' : 'none';

  document.getElementById('tabLogin').className = tab === 'login' ? 'btn btn-primary' : 'btn btn-ghost';
  document.getElementById('tabRegister').className = tab === 'register' ? 'btn btn-primary' : 'btn btn-ghost';
}

function toggleRoleFields() {
  const role = document.querySelector('input[name="regRole"]:checked').value;
  document.getElementById('companyFieldGroup').style.display = role === 'recruiter' ? 'block' : 'none';
}

function redirectAfterAuth(user) {
  setTimeout(() => {
    window.location.href = user.role === 'recruiter'
      ? '/recruiter-dashboard.html'
      : '/seeker-dashboard.html';
  }, 600);
}
