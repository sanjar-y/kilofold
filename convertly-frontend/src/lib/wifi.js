const escapeWifi = (s) => s.replace(/([\\;,:"])/g, '\\$1');

/** Builds the WIFI: payload understood by iOS and Android camera apps. */
export const wifiPayload = ({ ssid, password, security, hidden }) =>
  `WIFI:T:${security};S:${escapeWifi(ssid)};${security === 'nopass' ? '' : `P:${escapeWifi(password)};`}${hidden ? 'H:true;' : ''};`;
