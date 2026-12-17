import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Field, Panel, Segmented, buttonClass, inputClass } from '../components/ui.jsx';
import { usePersistedState } from '../lib/storage.js';
import { contrastRatio, luminance } from '../lib/color.js';
import { wifiPayload } from '../lib/wifi.js';
import { saveBlob } from '../lib/utils.js';

const MODES = [{ value: 'url', label: 'URL' }, { value: 'text', label: 'Text' }, { value: 'wifi', label: 'Wi-Fi' }];
const LEVELS = [{ value: 'L', label: 'L (7%)' }, { value: 'M', label: 'M (15%)' }, { value: 'Q', label: 'Q (25%)' }, { value: 'H', label: 'H (30%)' }];
const SECURITY = [{ value: 'WPA', label: 'WPA/WPA2/WPA3' }, { value: 'WEP', label: 'WEP' }, { value: 'nopass', label: 'None' }];

function payloadOf({ mode, url, text, wifi }) {
  if (mode === 'url') return url.trim();
  if (mode === 'text') return text;
  return wifi.ssid ? wifiPayload(wifi) : '';
}

export default function QrCodeGenerator() {
  const [mode, setMode] = usePersistedState('qr.mode', 'url');
  const [url, setUrl] = useState('');
  const [text, setText] = useState('');
  const [wifi, setWifi] = useState({ ssid: '', password: '', security: 'WPA', hidden: false });
  const [size, setSize] = usePersistedState('qr.size', 512);
  const [level, setLevel] = usePersistedState('qr.level', 'M');
  const [fg, setFg] = usePersistedState('qr.fg', '#000000');
  const [bg, setBg] = usePersistedState('qr.bg', '#ffffff');
  const [image, setImage] = useState('');
  const [error, setError] = useState('');

  const payload = payloadOf({ mode, url, text, wifi });
  const options = useMemo(() => ({ errorCorrectionLevel: level, margin: 2, color: { dark: fg, light: bg } }), [level, fg, bg]);
  const contrast = contrastRatio(fg, bg);
  const inverted = luminance(fg) > luminance(bg);

  useEffect(() => {
    if (!payload) {
      setImage('');
      setError('');
      return undefined;
    }
    let alive = true;
    QRCode.toDataURL(payload, { ...options, width: size })
      .then((data) => { if (alive) { setImage(data); setError(''); } })
      .catch(() => { if (alive) { setImage(''); setError('That is too much data for a QR code. Shorten the text or lower the error correction level.'); } });
    return () => { alive = false; };
  }, [payload, options, size]);

  const downloadPng = async () => saveBlob(await (await fetch(image)).blob(), 'qr-code.png');
  const downloadSvg = async () => {
    const svg = await QRCode.toString(payload, { ...options, type: 'svg' });
    saveBlob(new Blob([svg], { type: 'image/svg+xml' }), 'qr-code.svg');
  };

  const setWifiField = (k) => (e) => setWifi({ ...wifi, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div>
        <Segmented label="Content type" options={MODES} value={mode} onChange={setMode} />
        <div className="mt-4 space-y-3">
          {mode === 'url' && (
            <Field label="Website address" htmlFor="qr-url">
              <input id="qr-url" type="url" inputMode="url" placeholder="https://example.com" value={url} onChange={(e) => setUrl(e.target.value)} className={inputClass} />
            </Field>
          )}
          {mode === 'text' && (
            <Field label="Text" htmlFor="qr-text">
              <textarea id="qr-text" rows={4} value={text} onChange={(e) => setText(e.target.value)} className={inputClass} />
            </Field>
          )}
          {mode === 'wifi' && (
            <>
              <Field label="Network name (SSID)" htmlFor="qr-ssid"><input id="qr-ssid" value={wifi.ssid} onChange={setWifiField('ssid')} className={inputClass} /></Field>
              <Segmented label="Security" options={SECURITY} value={wifi.security} onChange={(v) => setWifi({ ...wifi, security: v })} />
              {wifi.security !== 'nopass' && (
                <Field label="Password" htmlFor="qr-pass"><input id="qr-pass" value={wifi.password} onChange={setWifiField('password')} className={inputClass} autoComplete="off" /></Field>
              )}
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={wifi.hidden} onChange={setWifiField('hidden')} className="h-4 w-4 accent-indigo-600" /> Hidden network
              </label>
            </>
          )}
        </div>

        <Panel>
          <Field label={`Size: ${size} px`} htmlFor="qr-size" className="sm:col-span-2">
            <input id="qr-size" type="range" min="128" max="1024" step="64" value={size} onChange={(e) => setSize(Number(e.target.value))} className="mt-2 w-full accent-indigo-600" />
          </Field>
          <Segmented label="Error correction" options={LEVELS} value={level} onChange={setLevel} className="sm:col-span-2" />
          <Field label="Foreground" htmlFor="qr-fg"><input id="qr-fg" type="color" value={fg} onChange={(e) => setFg(e.target.value)} className="mt-2 h-9 w-full rounded border border-slate-300" /></Field>
          <Field label="Background" htmlFor="qr-bg"><input id="qr-bg" type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="mt-2 h-9 w-full rounded border border-slate-300" /></Field>
          {(contrast < 3 || inverted) && (
            <p className="text-sm text-amber-800 sm:col-span-2" role="alert">
              {inverted ? 'Light-on-dark codes fail in many scanners. Use a dark foreground on a light background.' : `Contrast is only ${contrast.toFixed(1)}:1. Aim for at least 3:1 so phones can scan it.`}
            </p>
          )}
        </Panel>
      </div>

      <div className="flex flex-col items-center justify-start">
        <div className="flex aspect-square w-full max-w-[320px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50">
          {image
            ? <img src={image} alt="Generated QR code" className="h-full w-full object-contain" />
            : <p className="px-4 text-center text-sm text-slate-600">Your QR code appears here.</p>}
        </div>
        <p className="mt-2 min-h-[1.25rem] text-sm text-red-700" role="alert">{error}</p>
        <div className="mt-2 flex gap-3">
          <button onClick={downloadPng} disabled={!image} className={buttonClass.primary}>Download PNG</button>
          <button onClick={downloadSvg} disabled={!image} className="rounded-lg bg-slate-900 px-5 py-2.5 font-semibold text-white hover:bg-slate-700 disabled:opacity-40">Download SVG</button>
        </div>
      </div>
    </div>
  );
}
