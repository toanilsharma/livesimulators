(function () {
  var CONSENT_KEY = 'livesim_cookie_consent';

  function getConsent() {
    try {
      // 1. Cookie takes strict precedence; never override explicit cookie with stale localStorage
      var m = document.cookie.match(/(?:^|;\s*)livesim_cookie_consent=([^;]*)/);
      if (m) {
        return decodeURIComponent(m[1]);
      }
      // 2. Fallback to localStorage only when no cookie exists
      return localStorage.getItem(CONSENT_KEY);
    } catch (e) {
      return null;
    }
  }

  function setConsent(value) {
    if (value !== 'accepted' && value !== 'rejected') return;
    try {
      var securePart = window.location.protocol === 'https:' ? '; Secure' : '';
      var maxAge = 365 * 24 * 60 * 60;
      document.cookie = CONSENT_KEY + '=' + encodeURIComponent(value) + '; path=/; max-age=' + maxAge + '; SameSite=Lax' + securePart;
    } catch (e) {}
    try {
      localStorage.setItem(CONSENT_KEY, value);
    } catch (e) {}
  }

  function expireAnalyticsCookies() {
    try {
      var domains = [''];
      if (window.location && window.location.hostname) {
        var parts = window.location.hostname.split('.');
        for (var i = 0; i < parts.length - 1; i++) {
          var d = parts.slice(i).join('.');
          if (domains.indexOf(d) === -1) domains.push(d);
          if (domains.indexOf('.' + d) === -1) domains.push('.' + d);
        }
      }
      var cookies = document.cookie ? document.cookie.split(';') : [];
      for (var c = 0; c < cookies.length; c++) {
        var name = cookies[c].split('=')[0].trim();
        if (name === '_ga' || name.indexOf('_ga_') === 0 || name === '_gid' || name === '_gat') {
          for (var j = 0; j < domains.length; j++) {
            var domAttr = domains[j] ? '; domain=' + domains[j] : '';
            document.cookie = name + '=; path=/' + domAttr + '; expires=Thu, 01 Jan 1970 00:00:00 GMT';
          }
        }
      }
    } catch (e) {}
  }

  window.__lsInitAnalytics = function () {
    if (getConsent() !== 'accepted') return;
    window['ga-disable-G-WX8V8HH57V'] = false;
    window['ga-disable-GT-MKRVD4QN'] = false;

    if (window.__lsGaInitialized) {
      if (typeof window.gtag === 'function') {
        window.gtag('consent', 'update', { analytics_storage: 'granted' });
      }
      return;
    }
    window.__lsGaInitialized = true;

    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== 'function') {
      window.gtag = function () { window.dataLayer.push(arguments); };
    }

    if (!document.querySelector('script[data-ls-ga="true"]')) {
      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=G-WX8V8HH57V';
      s.setAttribute('data-ls-ga', 'true');
      document.head.appendChild(s);
    }

    window.gtag('js', new Date());
    window.gtag('consent', 'default', { analytics_storage: 'granted' });
    window.gtag('config', 'G-WX8V8HH57V', {
      linker: { domains: ['livesimulators.com', 'mech.livesimulators.com', 'designcalculators.co.in'] }
    });
    window.gtag('config', 'GT-MKRVD4QN', {
      send_page_view: false,
      linker: { domains: ['livesimulators.com', 'mech.livesimulators.com', 'designcalculators.co.in'] }
    });
  };

  window.__lsEnableAnalytics = function () {
    setConsent('accepted');
    window['ga-disable-G-WX8V8HH57V'] = false;
    window['ga-disable-GT-MKRVD4QN'] = false;
    window.__lsInitAnalytics();
    if (typeof window.gtag === 'function') {
      window.gtag('consent', 'update', { analytics_storage: 'granted' });
    }
  };

  window.__lsDisableAnalytics = function () {
    setConsent('rejected');
    window['ga-disable-G-WX8V8HH57V'] = true;
    window['ga-disable-GT-MKRVD4QN'] = true;
    if (typeof window.gtag === 'function') {
      window.gtag('consent', 'update', { analytics_storage: 'denied' });
    }
    expireAnalyticsCookies();
  };

  window.__lsTrackEvent = function (eventName, params) {
    if (getConsent() !== 'accepted') return;
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, params || {});
    }
  };

  window.__lsGetConsent = getConsent;
  window.__lsSetConsent = setConsent;

  var initialConsent = getConsent();
  if (initialConsent === 'accepted') {
    window.__lsInitAnalytics();
  } else {
    window['ga-disable-G-WX8V8HH57V'] = true;
    window['ga-disable-GT-MKRVD4QN'] = true;
  }
})();
