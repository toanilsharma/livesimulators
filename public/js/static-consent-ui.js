(function () {
  function initStaticConsentUI() {
    if (!document.body || document.getElementById('ls-static-consent-banner')) return;

    var banner = document.createElement('aside');
    banner.id = 'ls-static-consent-banner';
    banner.className = 'ls-consent-banner';
    banner.setAttribute('aria-label', 'Cookie consent banner');

    var header = document.createElement('div');
    header.className = 'ls-consent-header';

    var titleWrap = document.createElement('div');
    var title = document.createElement('h4');
    title.className = 'ls-consent-title';
    title.textContent = 'Privacy & Simulation Telemetry';
    var subtitle = document.createElement('span');
    subtitle.className = 'ls-consent-subtitle';
    subtitle.textContent = 'Google Analytics';
    titleWrap.appendChild(title);
    titleWrap.appendChild(subtitle);

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'ls-consent-close';
    closeBtn.setAttribute('aria-label', 'Dismiss notification');
    closeBtn.textContent = '×';

    header.appendChild(titleWrap);
    header.appendChild(closeBtn);

    var body = document.createElement('p');
    body.className = 'ls-consent-body';
    body.textContent = 'We use strictly necessary browser storage for simulations and anonymous Google Analytics to measure module utilization and solver rendering speeds.';

    var actions = document.createElement('div');
    actions.className = 'ls-consent-actions';

    var policyLink = document.createElement('a');
    policyLink.className = 'ls-consent-link';
    policyLink.href = '/cookies/';
    policyLink.textContent = 'Manage Policy →';

    var btnGroup = document.createElement('div');
    btnGroup.className = 'ls-consent-buttons';

    var rejectBtn = document.createElement('button');
    rejectBtn.type = 'button';
    rejectBtn.id = 'cookie-banner-reject';
    rejectBtn.className = 'ls-consent-btn-reject';
    rejectBtn.textContent = 'Essential Only';

    var acceptBtn = document.createElement('button');
    acceptBtn.type = 'button';
    acceptBtn.id = 'cookie-banner-accept';
    acceptBtn.className = 'ls-consent-btn-accept';
    acceptBtn.textContent = 'Accept All';

    btnGroup.appendChild(rejectBtn);
    btnGroup.appendChild(acceptBtn);
    actions.appendChild(policyLink);
    actions.appendChild(btnGroup);

    banner.appendChild(header);
    banner.appendChild(body);
    banner.appendChild(actions);

    var manageTrigger = document.createElement('button');
    manageTrigger.type = 'button';
    manageTrigger.id = 'ls-static-consent-manage';
    manageTrigger.className = 'ls-consent-manage-trigger';
    manageTrigger.textContent = 'Privacy Settings';

    function showBanner() {
      banner.hidden = false;
      manageTrigger.hidden = true;
    }

    function hideBanner() {
      banner.hidden = true;
      manageTrigger.hidden = false;
    }

    acceptBtn.addEventListener('click', function () {
      if (typeof window.__lsEnableAnalytics === 'function') {
        window.__lsEnableAnalytics();
      }
      hideBanner();
    });

    rejectBtn.addEventListener('click', function () {
      if (typeof window.__lsDisableAnalytics === 'function') {
        window.__lsDisableAnalytics();
      }
      hideBanner();
    });

    closeBtn.addEventListener('click', hideBanner);
    manageTrigger.addEventListener('click', showBanner);

    document.body.appendChild(banner);
    document.body.appendChild(manageTrigger);

    var current = typeof window.__lsGetConsent === 'function' ? window.__lsGetConsent() : null;
    if (current === 'accepted' || current === 'rejected') {
      hideBanner();
    } else {
      showBanner();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initStaticConsentUI);
  } else {
    initStaticConsentUI();
  }
})();
