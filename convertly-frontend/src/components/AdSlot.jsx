import { useEffect, useRef } from 'react';
import { adsConfig, loadAds } from '../lib/ads.js';

/**
 * Fixed-height, labelled ad container: the height is reserved up front, so a late ad cannot shift the layout
 * (CLS 0) or land under the user's cursor. Renders nothing until an AdSense client and slot id are configured.
 */
export default function AdSlot({ placement = 'banner', height = 90, className = '' }) {
  const { client, slots } = adsConfig();
  const slot = slots[placement];
  const pushed = useRef(false);

  useEffect(() => {
    if (!client || !slot || pushed.current) return;
    pushed.current = true;
    loadAds().then((ok) => {
      if (ok) (window.adsbygoogle = window.adsbygoogle || []).push({});
    });
  }, [client, slot]);

  if (!client || !slot) return null;
  return (
    <aside aria-label="Advertisement" className={`relative w-full overflow-hidden rounded-lg bg-slate-100 ${className}`} style={{ height, minHeight: height }}>
      <span className="absolute left-2 top-1 text-[10px] uppercase tracking-wide text-slate-500">Advertisement</span>
      <ins className="adsbygoogle" style={{ display: 'block', width: '100%', height }} data-ad-client={client} data-ad-slot={slot} />
    </aside>
  );
}
