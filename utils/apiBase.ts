type ApiBaseOptions = {
  platform: string;
  configured?: string;
  browserHostname?: string;
  browserOrigin?: string;
  metroHost?: string;
};

export function resolveApiBase({ platform, configured, browserHostname, browserOrigin, metroHost }: ApiBaseOptions): string {
  const override = configured?.trim();
  if (override && !(platform === 'web' && browserOrigin?.startsWith('https://') && override.startsWith('http://'))) return override.replace(/\/+$/, '');

  if (platform === 'web' && browserOrigin?.startsWith('https://')) return browserOrigin + '/api';

  const metroHostname = metroHost?.split(':')[0];
  const host = platform === 'web'
    ? browserHostname || metroHostname || 'localhost'
    : metroHostname || (platform === 'android' ? '10.0.2.2' : 'localhost');
  return `http://${host}:4000`;
}
