import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { planPicture, writeAddresses } from './media.mjs';

const url = 'https://media.craft.wiki/photocraft/layers-aaaaaaaaaaaa.webp';
const old = 'https://media.craft.wiki/photocraft/layers-bbbbbbbbbbbb.png';
const page = 'apps/photocraft/a.md';
// Plans and rewrites one page; the text comes back unchanged when the picture has to stay.
const run = (text, file = 'Layers.webp', { folder = 'photocraft', replace = false } = {}) => {
  const pages = new Map([[page, text]]);
  const plan = planPicture(pages, { folder, file }, replace);
  if (!plan.skip) writeAddresses(pages, [{ folder, file, url, ...plan }]);
  return { ...plan, text: pages.get(page) };
};
const base = '/assets/uploads/photocraft/';

const wraps = [
  (p) => `![x](${p})`, (p) => `![x](${p} "A (1) title")![y](${p})`, (p) => `![it's](<${p}>)`, (p) => `<img alt="it's" src="${p}">`,
  (p) => `<img src='${p}'>`, (p) => `<Picture src={"${p}"} />`, (p) => `cover: ${p}`, (p) => `cover: ${p}\r\ntitle: x`, (p) => `[x]: ${p} 'Title'`,
];

test('every certain way a page writes a path becomes the address', () => {
  const files = { 'Layers.webp': ['Layers.webp', 'Layers\\.webp'], 'my_big layers.png': ['my_big%20layers.png', 'my\\_big%20layers.png', 'my_big layers.png'], 'A-1.JPG': ['A-1.JPG'] };
  for (const [file, forms] of Object.entries(files)) {
    for (const path of forms.flatMap((form) => [base + form, `https://craft.wiki${base}${form}`])) {
      for (const wrap of wraps) assert.equal(run(wrap(path), file).text, wrap(url), wrap(path));
    }
  }
});

test('a picture whose path appears in any other form stays, and so does the page', () => {
  const forms = [
    'Layers.webp?v=2', 'Layers.webp#a', 'Layers.webp copy.webp', 'Layers.webp%20copy.webp', 'Layers.webp@2x.webp', 'Layers.webp(1).webp', 'Layers.webp (1).webp',
    'Layers.webp.png', '%4cayers.webp', 'L&#97;yers.webp', 'L&#x61;yers.webp', 'Lay\\ers.webp',
  ];
  for (const text of [...forms.flatMap((form) => wraps.map((wrap) => wrap(base + form))), `See ${base}Layers.webp.`, `![x](https://example.com${base}Layers.webp)`, `srcset="${base}Layers.webp 2x"`]) {
    const { skip, text: after } = run(text);
    assert.equal(after, text);
    assert.match(skip, /form this command does not change/, text);
  }
});

test('other pictures and names that pages can spell in many ways stay', () => {
  for (const path of [`${base}Big-Layers.webp`, '/assets/uploads/vectorcraft/Layers.webp', '/assets/uploads/Layers.webp', old]) {
    for (const wrap of wraps) assert.deepEqual(run(wrap(path)), { skip: 'no page shows it', text: wrap(path) });
  }
  for (const file of ['a%20b.png', 'x (1).png', "x's.png", 'a&b.png', 'é.png', 'レイヤー.png', '_.png', 'a.gif']) {
    assert.match(run(`![x](${base}${file})`, file, { replace: true }).skip, /letters a to z/, file);
  }
});

test('an uploaded address changes only with --replace, and only when the name stands for one picture', () => {
  const other = old.replace('bbbb', 'cccc');
  const again = { replace: true };
  assert.equal(run(`![x](${old}) ![y](${base}Layers.webp)`).text, `![x](${old}) ![y](${url})`);
  assert.equal(run(`![x](${old}) ![y](${base}Layers.webp)`, undefined, again).text, `![x](${old}) ![y](${url})`);
  assert.equal(run(`![x](${old}) ![y](${old})`, undefined, again).text, `![x](${url}) ![y](${url})`);
  assert.match(run(`![x](${old}) ![y](${other})`, undefined, again).skip, /several pictures/);
  assert.match(run('![x](https://media.craft.wiki/photocraft/layers-panel-bbbbbbbbbbbb.webp)', undefined, again).skip, /no page/);
  assert.match(run(`![x](${old}) <img src="${base}Layers.webp?v=2">`, undefined, again).skip, /form this command/);
});

test('a new picture with the content of an earlier one keeps its address when that one is replaced', () => {
  const pages = new Map([[page, `![a](${old}) ![b](${base}Layers.png)`]]);
  writeAddresses(pages, [{ folder: 'photocraft', file: 'Layers.png', url: old }, { folder: 'photocraft', file: 'layers.png', url, earlier: old }]);
  assert.equal(pages.get(page), `![a](${url}) ![b](${old})`);
});

test('a picture outside the app folders belongs to the one app whose pages show it', () => {
  const text = '![x](/assets/uploads/My%20Layers.png)';
  const loose = { folder: '', file: 'My Layers.png' };
  assert.equal(run(text, loose.file, loose).text, `![x](${url})`);
  assert.match(planPicture(new Map([['apps/a/x.md', text], ['apps/b/x.md', text]]), loose).skip, /one app/);
  assert.match(planPicture(new Map([['index.mdx', text]]), loose).skip, /one app/);
  assert.match(planPicture(new Map(), loose, true).skip, /no page/);
});

test("an app's main picture stays", () => {
  assert.match(run(`![x](${base}hero.webp)`, 'hero.webp').skip, /main picture/);
});

test('in a workflow the command works on another checkout: --check lists its pictures, and without it they are uploaded with an identity token', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'wiki-media-'));
  const seen = [];
  const server = createServer((request, response) => {
    seen.push([request.url, request.headers.authorization]);
    response.end(JSON.stringify(request.url.startsWith('/identity') ? { value: 'eyJ.x.y' } : { url }));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => Promise.all([rm(root, { recursive: true }), server.close()]));
  const uploads = 'public/assets/uploads/photocraft';
  const text = `![x](${base}Layers.webp)`;
  const files = { [`src/content/docs/${page}`]: text, [`${uploads}/Layers.webp`]: 'x', [`${uploads}/deep/a.webp`]: 'x', [`${uploads}/$(id)'s.webp`]: 'x', 'public/assets/uploads/newcraft/main.webp': 'x', 'src/content/docs/apps/newcraft/a.md': '![x](/assets/uploads/newcraft/main.webp)', 'src/data/appVisuals.mjs': "throw new Error('run');\n  oldcraft: { hero: 'Layers.webp' },\n  newcraft: {\n    name: 'New',\n    hero: `main.webp`,\n  }," };
  for (const [file, content] of Object.entries(files)) {
    await mkdir(dirname(join(root, file)), { recursive: true });
    await writeFile(join(root, file), content);
  }
  const site = `http://127.0.0.1:${server.address().port}`;
  const env = { ...process.env, CRAFT_WIKI_TOKEN: '', CRAFT_WIKI_URL: site, ACTIONS_ID_TOKEN_REQUEST_URL: `${site}/identity?v=1`, ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'secret' };
  const pictures = Object.keys(files).filter((file) => file.startsWith('public/')).map((file) => join(root, file));
  const script = fileURLToPath(new URL('media.mjs', import.meta.url));
  const command = (...options) =>
    new Promise((resolve) => execFile('node', [script, '--root', root, ...options, ...pictures], { env }, (error, stdout, stderr) => resolve({ code: error?.code ?? 0, stdout, stderr })));

  const checked = await command('--check', '--replace');
  assert.equal(checked.code, 2);
  assert.match(checked.stdout, /1 pictures are not uploaded:\n  public\/assets\/uploads\/photocraft\/Layers\.webp\n$/);
  assert.match(checked.stdout, /main\.webp stays: it is the app's main picture/);
  assert.match(checked.stdout, /a\.webp stays: it is not directly in/);
  assert.deepEqual(seen, []);
  assert.equal(await readFile(join(root, `src/content/docs/${page}`), 'utf8'), text);

  assert.equal((await command('--replace')).code, 0);
  assert.deepEqual(seen, [['/identity?v=1&audience=https://craft.wiki', 'Bearer secret'], ['/api/media?app=photocraft&name=Layers.webp', 'token eyJ.x.y']]);
  assert.equal(await readFile(join(root, `src/content/docs/${page}`), 'utf8'), `![x](${url})`);
  assert.deepEqual((await readdir(join(root, uploads))).sort(), ["$(id)'s.webp", 'deep']);
});
