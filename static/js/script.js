(() => {
  const root = document.documentElement;
  const themeToggle = document.getElementById('theme-toggle');
  const themeIcon = themeToggle.querySelector('.theme-icon');
  const themeLabel = themeToggle.querySelector('.theme-label');
  const savedTheme = localStorage.getItem('shortify-theme');
  const initialTheme = savedTheme === 'dark' ? 'dark' : 'light';

  const setTheme = (theme) => {
    root.dataset.theme = theme;
    const dark = theme === 'dark';
    themeIcon.textContent = dark ? '☀' : '☾';
    themeLabel.textContent = dark ? 'Light mode' : 'Dark mode';
    themeToggle.setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} mode`);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#121a14' : '#f7f9f4');
    localStorage.setItem('shortify-theme', theme);
  };
  setTheme(initialTheme);
  themeToggle.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'));

  const menuButton = document.getElementById('mobile-menu-toggle');
  const mainNav = document.getElementById('main-nav');
  const featuresNav = document.querySelector('.features-nav');
  const featuresButton = document.getElementById('features-toggle');
  const closeMobileMenu = () => {
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Open navigation');
    mainNav.classList.remove('open');
  };
  menuButton.addEventListener('click', () => {
    const open = menuButton.getAttribute('aria-expanded') !== 'true';
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    mainNav.classList.toggle('open', open);
  });
  featuresButton.addEventListener('click', (event) => {
    event.stopPropagation();
    const open = !featuresNav.classList.contains('open');
    featuresNav.classList.toggle('open', open);
    featuresButton.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', (event) => {
    if (!featuresNav.contains(event.target)) {
      featuresNav.classList.remove('open');
      featuresButton.setAttribute('aria-expanded', 'false');
    }
  });
  mainNav.querySelectorAll('a[href^="#"]').forEach((link) => link.addEventListener('click', closeMobileMenu));

  const typingTarget = document.getElementById('typing-url');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const longDemo = 'https://www.example.com/collections/spring-stories-and-new-arrivals';
  const typeDemo = async () => {
    if (reduceMotion) {
      typingTarget.textContent = longDemo;
      return;
    }
    while (true) {
      for (let index = 1; index <= longDemo.length; index += 1) {
        typingTarget.textContent = longDemo.slice(0, index);
        await new Promise((resolve) => setTimeout(resolve, 37));
      }
      await new Promise((resolve) => setTimeout(resolve, 1150));
      for (let index = longDemo.length; index >= 0; index -= 1) {
        typingTarget.textContent = longDemo.slice(0, index);
        await new Promise((resolve) => setTimeout(resolve, 15));
      }
      await new Promise((resolve) => setTimeout(resolve, 340));
    }
  };
  typeDemo();

  const expiryOptions = document.querySelectorAll('input[name="expires"]');
  const customExpiryField = document.getElementById('custom-expiry-field');
  const customExpiryDate = document.getElementById('custom-expiry-date');
  const customExpiryTime = document.getElementById('custom-expiry-time');
  const qrCheckbox = document.getElementById('generate-qr');
  const qrResult = document.getElementById('qr-result');
  const resultLayout = document.querySelector('.result-layout');
  const today = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  };
  const currentTime = () => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  };
  customExpiryDate.min = today();
  const updateExpiryControls = () => {
    const selected = document.querySelector('input[name="expires"]:checked')?.value;
    const custom = selected === 'custom';
    customExpiryField.hidden = !custom;
    customExpiryDate.required = custom;
    customExpiryTime.required = custom;
    if (custom && !customExpiryDate.value) customExpiryDate.value = today();
    customExpiryTime.min = customExpiryDate.value === today() ? currentTime() : '00:00';
    if (custom && (!customExpiryTime.value || (customExpiryDate.value === today() && customExpiryTime.value < customExpiryTime.min))) {
      customExpiryTime.value = customExpiryTime.min;
    }
  };
  expiryOptions.forEach((option) => option.addEventListener('change', updateExpiryControls));
  customExpiryDate.addEventListener('change', updateExpiryControls);
  customExpiryTime.addEventListener('focus', updateExpiryControls);

  const passwordInput = document.getElementById('password-input');
  const passwordVisibility = document.getElementById('password-visibility');
  passwordVisibility.addEventListener('click', () => {
    const visible = passwordInput.type === 'password';
    passwordInput.type = visible ? 'text' : 'password';
    passwordVisibility.setAttribute('aria-label', `${visible ? 'Hide' : 'Show'} password`);
    passwordVisibility.title = `${visible ? 'Hide' : 'Show'} password`;
    passwordVisibility.classList.toggle('is-visible', visible);
  });

  const form = document.getElementById('shorten-form');
  const submitButton = document.getElementById('shorten-button');
  const formError = document.getElementById('form-error');
  const resultCard = document.getElementById('result-card');
  const resultUrl = document.getElementById('result-url');
  const qrPreview = document.getElementById('qr-preview');
  const qrDownload = document.getElementById('qr-download');
  const resultMeta = document.getElementById('result-meta');
  const copyButton = document.getElementById('copy-button');
  const copyToast = document.getElementById('copy-toast');
  const nativeShare = document.getElementById('native-share');
  const whatsappShare = document.getElementById('whatsapp-share');
  const telegramShare = document.getElementById('telegram-share');
  let latestLink = '';
  let copyToastTimer;
  let copyButtonTimer;
  const originalCopyLabel = copyButton.innerHTML;

  const showCopyToast = (message, isError = false) => {
    window.clearTimeout(copyToastTimer);
    copyToast.textContent = message;
    copyToast.classList.toggle('is-error', isError);
    copyToast.hidden = false;
    copyToastTimer = window.setTimeout(() => { copyToast.hidden = true; }, 3200);
  };

  if (!navigator.share) nativeShare.hidden = true;

  const makeConfetti = () => {
    const container = document.getElementById('success-confetti');
    container.replaceChildren();
    const colors = ['#477a50', '#8ba77a', '#b9d5a9', '#dce8d6', '#6b956b'];
    for (let index = 0; index < 52; index += 1) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.setProperty('--confetti-color', colors[index % colors.length]);
      piece.style.setProperty('--fall-time', `${1.45 + Math.random() * 1.3}s`);
      piece.style.setProperty('--fall-delay', `${Math.random() * 0.65}s`);
      piece.style.setProperty('--drift', `${Math.round((Math.random() - 0.5) * 150)}px`);
      piece.style.setProperty('--turn', `${Math.round(Math.random() * 180)}deg`);
      container.append(piece);
    }
    window.setTimeout(() => container.replaceChildren(), 4000);
  };

  const updateShareLinks = (url) => {
    const message = 'Here’s a short link made with Shortify';
    const completeUrl = new URL(url, window.location.href).href;
    whatsappShare.href = `https://wa.me/?text=${encodeURIComponent(`${message}\n${completeUrl}`)}`;
    telegramShare.href = `https://t.me/share/url?url=${encodeURIComponent(completeUrl)}&text=${encodeURIComponent(message)}`;
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    formError.textContent = '';
    resultCard.hidden = true;
    const payload = {
      url: document.getElementById('url-input').value.trim(),
      password: passwordInput.value,
      expires: document.querySelector('input[name="expires"]:checked')?.value || 'forever',
      custom_expiry: `${customExpiryDate.value}T${customExpiryTime.value}`,
      generate_qr: qrCheckbox.checked,
    };
    if (!payload.url) {
      formError.textContent = 'Paste the long URL you want to shorten.';
      document.getElementById('url-input').focus();
      return;
    }
    if (payload.expires === 'custom' && (!customExpiryDate.value || !customExpiryTime.value || new Date(payload.custom_expiry) <= new Date())) {
      formError.textContent = 'Choose a custom date and time in the future.';
      (customExpiryDate.value ? customExpiryTime : customExpiryDate).focus();
      return;
    }

    submitButton.disabled = true;
    submitButton.classList.add('loading');
    submitButton.querySelector('.button-text').textContent = 'Making your link…';
    try {
      const response = await fetch('/api/shorten', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not create your short link. Please try again.');

      latestLink = new URL(data.short_url, window.location.href).href;
      resultUrl.href = latestLink;
      resultUrl.textContent = latestLink;
      const hasQr = Boolean(data.has_qr && data.qr_url);
      qrResult.hidden = !hasQr;
      resultLayout.classList.toggle('without-qr', !hasQr);
      if (hasQr) {
        const qrUrl = new URL(data.qr_url, window.location.href);
        qrPreview.src = qrUrl.href;
        qrDownload.href = `${qrUrl.href}?download=1`;
        qrDownload.download = `shortify-${data.code}.png`;
      } else {
        qrPreview.removeAttribute('src');
        qrDownload.removeAttribute('href');
      }
      const details = [];
      details.push(data.has_password ? 'Password protected' : 'No password');
      details.push(data.expires_at ? `Expires ${new Date(data.expires_at).toLocaleString()}` : 'Never expires');
      resultMeta.textContent = details.join(' · ');
      updateShareLinks(latestLink);
      resultCard.hidden = false;
      makeConfetti();
      window.setTimeout(() => resultCard.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' }), 80);
      window.clearTimeout(copyButtonTimer);
      copyButton.innerHTML = originalCopyLabel;
    } catch (error) {
      formError.textContent = error.message || 'Shortify could not reach the server. Please try again.';
    } finally {
      submitButton.disabled = false;
      submitButton.classList.remove('loading');
      submitButton.querySelector('.button-text').textContent = 'Shorten this URL';
    }
  });

  copyButton.addEventListener('click', async (event) => {
    event.preventDefault();
    if (!latestLink) {
      showCopyToast('Create a short link before copying it.', true);
      return;
    }
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard API is unavailable.');
      await navigator.clipboard.writeText(latestLink);
    } catch (clipboardError) {
      let copied = false;
      const temporary = document.createElement('textarea');
      temporary.value = latestLink;
      temporary.setAttribute('readonly', '');
      temporary.setAttribute('aria-hidden', 'true');
      temporary.style.position = 'fixed';
      temporary.style.inset = '0 auto auto 0';
      temporary.style.width = '1px';
      temporary.style.height = '1px';
      temporary.style.opacity = '0';
      document.body.append(temporary);
      try {
        temporary.focus();
        temporary.select();
        temporary.setSelectionRange(0, temporary.value.length);
        copied = document.execCommand('copy');
      } catch (_fallbackError) {
        copied = false;
      } finally {
        temporary.remove();
      }
      if (!copied) {
        console.warn('Shortify could not copy the link.', clipboardError);
        showCopyToast('Copy failed. Select the short URL and copy it manually.', true);
        return;
      }
    }
    window.clearTimeout(copyButtonTimer);
    copyButton.innerHTML = '<span aria-hidden="true">✓</span> Copied!';
    showCopyToast('Short URL copied to clipboard.');
    copyButtonTimer = window.setTimeout(() => { copyButton.innerHTML = originalCopyLabel; }, 1800);
  });

  nativeShare.addEventListener('click', async () => {
    if (!latestLink || !navigator.share) return;
    try { await navigator.share({ title: 'A Shortify link', text: 'Here’s a short link made with Shortify', url: latestLink }); }
    catch (error) { if (error.name !== 'AbortError') formError.textContent = 'Sharing was not available. You can copy the link instead.'; }
  });
})();
