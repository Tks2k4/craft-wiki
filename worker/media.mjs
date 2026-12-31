// Stores wiki pictures in the MEDIA bucket. A picture's address holds a hash of its content, so an
// address never changes what it shows and pages of older versions keep their pictures.

const MAX_BYTES = 10 * 1024 * 1024;
const TYPES = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', avif: 'image/avif' };

const ascii = (bytes, start, end) => String.fromCharCode(...bytes.subarray(start, end));

// The file extension for the content, or null when it is not an accepted picture. SVG is left out
// because it can hold scripts.
export const pictureType = (bytes) => {
  if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 12) === 'WEBP') return 'webp';
  if (ascii(bytes, 0, 8) === '\x89PNG\r\n\x1a\n') return 'png';
  if (ascii(bytes, 0, 3) === '\xff\xd8\xff') return 'jpg';
  if (ascii(bytes, 4, 8) === 'ftyp') {
    // The box starts with its length; the main brand is at 8 and the compatible ones start at 16.
    const end = Math.min(new DataView(bytes.buffer, bytes.byteOffset).getUint32(0), bytes.length, 256);
    for (let at = 8; at + 4 <= end; at += 4) if (['avif', 'avis'].includes(ascii(bytes, at, at + 4))) return 'avif';
  }
  return null;
};

export const pictureName = (fileName) =>
  fileName
    .replace(/\.[^.]*$/, '')
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 200)
    .replace(/^-+|-+$/g, '') || 'picture';

const contentHash = async (bytes) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
    .slice(0, 6)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');

// Returns { status, body } for POST /api/media?app=<app>&name=<file name> with the picture as body.
export const storePicture = async (request, url, env) => {
  const refuse = (status, message) => ({ status, body: { message } });
  const app = url.searchParams.get('app') ?? '';
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(app)) return refuse(400, 'Name the app, for example app=photocraft');
  const tooLarge = refuse(413, 'Pictures can be up to 10 MB');
  if (Number(request.headers.get('Content-Length')) > MAX_BYTES) return tooLarge;
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length > MAX_BYTES) return tooLarge;
  const type = pictureType(bytes);
  if (!type) return refuse(415, 'Only WebP, PNG, JPEG and AVIF pictures can be uploaded');

  const name = pictureName(url.searchParams.get('name') ?? '');
  const key = `${app}/${name}-${await contentHash(bytes)}.${type}`;
  await env.MEDIA.put(key, bytes, {
    onlyIf: { etagDoesNotMatch: '*' },
    httpMetadata: { contentType: TYPES[type], cacheControl: 'public, max-age=31536000, immutable' },
  });
  const address = `${env.MEDIA_URL}/${key}`;
  return { status: 200, body: { url: address, markdown: `![${name.replaceAll('-', ' ')}](${address})` } };
};
