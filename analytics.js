(() => {
  const measurementId = 'G-X5YXSXS709';
  const preferenceKey = 'chronological-bible-analytics';
  const disabledKey = 'ga-disable-' + measurementId;
  const cookiePrefix = 'bibleplan';
  const cookiePath = '/chronological-bible/';
  const settings = document.getElementById('analytics-settings');
  const notice = document.getElementById('analytics-notice');
  const status = document.getElementById('analytics-status');
  const allow = document.getElementById('analytics-allow');
  const decline = document.getElementById('analytics-decline');
  let preference;
  let tagLoaded = false;
  try {
    preference = localStorage.getItem(preferenceKey);
  } catch {
    // The choice can still apply to this visit.
  }

  function setNotice(open) {
    notice.hidden = !open;
    settings.setAttribute('aria-expanded', String(open));
    status.textContent = preference === 'allow' ? 'Analytics is on.' : preference === 'decline' ? 'Analytics is off.' : '';
    decline.textContent = preference === 'allow' ? 'Turn off analytics' : 'No thanks';
  }

  function enableAnalytics() {
    window[disabledKey] = false;
    if (tagLoaded) return;
    tagLoaded = true;
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    gtag('js', new Date());
    gtag('config', measurementId, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_prefix: cookiePrefix,
      cookie_domain: 'none',
      cookie_path: cookiePath
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
    document.head.append(script);
  }

  function updateChoice(choice) {
    preference = choice;
    try {
      localStorage.setItem(preferenceKey, choice);
    } catch {
      // The choice can still apply to this visit.
    }
    if (choice === 'allow') {
      enableAnalytics();
    } else {
      window[disabledKey] = true;
      for (const cookie of document.cookie.split(';')) {
        const name = cookie.split('=')[0].trim();
        if (name.startsWith(cookiePrefix + '_')) {
          document.cookie = name + '=; Max-Age=0; Path=' + cookiePath;
        }
      }
    }
    setNotice(false);
  }

  settings.hidden = false;
  settings.addEventListener('click', () => setNotice(notice.hidden));
  allow.addEventListener('click', () => updateChoice('allow'));
  decline.addEventListener('click', () => updateChoice('decline'));
  if (preference === 'allow') enableAnalytics();
  setNotice(preference !== 'allow' && preference !== 'decline');
})();
