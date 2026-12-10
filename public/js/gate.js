'use strict';

(function () {
  const COUNTRIES = [
    { code: 'GH', name: 'Ghana', dial: '+233' },
    { code: 'NG', name: 'Nigeria', dial: '+234' },
    { code: 'KE', name: 'Kenya', dial: '+254' },
    { code: 'ZA', name: 'South Africa', dial: '+27' },
    { code: 'US', name: 'United States', dial: '+1' },
    { code: 'GB', name: 'United Kingdom', dial: '+44' },
    { code: 'CA', name: 'Canada', dial: '+1' },
    { code: 'IN', name: 'India', dial: '+91' },
    { code: 'AU', name: 'Australia', dial: '+61' },
    { code: 'DE', name: 'Germany', dial: '+49' },
    { code: 'FR', name: 'France', dial: '+33' },
    { code: 'SG', name: 'Singapore', dial: '+65' },
    { code: 'AE', name: 'United Arab Emirates', dial: '+971' },
    { code: 'NL', name: 'Netherlands', dial: '+31' },
    { code: 'BR', name: 'Brazil', dial: '+55' },
    { code: 'JP', name: 'Japan', dial: '+81' },
    { code: 'MX', name: 'Mexico', dial: '+52' }
  ];

  const CODER_ROLES = [
    'Software Engineer',
    'AI / ML Builder',
    'Indie Hacker / Founder',
    'Student / Researcher',
    'DevOps / Systems Engineer'
  ];

  const NON_CODER_ROLES = [
    'Creator / Marketer',
    'Founder / Operator',
    'Designer / Product',
    'Analyst / Consultant',
    'Exploring AI'
  ];

  let selectedCountry = COUNTRIES[0];

  function getNextDestination() {
    const params = new URLSearchParams(window.location.search);
    const next = params.get('next');
    if (next && /^\/(tools|library)(\?[a-zA-Z0-9_=&%.-]*)?$/.test(next)) {
      return next;
    }
    return '/library';
  }

  function showError(el, message) {
    if (!message) {
      el.textContent = '';
      el.classList.add('hidden');
      return;
    }
    el.textContent = message;
    el.classList.remove('hidden');
  }

  function populateRoleOptions(knowsCoding) {
    const select = document.getElementById('select-role');
    select.textContent = '';
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'What describes you best?';
    placeholder.disabled = true;
    placeholder.selected = true;
    select.appendChild(placeholder);

    const roles = knowsCoding ? CODER_ROLES : NON_CODER_ROLES;
    for (const role of roles) {
      const opt = document.createElement('option');
      opt.value = role;
      opt.textContent = role;
      select.appendChild(opt);
    }
    select.disabled = false;
  }

  function renderCountryUI(wasChanged) {
    document.getElementById('country-label').textContent = selectedCountry.name;
    document.getElementById('country-status').textContent = wasChanged ? '(selected)' : '(detected)';
    document.getElementById('phone-prefix').textContent = `${selectedCountry.code.toLowerCase()} ${selectedCountry.dial}`;
  }

  async function init() {
    const nextPath = getNextDestination();
    const notice = document.getElementById('gate-redirect-notice');
    const rawNext = new URLSearchParams(window.location.search).get('next');
    if (rawNext && (rawNext.startsWith('/tools') || rawNext.startsWith('/library'))) {
      const targetName = rawNext.startsWith('/tools') ? 'AI Tools Directory' : 'Resource Library';
      notice.textContent = `Complete the quick free access form below to unlock the TechyTopHat ${targetName}.`;
      notice.classList.remove('hidden');
    }

    // Populate country dropdown
    const countrySelect = document.getElementById('country-select');
    for (const c of COUNTRIES) {
      const opt = document.createElement('option');
      opt.value = c.code;
      opt.textContent = `${c.name} (${c.dial})`;
      countrySelect.appendChild(opt);
    }
    renderCountryUI(false);

    document.getElementById('country-change-btn').addEventListener('click', () => {
      document.getElementById('country-picker-wrap').classList.toggle('hidden');
    });

    countrySelect.addEventListener('change', () => {
      const found = COUNTRIES.find((c) => c.code === countrySelect.value);
      if (found) {
        selectedCountry = found;
        renderCountryUI(true);
        document.getElementById('country-picker-wrap').classList.add('hidden');
      }
    });

    // Coding radio buttons dynamically unlock role dropdown
    document.querySelectorAll('input[name="knowsCoding"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        populateRoleOptions(radio.value === 'yes');
      });
    });

    // Header CTA smoothly scrolls to form
    document.getElementById('header-cta-btn').addEventListener('click', () => {
      const target = document.getElementById('gate-form-section');
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const nameInput = document.getElementById('input-name');
      if (nameInput && !nameInput.closest('.hidden')) {
        setTimeout(() => nameInput.focus(), 260);
      }
    });

    // Returning member toggle
    document.getElementById('toggle-signin-btn').addEventListener('click', () => {
      const sf = document.getElementById('signin-form');
      sf.classList.toggle('hidden');
      if (!sf.classList.contains('hidden')) {
        document.getElementById('signin-email').focus();
      }
    });

    // Load public stats + CSRF token + existing auth status
    try {
      const stats = await window.TTH.api('/api/public/stats');
      window.TTH.setCsrfToken(stats.csrfToken);

      document.getElementById('stats-counter').textContent =
        `${stats.resourceCount} resources and ${stats.toolCount} AI tools across ${stats.categoryCount} categories so far.`;

      if (stats.authenticated && stats.member) {
        document.getElementById('gate-signup-panel').classList.add('hidden');
        document.getElementById('member-unlocked-panel').classList.remove('hidden');
        document.getElementById('unlocked-member-name').textContent = stats.member.name.split(' ')[0];
        document.getElementById('header-library-link').classList.remove('hidden');
        document.getElementById('header-tools-link').classList.remove('hidden');
        document.getElementById('header-cta-btn').classList.add('hidden');
        notice.classList.add('hidden');
      }
    } catch {
      document.getElementById('stats-counter').textContent = 'Curated AI resources and tools updated daily.';
    }

    // Main registration form submit
    const form = document.getElementById('access-form');
    const errorBox = document.getElementById('form-error');
    const submitBtn = document.getElementById('submit-access-btn');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      showError(errorBox, '');

      const codingRadio = form.querySelector('input[name="knowsCoding"]:checked');
      if (!codingRadio) {
        showError(errorBox, 'Please select whether you know coding.');
        return;
      }

      const roleValue = document.getElementById('select-role').value;
      if (!roleValue) {
        showError(errorBox, 'Please choose what describes you best.');
        return;
      }

      const payload = {
        name: document.getElementById('input-name').value.trim(),
        email: document.getElementById('input-email').value.trim(),
        countryCode: selectedCountry.code,
        countryName: selectedCountry.name,
        dialCode: selectedCountry.dial,
        phone: document.getElementById('input-phone').value.trim(),
        knowsCoding: codingRadio.value === 'yes',
        role: roleValue,
        notifyDrops: document.getElementById('chk-drops').checked,
        newsletter: document.getElementById('chk-newsletter').checked,
        next: nextPath
      };

      submitBtn.disabled = true;
      submitBtn.textContent = 'Unlocking TechyTopHat...';

      try {
        const res = await window.TTH.api('/api/access', { method: 'POST', body: payload });
        window.location.href = res.redirectTo || '/library';
      } catch (err) {
        showError(errorBox, err.message);
        submitBtn.disabled = false;
        submitBtn.textContent = 'Get free access';
      }
    });

    // Returning member sign-in form
    const signinForm = document.getElementById('signin-form');
    const signinError = document.getElementById('signin-error');
    const signinBtn = document.getElementById('signin-submit-btn');

    signinForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      showError(signinError, '');
      const email = document.getElementById('signin-email').value.trim();
      signinBtn.disabled = true;
      signinBtn.textContent = 'Checking...';
      try {
        const res = await window.TTH.api('/api/signin', {
          method: 'POST',
          body: { email, next: nextPath }
        });
        window.location.href = res.redirectTo || '/library';
      } catch (err) {
        showError(signinError, err.message);
        signinBtn.disabled = false;
        signinBtn.textContent = 'Unlock';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
