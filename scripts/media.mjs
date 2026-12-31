// Uploads pictures from public/assets/uploads/ to the media bucket, writes their addresses into the
// pages that show them and removes the files:
//
//   npm run media -- public/assets/uploads/photocraft/layers.webp
//   npm run media -- public/assets/uploads/photocraft
//
// For pictures taken again under the name they were uploaded with, --replace puts the new address in
// place of the old one:
//
//   npm run media -- --replace public/assets/uploads/photocraft/layers.webp
//
// A picture that no page shows stays where it is. --check uploads and changes nothing, and exits
// with 2 when there are pictures to upload. --root <folder> works on another checkout of the wiki without running its code.
// The token comes from CRAFT_WIKI_TOKEN, from GitHub Actions in a workflow with `id-token: write`, or from
// `gh auth token`. Its owner needs write access to the repository.
import { execFileSync } from 'node:child_process';
import { readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { basename, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { appVisuals } from '../src/data/appVisuals.mjs';
import { pictureName } from '../worker/media.mjs';

const { values: options, positionals: names } = parseArgs({
  args: process.argv[1] && basename(process.argv[1]) === 'media.mjs' ? process.argv.slice(2) : [],
  options: { replace: { type: 'boolean', default: false }, check: { type: 'boolean', default: false }, root: { type: 'string' } },
  allowPositionals: true,
});
const root = options.root ? resolve(options.root) : fileURLToPath(new URL('..', import.meta.url));
const uploads = join(root, 'public/assets/uploads');
const source = join(root, 'src');
const site = process.env.CRAFT_WIKI_URL ?? 'https://craft.wiki';

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Names whose spelling in a page is certain. Spaces may appear as %20, and Markdown may escape _ . and -.
const plainName = /^[a-z0-9][\w .-]*\.(webp|png|jpe?g|avif)$/i;

const pathOf = ({ folder, file }) => `/assets/uploads/${folder && `${folder}/`}${file}`;

// Finds a picture's path where it is the whole target: between quotes or angle brackets, in a Markdown
// link, or as the rest of a line (frontmatter, link definitions), the last two with an optional title.
// Any other use, such as a query string or a longer name, does not match.
const pathPattern = (picture) => {
  const spelled = [...pathOf(picture)].map((char) => (char === ' ' ? '(?: |%20)' : `${/[_.-]/.test(char) ? '\\\\?' : ''}${escape(char)}`)).join('');
  const path = `(?:https://craft\\.wiki)?${spelled}`;
  const title = `(?:"[^"\\n]*"|'[^'\\n]*')`;
  return new RegExp(
    [
      `(?<=")${path}(?=")`,
      `(?<=')${path}(?=')`,
      `(?<=<)${path}(?=>)`,
      `(?<=\\]\\()${path}(?=(?:[ \\t]+${title})?[ \\t]*\\))`,
      `(?<=^[^\\n/]*[ \\t])${path}(?=(?:[ \\t]+${title})?[ \\t\\r]*$)`,
    ].join('|'),
    'gm',
  );
};

// Undoes percent encoding, HTML character references and Markdown escapes, to find a path in any spelling.
const loose = (text) =>
  text
    .replace(/&#(?:x([0-9a-f]{1,6})|(\d{1,7}));/gi, (reference, hex, decimal) => {
      const code = hex ? parseInt(hex, 16) : Number(decimal);
      return code <= 0x10ffff ? String.fromCodePoint(code) : reference;
    })
    .replace(/%([2-7][0-9a-f])/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replaceAll('\\', '');

const mentions = (texts, picture) => texts.some((text) => text.includes(pathOf(picture).slice(1)));

const addresses = (text, app, file) =>
  text.match(new RegExp(`https://media\\.craft\\.wiki/${escape(app)}/${pictureName(file)}-[0-9a-f]{12}\\.(?:webp|png|jpg|avif)`, 'g')) ?? [];

const heroReason = "it is the app's main picture, which the build draws into the Discord previews";

// Finds the app a picture belongs to and, with `replace`, the address it takes the place of. `pages` maps
// paths in src/content/docs/ to text, and `folder` is '' for a picture directly in public/assets/uploads/,
// where the editor puts pictures from people who cannot upload. Returns { skip } with the reason when the
// picture has to stay.
export function planPicture(pages, { folder, file }, replace = false) {
  if (!plainName.test(file)) return { skip: 'only WebP, PNG, JPEG and AVIF pictures can be uploaded, with names of the letters a to z, digits, spaces, - _ and . that start with a letter or digit' };
  if (appVisuals[folder]?.hero === file) return { skip: heroReason };
  const pattern = pathPattern({ folder, file });
  const shown = [...pages].filter(([, text]) => text.search(pattern) >= 0);
  const apps = new Set(folder ? [folder] : shown.map(([page]) => page.split(/[\\/]/)).map(([top, app]) => (top === 'apps' ? app : null)));
  const [app] = apps;
  if (shown.length) return apps.size === 1 && app ? { app } : { skip: "it is not shown by the pages of exactly one app; move it to that app's folder" };
  if (mentions([...pages.values()].map(loose), { folder, file })) return { skip: 'a page uses its path in a form this command does not change' };
  const earlier = new Set(replace && app ? [...pages.values()].flatMap((text) => addresses(text, app, file)) : []);
  if (earlier.size > 1) return { skip: `the pages show several pictures with this name:\n  ${[...earlier].join('\n  ')}` };
  return earlier.size ? { app, earlier: [...earlier][0] } : { skip: 'no page shows it' };
}

// Earlier addresses go first, so that none of them is an address this run has just written.
export function writeAddresses(pages, pictures) {
  for (const { earlier, url, ...picture } of pictures.toSorted((a, b) => Boolean(b.earlier) - Boolean(a.earlier))) {
    const target = earlier ?? pathPattern(picture);
    for (const [page, text] of pages) pages.set(page, text.replaceAll(target, () => url));
  }
}

const listFiles = async (argument) => {
  const path = resolve(argument);
  const paths = (await stat(path)).isDirectory()
    ? (await readdir(path, { withFileTypes: true })).filter((entry) => entry.isFile()).map(({ name }) => join(path, name))
    : [path];
  return paths.map((name) => {
    const parts = relative(uploads, name).split(sep);
    if (parts[0] === '..') throw new Error(`${name} is not in public/assets/uploads/<app>/`);
    const skip = parts.length > 2 && 'it is not directly in public/assets/uploads/<app>/';
    return [name, { path: name, folder: parts.length === 2 ? parts[0] : '', file: parts.at(-1), skip }];
  });
};

const readSource = async (folder, pattern) => {
  const names = (await readdir(folder, { recursive: true })).filter((name) => pattern.test(name));
  return new Map(await Promise.all(names.map(async (name) => [name, await readFile(join(folder, name), 'utf8')])));
};

// An identity token from GitHub Actions is valid for minutes, so each upload asks for its own.
const findToken = async () => {
  const { CRAFT_WIKI_TOKEN, ACTIONS_ID_TOKEN_REQUEST_URL: address, ACTIONS_ID_TOKEN_REQUEST_TOKEN: secret } = process.env;
  if (CRAFT_WIKI_TOKEN) return CRAFT_WIKI_TOKEN;
  if (!address) return execFileSync('gh', ['auth', 'token'], { encoding: 'utf8' }).trim();
  const response = await fetch(`${address}&audience=https://craft.wiki`, { headers: { Authorization: `Bearer ${secret}` } });
  if (!response.ok) throw new Error(`GitHub Actions gave no identity token (${response.status})`);
  return (await response.json()).value;
};

const upload = async ({ path, app, file }) => {
  const response = await fetch(`${site}/api/media?${new URLSearchParams({ app, name: file })}`, {
    method: 'POST',
    headers: { Authorization: `token ${await findToken()}` },
    body: await readFile(path),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`${file}: ${result.message ?? `upload failed (${response.status})`}`);
  return result.url;
};

const main = async ({ replace, check }) => {
  if (!names.length) throw new Error('Name the pictures or a folder in public/assets/uploads/');
  const files = new Map((await Promise.all(names.map(listFiles))).flat());
  const pagesFolder = join(source, 'content/docs');
  const pages = await readSource(pagesFolder, /\.mdx?$/);
  const before = new Map(pages);

  // The checkout may name a main picture that this script's own appVisuals does not have, such as a new app's.
  const visuals = await readFile(join(source, 'data/appVisuals.mjs'), 'utf8').catch(() => '');
  const isHero = ({ folder, file }) => folder && new RegExp(`(?<![\\w-])${escape(folder)}['"]?\\s*:\\s*\\{[^}]*\\bhero\\s*:\\s*['"\`]${escape(file)}['"\`]`).test(visuals);

  const pictures = [];
  for (const picture of files.values()) {
    const plan = picture.skip ? picture : isHero(picture) ? { skip: heroReason } : planPicture(pages, picture, replace);
    if (plan.skip) console.log(`${picture.file} stays: ${plan.skip}`);
    else if (plan.earlier && pictures.some(({ earlier }) => earlier === plan.earlier)) throw new Error(`${picture.file} and another picture would replace ${plan.earlier}`);
    else pictures.push({ ...picture, ...plan });
  }
  if (!pictures.length) return;
  if (check) {
    process.exitCode = 2;
    console.log(`${pictures.length} pictures are not uploaded:\n${pictures.map(({ path }) => `  ${relative(root, path)}`).join('\n')}`);
    return;
  }

  // Every upload finishes before a page changes, so a failed upload leaves the pages alone.
  for (const picture of pictures) picture.url = await upload(picture);
  writeAddresses(pages, pictures);
  for (const { file, earlier } of pictures) if (earlier) console.log(`${file} takes the place of ${earlier}`);
  const changed = [...pages].filter(([page, text]) => text !== before.get(page));
  for (const [page, text] of changed) await writeFile(join(pagesFolder, page), text);

  const rest = [...(await readSource(source, /\.(mdx?|astro|mjs|js|ts|css|json)$/)).values()].map(loose);
  for (const picture of pictures) {
    if (mentions(rest, picture)) console.log(`${picture.file} stays as well: something in src/ still uses its path`);
    else await rm(picture.path);
  }
  console.log(`Uploaded ${pictures.length} pictures and changed ${changed.length} pages`);
};

if (process.argv[1] && basename(process.argv[1]) === 'media.mjs') {
  await main(options).catch((error) => {
    console.error(`error: ${error.message}`);
    process.exitCode = 1;
  });
}
