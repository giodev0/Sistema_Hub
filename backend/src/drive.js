import { JWT } from 'google-auth-library';
import { HttpError } from './errors.js';
import { isCoord } from './permissions.js';

const FOLDER_URL = /^https:\/\/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([\w-]+)\/?(?:[?#].*)?$/i;
const FILES_URL = 'https://www.googleapis.com/drive/v3/files';
const FOLDER_TYPE = 'application/vnd.google-apps.folder';
const SCOPE = 'https://www.googleapis.com/auth/drive.metadata.readonly';

function makeDriveClient(credentials) {
  try {
    const { client_email: email, private_key: key } = JSON.parse(credentials);
    if (typeof email !== 'string' || !email || typeof key !== 'string' || !key) throw new Error();
    return new JWT({ email, key, scopes: [SCOPE] });
  } catch {
    throw new HttpError(503, 'A integração com o Google Drive ainda precisa ser configurada.');
  }
}

export function createDriveHandler({ pool, credentials, createClient = makeDriveClient }) {
  let client;
  return async function listDrive(req, res) {
    if (!isCoord(req.user)) throw new HttpError(403, 'Somente o coordenador pode listar a pasta do Hub.');
    if (!credentials) throw new HttpError(503, 'A integração com o Google Drive ainda precisa ser configurada.');

    const { pageToken } = req.query;
    if (pageToken !== undefined && (typeof pageToken !== 'string' || pageToken.length > 2048)) {
      throw new HttpError(400, 'Página de arquivos inválida.');
    }

    const [[settings]] = await pool.query("SELECT hub_drive_url FROM settings WHERE id = 'geral'");
    const folderId = settings?.hub_drive_url?.match(FOLDER_URL)?.[1];
    if (!folderId) throw new HttpError(409, 'Salve o link de uma pasta do Google Drive em Documentos.');

    client ??= createClient(credentials);
    const options = { timeout: 8000, retry: false };
    try {
      if (!pageToken) {
        const { data: folder } = await client.request({
          ...options, url: `${FILES_URL}/${folderId}`, params: { fields: 'mimeType,trashed', supportsAllDrives: true },
        });
        if (folder.mimeType !== FOLDER_TYPE || folder.trashed) {
          throw new HttpError(409, 'O link precisa apontar para uma pasta ativa no Google Drive.');
        }
      }
      const { data } = await client.request({
        ...options,
        url: FILES_URL,
        params: {
          q: `'${folderId}' in parents and trashed = false and mimeType != '${FOLDER_TYPE}'`,
          fields: 'nextPageToken,files(id,name,webViewLink)',
          pageSize: 100,
          pageToken,
          orderBy: 'name_natural',
          includeItemsFromAllDrives: true,
          supportsAllDrives: true,
        },
      });
      const files = (data.files || []).filter((file) => /^https:\/\/(?:drive|docs)\.google\.com\//i.test(file.webViewLink));
      res.set('Cache-Control', 'no-store').json({ files, nextPageToken: data.nextPageToken || null });
    } catch (error) {
      if (error instanceof HttpError) throw error;
      if ([403, 404].includes(error.response?.status)) {
        throw new HttpError(502, 'A integração não conseguiu acessar a pasta. Confira o compartilhamento e se a API do Drive está habilitada.');
      }
      throw new HttpError(502, 'Não foi possível consultar o Google Drive. Tente novamente.');
    }
  };
}
