// Uploads pictures dropped or pasted into a page's text to the media bucket. Sveltia links an <img>
// dropped from another web page by its address, so each uploaded picture is handed over as such a drop.
import { uploadPicture } from './media.js';

const TYPES = ['image/webp', 'image/png', 'image/jpeg', 'image/avif'];
// No upload right (a contributor working on a fork) or no bucket (a preview build): Sveltia adds the
// picture to the commit instead.
const COMMIT_INSTEAD = [401, 403, 404, 503];

let handingOver = false;

const drop = (editor, fill) => {
  const dataTransfer = new DataTransfer();
  fill(dataTransfer);
  handingOver = true;
  editor.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer }));
  handingOver = false;
};

// Sveltia adds a picture at the cursor, so the cursor goes to where the picture was dropped.
const moveCursor = (editor, { clientX, clientY }) => {
  const position = document.caretPositionFromPoint?.(clientX, clientY);
  const range = position ? null : document.caretRangeFromPoint?.(clientX, clientY);
  const node = position?.offsetNode ?? range?.startContainer;
  if (node && editor.contains(node)) getSelection().collapse(node, position?.offset ?? range.startOffset);
};

let active = 0;
const status = document.createElement('div');
status.setAttribute('role', 'status');
status.style.cssText = 'position:fixed;inset:auto 1rem 1rem auto;z-index:9999;padding:.6rem 1rem;border-radius:.4rem;background:#b9cbff;color:#111217;font:14px system-ui,sans-serif';

// Browsers name every pasted picture image.png, which would clash in a commit.
const named = (file) =>
  file.name === 'image.png'
    ? new File([file], `pasted-${new Date().toISOString().slice(0, 19).replace(/\D/g, '')}.png`, { type: file.type })
    : file;

const upload = async (app, editor, files, alt) => {
  const view = location.hash;
  const isOpen = () => editor.isConnected && location.hash === view;
  status.textContent = files.length > 1 ? `Uploading ${files.length} pictures…` : 'Uploading picture…';
  document.body.append(status);
  active += 1;
  const errors = [];
  for (const file of files) {
    try {
      const { url } = await uploadPicture(app, file);
      if (!isOpen()) throw new Error(`you left the page during the upload. The picture is at ${url}`);
      const img = document.createElement('img');
      img.setAttribute('src', url);
      img.setAttribute('alt', alt);
      drop(editor, (data) => data.setData('text/html', img.outerHTML));
    } catch (error) {
      if (COMMIT_INSTEAD.includes(error.status) && isOpen()) drop(editor, (data) => data.items.add(file));
      else errors.push(`${file.name}: ${error.message}`);
    }
  }
  active -= 1;
  if (!active) status.remove();
  if (errors.length) alert(`These pictures were not added:\n${errors.join('\n')}`);
};

const intercept = (event) => {
  if (handingOver) return;
  const editor = event.target instanceof Element && event.target.closest('.lexical-root');
  const app = location.hash.match(/^#\/collections\/([^/?]+)/)?.[1];
  const data = event.dataTransfer ?? event.clipboardData;
  const files = [...(data?.files ?? [])];
  if (!editor?.isContentEditable || !app || !files.length || !files.every(({ type }) => TYPES.includes(type))) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (event.type === 'drop') moveCursor(editor, event);
  // A picture copied from a web page comes with its <img>, which holds the description.
  const source = new DOMParser().parseFromString(data.getData('text/html'), 'text/html').querySelector('img');
  upload(app, editor, files.map(named), files.length === 1 ? (source?.alt ?? '') : '');
};

window.addEventListener('drop', intercept, true);
window.addEventListener('paste', intercept, true);
