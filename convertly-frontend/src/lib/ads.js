const meta = (name) => document.querySelector(`meta[name="kilofold:${name}"]`)?.content || '';

/** AdSense settings injected into index.html by the Spring Boot PageController. */
export const adsConfig = () => ({
  client: meta('adsense-client'),
  slots: { banner: meta('adsense-slot-banner'), sidebar: meta('adsense-slot-sidebar') },
});

let loading;

/** Loads adsbygoogle.js once. Google's consent message (Privacy & messaging) is delivered through this script. */
export function loadAds() {
  const { client } = adsConfig();
  if (!client) return Promise.resolve(false);
  loading ||= new Promise((resolve) => {
    const script = document.createElement('script');
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
  return loading;
}

/** Reopens Google's consent choices so visitors can change their mind. */
export function openConsentSettings() {
  window.googlefc ||= {};
  window.googlefc.callbackQueue ||= [];
  window.googlefc.callbackQueue.push({ CONSENT_DATA_READY: () => window.googlefc.showRevocationMessage?.() });
}
