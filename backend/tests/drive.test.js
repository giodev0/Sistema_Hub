import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDriveHandler } from '../src/drive.js';

test('protege a pasta do Drive com o perfil de coordenador', async () => {
  const list = createDriveHandler({});
  await assert.rejects(() => list({ user: { perfil: 'analista' } }), { status: 403 });
  await assert.rejects(() => list({ user: { perfil: 'coordenador' } }), { status: 503 });
});

test('lista arquivos da pasta cadastrada e passa a página seguinte', async () => {
  const calls = [];
  const file = { id: 'arquivo-1', name: 'Ata.pdf', webViewLink: 'https://drive.google.com/file/d/arquivo-1/view' };
  const list = createDriveHandler({
    credentials: 'teste',
    pool: { query: async () => [[{ hub_drive_url: 'https://drive.google.com/drive/folders/pasta-1?usp=sharing' }]] },
    createClient: () => ({
      async request(options) {
        calls.push(options);
        if (options.url.endsWith('/pasta-1')) return { data: { mimeType: 'application/vnd.google-apps.folder' } };
        return { data: { files: [file, { name: 'Sem link' }], nextPageToken: 'pagina-2' } };
      },
    }),
  });
  const user = { perfil: 'coordenador' };
  let result;
  const res = { set() { return this; }, json(data) { result = data; } };
  await list({ user, query: {} }, res);
  assert.equal(calls.length, 2);
  assert.match(calls[1].params.q, /^'pasta-1' in parents and trashed = false/);
  assert.deepEqual(result, { files: [file], nextPageToken: 'pagina-2' });
  await list({ user, query: { pageToken: 'pagina-2' } }, res);
  assert.equal(calls[2].params.pageToken, 'pagina-2');
});
