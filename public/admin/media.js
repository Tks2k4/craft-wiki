// Uploads a picture to the media bucket with the editor's sign-in, which Sveltia keeps here.
export const editorToken = () => {
  try {
    return JSON.parse(localStorage.getItem('sveltia-cms.user'))?.token ?? null;
  } catch {
    return null;
  }
};

export async function uploadPicture(app, file) {
  const response = await fetch(`/api/media?${new URLSearchParams({ app, name: file.name })}`, {
    method: 'POST',
    headers: { Authorization: `token ${editorToken()}` },
    body: file,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw Object.assign(new Error(result.message ?? `The upload failed (${response.status})`), { status: response.status });
  }
  return result;
}
