// Recursos disponíveis na interface e integrações que ainda dependem do backend.

export const INTEGRATIONS = {
  drive: {
    nome: 'Google Drive',
    conectada: false,
    funcionaHoje: 'Links de pastas e arquivos do Drive são salvos e abertos direto pelo sistema.',
    pendente: 'Criar pastas padronizadas e enviar arquivos automaticamente (Drive API + OAuth no backend).',
  },
  calendar: {
    nome: 'Google Calendar',
    conectada: false,
    funcionaHoje: 'Agendamentos ficam registrados no sistema; o botão "Adicionar ao Google Agenda" abre o evento pré-preenchido.',
    pendente: 'Enviar convites automaticamente com link do Meet (Calendar API no backend).',
  },
  sheets: {
    nome: 'Google Planilhas',
    conectada: false,
    funcionaHoje: 'Importação de notas de IRL por arquivo CSV ou por link de planilha publicada na web (CSV).',
    pendente: 'Sincronização automática com a planilha privada do Hub (Sheets API + conta de serviço).',
  },
  gmail: {
    nome: 'Gmail',
    conectada: false,
    funcionaHoje: 'Links "mailto" para contato rápido.',
    pendente: 'Notificações automáticas por e-mail (Gmail API).',
  },
  sympla: {
    nome: 'Sympla',
    conectada: false,
    funcionaHoje: 'Inscrições e presenças de workshops registradas manualmente.',
    pendente: 'Importar inscrições e check-ins do Sympla.',
  },
};

/** Monta o link "Adicionar ao Google Agenda" (template público do Google, não requer API). */
export function googleCalendarLink({ titulo, data, hora = '09:00', duracaoMin = 35, descricao = '', local = '' }) {
  const [y, m, d] = data.split('-').map(Number);
  const [hh, mm] = hora.split(':').map(Number);
  const start = new Date(y, m - 1, d, hh, mm);
  const end = new Date(start.getTime() + duracaoMin * 60000);
  const fmt = (dt) => dt.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: titulo,
    dates: `${fmt(start)}/${fmt(end)}`,
    details: descricao,
    location: local,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Converte um link do Google Planilhas em URL de exportação CSV.
 * Só funciona para planilhas publicadas na web ("Arquivo > Compartilhar > Publicar na Web") ou
 * compartilhadas como "qualquer pessoa com o link". Planilhas privadas exigem a Sheets API no backend.
 */
export function sheetsCsvUrl(link) {
  if (!link) return null;
  if (/output=csv/.test(link)) return link;
  const pub = link.match(/\/spreadsheets\/d\/e\/([\w-]+)/);
  if (pub) return `https://docs.google.com/spreadsheets/d/e/${pub[1]}/pub?output=csv`;
  const id = link.match(/\/spreadsheets\/d\/([\w-]+)/);
  if (!id) return null;
  const gid = link.match(/[#&?]gid=(\d+)/);
  return `https://docs.google.com/spreadsheets/d/${id[1]}/export?format=csv${gid ? `&gid=${gid[1]}` : ''}`;
}
