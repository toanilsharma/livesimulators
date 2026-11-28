/**
 * Central Google Analytics 4 (GA4) Custom Event Tracking Layer
 * Google Tag ID: G-WX8V8HH57V (linked tag: GT-MKRVD4QN)
 * Strictly consent-gated: no script load, config, or event dispatch occurs without 'accepted' consent.
 */

import { getConsentCookie, getCookieDomain } from './cookies';

export function enableAnalytics(): void {
  if (typeof window === 'undefined') return;
  (window as any)['ga-disable-G-WX8V8HH57V'] = false;
  (window as any)['ga-disable-GT-MKRVD4QN'] = false;

  if (typeof (window as any).__lsInitAnalytics === 'function') {
    (window as any).__lsInitAnalytics();
  }
  if (typeof (window as any).gtag === 'function') {
    (window as any).gtag('consent', 'update', {
      analytics_storage: 'granted',
    });
  }
}

export function disableAnalytics(): void {
  if (typeof window === 'undefined') return;
  (window as any)['ga-disable-G-WX8V8HH57V'] = true;
  (window as any)['ga-disable-GT-MKRVD4QN'] = true;

  if (typeof (window as any).gtag === 'function') {
    (window as any).gtag('consent', 'update', {
      analytics_storage: 'denied',
    });
  }

  // Expire any existing GA cookies across host-only, configured cookie domain, and hostname parent domains
  if (typeof document !== 'undefined') {
    const domains = new Set<string>(['']);
    const configuredDomain = getCookieDomain();
    if (configuredDomain) {
      domains.add(configuredDomain);
      domains.add(configuredDomain.startsWith('.') ? configuredDomain.slice(1) : `.${configuredDomain}`);
    }
    if (typeof window !== 'undefined' && window.location && window.location.hostname) {
      const parts = window.location.hostname.split('.');
      for (let i = 0; i < parts.length - 1; i++) {
        const d = parts.slice(i).join('.');
        domains.add(d);
        domains.add(`.${d}`);
      }
    }

    const cookies = document.cookie ? document.cookie.split(';') : [];
    for (const raw of cookies) {
      const name = raw.split('=')[0].trim();
      if (name === '_ga' || name.startsWith('_ga_') || name === '_gid' || name === '_gat') {
        for (const dom of domains) {
          const domAttr = dom ? `; domain=${dom}` : '';
          document.cookie = `${name}=; path=/${domAttr}; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
        }
      }
    }
  }
}

// Helper to safely dispatch events to Google tag / dataLayer ONLY after consent is granted
export function trackEvent(eventName: string, params: Record<string, any> = {}): void {
  if (typeof window !== 'undefined' && getConsentCookie() === 'accepted') {
    if (typeof (window as any).gtag === 'function') {
      (window as any).gtag('event', eventName, params);
    } else if (Array.isArray((window as any).dataLayer)) {
      (window as any).dataLayer.push({ event: eventName, ...params });
    }
  }
}

/**
 * 1. simulator_open
 * Fired when a user loads or switches into an interactive simulator workbench.
 * Params: { department: string, simulator_id: string }
 */
export function trackSimulatorOpen(department: string, simulatorId: string): void {
  trackEvent('simulator_open', {
    department,
    simulator_id: simulatorId,
  });
}

/**
 * 2. simulator_run
 * Fired when a simulation run session pauses, stops, or completes.
 * Params: { duration_s: number }
 */
export function trackSimulatorRun(durationS: number): void {
  if (durationS <= 0) return;
  trackEvent('simulator_run', {
    duration_s: Math.round(durationS),
  });
}

/**
 * 3. parameter_change
 * Fired when a user adjusts any physics/engineering parameter in the workbench.
 * Debounced per parameter ID to prevent flooding during continuous slider dragging.
 * Params: { param: string }
 */
const paramDebounceTimers: Record<string, any> = {};

export function trackParameterChange(param: string): void {
  if (paramDebounceTimers[param]) {
    clearTimeout(paramDebounceTimers[param]);
  }

  paramDebounceTimers[param] = setTimeout(() => {
    trackEvent('parameter_change', {
      param,
    });
    delete paramDebounceTimers[param];
  }, 400);
}

/**
 * 4. newsletter_signup
 * Fired when a user subscribes to the LiveSimulators Engineering Dispatch / simulator updates.
 * Params: { source: string }
 */
export function trackNewsletterSignup(source: string = 'footer'): void {
  trackEvent('newsletter_signup', {
    source,
  });
}

/**
 * 5. share
 * Fired when a user shares or copies a link to a simulator or laboratory workbench.
 * Params: { network: string } ('clipboard' | 'linkedin' | 'twitter' | 'web_share')
 */
export function trackShare(network: string): void {
  trackEvent('share', {
    network,
  });
}

/**
 * 6. lab_launch (existing)
 * Fired when a user launches one of the industrial laboratories.
 * Params: { lab_id: string, source: string }
 */
export function trackLabLaunchEvent(labId: string, source: string): void {
  trackEvent('lab_launch', {
    lab_id: labId,
    source,
  });
}

/**
 * 7. simulator_launch
 * Fired when a user launches an engineering simulator.
 * Params: { simulator: string }
 */
export function trackSimulatorLaunch(simulatorName: string): void {
  trackEvent('simulator_launch', {
    simulator: simulatorName,
  });
}

/**
 * 8. embed_copy
 * Fired when a user copies the LMS / iFrame embed code for a simulator.
 * Params: { simulator: string }
 */
export function trackEmbedCopy(simulatorName: string): void {
  trackEvent('embed_copy', {
    simulator: simulatorName,
  });
}

/**
 * 9. worksheet_download
 * Fired when a user downloads or prints a laboratory calculation worksheet / PDF.
 * Params: { simulator: string }
 */
export function trackWorksheetDownload(simulatorName: string): void {
  trackEvent('worksheet_download', {
    simulator: simulatorName,
  });
}
