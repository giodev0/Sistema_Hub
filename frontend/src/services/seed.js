// Dados FICTÍCIOS de demonstração (modo local). Datas são relativas ao dia de hoje para que o painel
// sempre mostre um mês "vivo". Nomes da equipe seguem o protótipo; startups, founders e mentores são exemplos.
import { toISODate } from '../utils/format';

const DRIVE_DEMO = 'https://drive.google.com/drive/my-drive';

/** Data relativa a hoje, ajustada para dia útil (sábado volta para sexta, domingo vai para segunda). */
function rel(days, base = new Date()) {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  if (d.getDay() === 6) d.setDate(d.getDate() - 1);
  if (d.getDay() === 0) d.setDate(d.getDate() + 1);
  return toISODate(d);
}
const relDT = (days, hh = 10, mm = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hh, mm, 0, 0);
  return d.toISOString();
};

export function buildSeed() {
  const users = [
    { id: 'u_rodrigo', nome: 'Rodrigo Batista', email: 'rodrigo.batista@edu.unifor.br', perfil: 'coordenador', trilhas: ['pre_aceleracao', 'aceleracao', 'incubacao'], status: 'ativo', ultimoAcesso: relDT(0, 14, 22) },
    { id: 'u_ligia', nome: 'Ligia Ribeiro', email: 'ligia.ribeiro@edu.unifor.br', perfil: 'analista', trilhas: ['aceleracao', 'incubacao'], status: 'ativo', ultimoAcesso: relDT(0, 13, 56) },
    { id: 'u_sophia', nome: 'Sophia Ponte', email: 'sophia.ponte@edu.unifor.br', perfil: 'analista', trilhas: ['pre_aceleracao'], status: 'ativo', ultimoAcesso: relDT(-1, 18, 13) },
    { id: 'u_giovana', nome: 'Giovana Fernandes', email: 'giovana.fernandes@edu.unifor.br', perfil: 'bolsista', trilhas: ['aceleracao', 'incubacao'], status: 'ativo', ultimoAcesso: relDT(0, 11, 7) },
    { id: 'u_julia', nome: 'Julia', email: 'julia@edu.unifor.br', perfil: 'bolsista', trilhas: ['pre_aceleracao'], status: 'ativo', ultimoAcesso: relDT(-2, 9, 40) },
  ];

  const ciclos = [
    {
      id: 'c_2026', nome: '2026-2027', inicio: '2026-08-12', fim: '2027-08-11', atual: true,
      demoDay: { data: '2027-08-07', local: 'Unifor Hub', startupsPrevistas: 8, materialUrl: '' },
    },
  ];

  const marcos = [
    { id: 'm1', cicloId: 'c_2026', tipo: 'inicio', titulo: 'Início do ciclo', data: '2026-08-12', descricao: 'Startups aprovadas importadas via CSV.' },
    { id: 'm2', cicloId: 'c_2026', tipo: 'palestra', titulo: 'Aula inaugural: inovação aberta com mantenedores', data: '2026-08-26', descricao: 'Palestra com convidados da M. Dias Branco e da Unimed.' },
    { id: 'm3', cicloId: 'c_2026', tipo: 'irl', titulo: 'IRL — 1ª aplicação', data: '2026-09-15', descricao: 'Setembro a outubro de 2026.' },
    { id: 'm4', cicloId: 'c_2026', tipo: 'okr', titulo: 'Revisão semestral de OKRs', data: '2027-02-10', descricao: 'Fevereiro de 2027.' },
    { id: 'm5', cicloId: 'c_2026', tipo: 'demoday', titulo: 'Demo Day', data: '2027-08-07', descricao: 'Material e participantes a definir.' },
  ];

  const S = (id, nome, cnpj, segmento, trilha, residencia, responsavelId, dataEntrada) => ({
    id, nome, cnpj, segmento, trilha, residencia, responsavelId, dataEntrada, cicloId: 'c_2026',
    descontinuada: false, driveFolderUrl: DRIVE_DEMO, contratoUrl: DRIVE_DEMO,
    descricao: '',
  });
  const startups = [
    { ...S('s_ecomobi', 'EcoMobi', '12.345.678/0001-90', 'Mobilidade urbana', 'aceleracao', 'residente', 'u_ligia', '2026-08-12'), descricao: 'Plataforma de micromobilidade compartilhada para campi e centros urbanos.' },
    { ...S('s_agrolink', 'AgroLink', '46.221.009/0001-10', 'Agtech', 'incubacao', 'nao_residente', 'u_ligia', '2026-08-12'), descricao: 'Rastreabilidade da cadeia de grãos para pequenos produtores.' },
    { ...S('s_alfa', 'Alfa Health', '', 'Healthtech', 'pre_aceleracao', 'nao_residente', 'u_sophia', '2026-08-12'), descricao: 'Triagem digital para atenção primária.' },
    { ...S('s_nexopay', 'NexoPay', '19.455.203/0001-70', 'Fintech', 'aceleracao', 'residente', 'u_ligia', '2026-08-12'), descricao: 'Pagamentos recorrentes para pequenos negócios.' },
    { ...S('s_solarview', 'SolarView', '31.002.119/0001-17', 'Energia', 'incubacao', 'residente', 'u_ligia', '2026-08-12'), descricao: 'Monitoramento de usinas solares de pequeno porte.' },
    { ...S('s_mentora', 'MentoraEdu', '', 'Edtech', 'pre_aceleracao', 'residente', 'u_sophia', '2026-08-12'), descricao: 'Tutoria por IA para o ensino médio público.' },
    { ...S('s_caju', 'CajuTech', '', 'Foodtech', 'pre_aceleracao', 'residente', 'u_sophia', '2026-08-12'), descricao: 'Aproveitamento integral do caju na indústria alimentícia.' },
    { ...S('s_vitta', 'VittaCare', '27.884.310/0001-55', 'Healthtech', 'aceleracao', 'nao_residente', 'u_ligia', '2026-08-12'), descricao: 'Acompanhamento remoto de pacientes crônicos.' },
  ];

  const F = (id, startupId, nome, cargo, email, telefone) => ({ id, startupId, nome, cargo, email, telefone, foto: '' });
  const founders = [
    F('f1', 's_ecomobi', 'Marina Costa', 'CEO', 'marina@ecomobi.exemplo.com', '85991234567'),
    F('f2', 's_ecomobi', 'Lucas Mendes', 'CTO', 'lucas@ecomobi.exemplo.com', '85992345678'),
    F('f3', 's_agrolink', 'Pedro Alencar', 'CEO', 'pedro@agrolink.exemplo.com', '85993456789'),
    F('f4', 's_alfa', 'Beatriz Lima', 'CEO', 'beatriz@alfahealth.exemplo.com', '85994567890'),
    F('f5', 's_nexopay', 'Rafael Sousa', 'CEO', 'rafael@nexopay.exemplo.com', '85995678901'),
    F('f6', 's_solarview', 'Camila Rocha', 'CEO', 'camila@solarview.exemplo.com', '85996789012'),
    F('f7', 's_mentora', 'Thiago Brito', 'CEO', 'thiago@mentora.exemplo.com', '85997890123'),
    F('f8', 's_caju', 'Ana Paula Freitas', 'CEO', 'ana@cajutech.exemplo.com', '85998901234'),
    F('f9', 's_vitta', 'Eduardo Holanda', 'CEO', 'eduardo@vittacare.exemplo.com', '85999012345'),
  ];

  const ata = (decisoes, encaminhamentos, pendencias = '') => ({ presenca: 'presente', decisoes, encaminhamentos, pendencias, ataUrl: DRIVE_DEMO });
  const falta = (justificativa = '') => ({ presenca: justificativa ? 'falta_justificada' : 'falta', justificativa, decisoes: '', encaminhamentos: '', pendencias: '', ataUrl: '' });
  const C = (id, startupId, d, hora, responsavelId, formato, status, extra = {}) => ({
    id, startupId, data: rel(d), hora, responsavelId, formato, pauta: 'Retomada dos encaminhamentos do último checkpoint e novas demandas.', status, ata: null, ...extra,
  });
  const checkpoints = [
    C('ck1', 's_ecomobi', -62, '10:00', 'u_ligia', 'Google Meet', 'falta', { ata: falta() }),
    C('ck2', 's_ecomobi', -33, '10:00', 'u_ligia', 'Google Meet', 'falta', { ata: falta('Founder em viagem') }),
    C('ck3', 's_ecomobi', -6, '10:00', 'u_ligia', 'Google Meet', 'concluido', { ata: ata('Priorizar piloto com 2 empresas.', 'Enviar proposta comercial à M. Dias Branco.', 'Atualizar pitch') }),
    C('ck4', 's_ecomobi', 14, '10:00', 'u_ligia', 'Google Meet', 'agendado'),
    C('ck5', 's_agrolink', -35, '14:00', 'u_ligia', 'Presencial', 'concluido', { ata: ata('Validar MVP com cooperativa.', 'Agendar visita técnica.') }),
    C('ck6', 's_agrolink', 2, '14:00', 'u_giovana', 'Presencial', 'agendado'),
    C('ck7', 's_alfa', -40, '11:00', 'u_sophia', 'Google Meet', 'falta', { ata: falta() }),
    C('ck8', 's_alfa', -12, '11:00', 'u_sophia', 'Google Meet', 'falta', { ata: falta() }),
    C('ck9', 's_alfa', 5, '11:00', 'u_julia', 'Google Meet', 'agendado'),
    C('ck10', 's_nexopay', -30, '09:30', 'u_ligia', 'Google Meet', 'concluido', { ata: ata('Migração para Aceleração confirmada.', 'Definir OKRs do semestre.') }),
    C('ck11', 's_nexopay', -3, '09:30', 'u_ligia', 'Google Meet', 'concluido', { ata: ata('OKRs validados.', 'Contratar 1 dev.') }),
    C('ck12', 's_solarview', -28, '15:00', 'u_ligia', 'Presencial', 'concluido', { ata: ata('Pivot do canal de vendas.', 'Mapear integradores.') }),
    C('ck13', 's_solarview', -8, '15:00', 'u_giovana', 'Presencial', 'concluido', { ata: ata('Canal de integradores validado.', 'Fechar 3 contratos.') }),
    C('ck14', 's_mentora', -9, '16:00', 'u_sophia', 'Presencial', 'concluido', { ata: ata('Definida persona principal.', 'Rodar 10 entrevistas.') }),
    C('ck15', 's_caju', 1, '10:30', 'u_julia', 'Presencial', 'agendado'),
    C('ck16', 's_vitta', -4, '17:00', 'u_ligia', 'Google Meet', 'concluido', { ata: ata('Parceria com Unimed em discussão.', 'Preparar proposta de piloto.') }),
    C('ck17', 's_vitta', 20, '17:00', 'u_ligia', 'Google Meet', 'agendado'),
  ];

  const I = (id, startupId, semestre, data, s, documentoUrl = DRIVE_DEMO) => ({
    id, startupId, semestre, data,
    scores: { mercado: s[0], produto: s[1], equipe: s[2], modeloNegocio: s[3], escalabilidade: s[4] },
    observacoes: {}, documentoUrl, origem: 'manual', autorId: 'u_ligia',
  });
  const irls = [
    I('i1', 's_ecomobi', '2025.2', '2025-09-20', [5.2, 4.9, 4.6, 4.3, 4.5]),
    I('i2', 's_ecomobi', '2026.1', '2026-03-18', [6.6, 6.3, 6.0, 5.6, 6.0]),
    I('i3', 's_ecomobi', '2026.2', rel(-27), [7.8, 7.1, 6.5, 6.1, 6.6]),
    I('i4', 's_agrolink', '2026.2', rel(-20), [7.9, 7.6, 7.2, 7.1, 7.2]),
    I('i5', 's_alfa', '2026.2', rel(-25), [5.4, 5.1, 4.8, 4.5, 4.7]),
    I('i6', 's_nexopay', '2026.1', '2026-04-02', [5.5, 5.4, 5.6, 4.9, 5.1]),
    I('i7', 's_nexopay', '2026.2', rel(-15), [6.4, 6.2, 6.1, 5.8, 6.0]),
    I('i8', 's_solarview', '2026.2', rel(-22), [8.3, 8.1, 7.9, 7.8, 7.9]),
  ];

  const okrs = [
    { id: 'o1', startupId: 's_ecomobi', semestre: '2026.2', numero: 1, titulo: 'Validar expansão comercial para a Região Nordeste', responsavel: 'Marina Costa', prazo: '2026-12-15', status: 'em_andamento', krs: [{ id: 'k1', descricao: 'Fechar 5 pilotos com empresas parceiras', progresso: 75 }, { id: 'k2', descricao: 'Atingir 2.000 usuários ativos', progresso: 72 }] },
    { id: 'o2', startupId: 's_ecomobi', semestre: '2026.2', numero: 2, titulo: 'Estruturar operação para escala', responsavel: 'Lucas Mendes', prazo: '2026-12-20', status: 'atencao', krs: [{ id: 'k3', descricao: 'Documentar 100% dos processos críticos', progresso: 45 }, { id: 'k4', descricao: 'Reduzir tempo médio de onboarding', progresso: 50 }] },
    { id: 'o3', startupId: 's_ecomobi', semestre: '2026.2', numero: 3, titulo: 'Preparar rodada pré-seed', responsavel: 'Marina Costa', prazo: '2027-02-28', status: 'em_andamento', krs: [{ id: 'k5', descricao: 'Data room completo', progresso: 40 }, { id: 'k6', descricao: '10 reuniões com investidores', progresso: 30 }] },
    { id: 'o4', startupId: 's_nexopay', semestre: '2026.2', numero: 1, titulo: 'Chegar a 300 clientes pagantes', responsavel: 'Rafael Sousa', prazo: '2026-12-10', status: 'em_andamento', krs: [{ id: 'k7', descricao: 'CAC abaixo de R$ 180', progresso: 60 }, { id: 'k8', descricao: 'Churn mensal < 3%', progresso: 55 }] },
  ];

  const mentors = [
    { id: 'mt1', nome: 'Daniel Meireles', email: 'daniel.meireles@exemplo.com', whatsapp: '85988887777', vinculo: 'Especialista externo voluntário', area: 'Growth', expertises: ['Go-to-market', 'SaaS'], status: 'ativo', foto: '' },
    { id: 'mt2', nome: 'Mariana Rocha', email: 'mariana.rocha@exemplo.com', whatsapp: '85987776666', vinculo: 'Professor Unifor', area: 'Produto', expertises: ['UX', 'Discovery'], status: 'ativo', foto: '' },
    { id: 'mt3', nome: 'Felipe Castro', email: 'felipe.castro@exemplo.com', whatsapp: '85986665555', vinculo: 'Especialista externo voluntário', area: 'Finanças', expertises: ['Captação', 'Valuation'], status: 'ativo', foto: '' },
  ];

  const MT = (id, mentorId, startupId, d, hora, necessidade, status, observacoes = '') => ({ id, mentorId, startupId, data: rel(d), hora, necessidade, status, observacoes, formato: 'Online' });
  const mentorias = [
    MT('me1', 'mt1', 's_agrolink', -50, '10:00', 'Estratégia de entrada em cooperativas', 'realizada'),
    MT('me2', 'mt1', 's_ecomobi', -20, '10:00', 'Precificação B2B', 'realizada', 'Sugeriu modelo por assento.'),
    MT('me3', 'mt1', 's_agrolink', 1, '10:00', 'Mentoria de Growth', 'agendada'),
    MT('me4', 'mt2', 's_mentora', -45, '14:00', 'Discovery com alunos', 'realizada'),
    MT('me5', 'mt2', 's_alfa', -30, '14:00', 'Jornada do paciente', 'realizada'),
    MT('me6', 'mt2', 's_nexopay', -7, '15:00', 'Onboarding do lojista', 'realizada'),
    MT('me7', 'mt2', 's_mentora', -2, '14:00', 'Testes de usabilidade', 'realizada'),
    MT('me8', 'mt3', 's_solarview', -10, '16:00', 'Modelagem financeira', 'realizada'),
    MT('me9', 'mt3', 's_ecomobi', 9, '16:00', 'Valuation para pré-seed', 'agendada'),
  ];

  const workshops = [
    { id: 'w1', cicloId: 'c_2026', tema: 'Canvas de modelo de negócio na prática', facilitador: 'Mariana Rocha', data: rel(-40), hora: '18:30', formato: 'presencial', local: 'Auditório Hub', trilhas: ['pre_aceleracao', 'aceleracao', 'incubacao'], materialUrl: DRIVE_DEMO, inscritos: ['s_ecomobi', 's_agrolink', 's_alfa', 's_nexopay', 's_solarview', 's_mentora', 's_caju', 's_vitta'], presencas: ['s_ecomobi', 's_agrolink', 's_nexopay', 's_solarview', 's_mentora', 's_caju'], presencaAberta: false },
    { id: 'w2', cicloId: 'c_2026', tema: 'Métricas SaaS para crescimento sustentável', facilitador: 'Daniel Meireles', data: rel(-13), hora: '18:30', formato: 'presencial', local: 'Auditório Hub', trilhas: ['aceleracao', 'incubacao'], materialUrl: DRIVE_DEMO, inscritos: ['s_ecomobi', 's_agrolink', 's_nexopay', 's_solarview', 's_vitta'], presencas: ['s_ecomobi', 's_nexopay', 's_solarview'], presencaAberta: true },
    { id: 'w3', cicloId: 'c_2026', tema: 'Pitch e storytelling para investidores', facilitador: 'Felipe Castro', data: rel(22), hora: '17:00', formato: 'online', local: 'Google Meet', trilhas: ['pre_aceleracao', 'aceleracao', 'incubacao'], materialUrl: '', inscritos: ['s_ecomobi', 's_alfa', 's_nexopay', 's_mentora'], presencas: [], presencaAberta: false },
  ];

  const D = (id, nome, startupId, tipo, d, responsavelId) => ({ id, nome, startupId, tipo, url: DRIVE_DEMO, responsavelId, atualizadoEm: relDT(d, 11, 42), arquivado: false });
  const documents = [
    D('d1', 'Ata_Checkpoint_EcoMobi', 's_ecomobi', 'ata', -6, 'u_ligia'),
    D('d2', 'Diagnostico_IRL_EcoMobi_2026.2', 's_ecomobi', 'diagnostico', -27, 'u_ligia'),
    D('d3', 'Contrato_Assinado_EcoMobi', 's_ecomobi', 'contrato', -60, 'u_rodrigo'),
    D('d4', 'Acordo_Cooperacao_AgroLink', 's_agrolink', 'acordo', -62, 'u_sophia'),
    D('d5', 'Contrato_Assinado_AgroLink', 's_agrolink', 'contrato', -60, 'u_rodrigo'),
    D('d6', 'Diagnostico_IRL_SolarView_2026.2', 's_solarview', 'diagnostico', -22, 'u_giovana'),
    D('d7', 'Contrato_Assinado_Alfa_Health', 's_alfa', 'contrato', -60, 'u_rodrigo'),
    D('d8', 'Regulamento_Ciclo_2026-2027', null, 'outro', -64, 'u_rodrigo'),
  ];

  const ocorrencias = [
    { id: 'oc1', startupId: 's_alfa', tipo: 'advertencia', motivo: 'Faltas recorrentes', justificativa: 'Duas faltas seguidas em checkpoints sem justificativa.', autorId: 'u_sophia', data: relDT(-11, 13, 48) },
    { id: 'oc2', startupId: 's_nexopay', tipo: 'migracao', de: 'pre_aceleracao', para: 'aceleracao', motivo: 'Validação de produto concluída e tração inicial comprovada.', autorId: 'u_sophia', data: relDT(-31, 16, 11) },
  ];

  const audit = [
    { id: 'a1', data: relDT(0, 14, 22), usuarioId: 'u_rodrigo', acao: 'acesso', descricao: 'Login via Google institucional' },
    { id: 'a2', data: relDT(-11, 13, 48), usuarioId: 'u_sophia', acao: 'advertencia', descricao: 'Advertência registrada para Alfa Health | Motivo: Faltas recorrentes' },
    { id: 'a3', data: relDT(-31, 16, 11), usuarioId: 'u_sophia', acao: 'migracao', descricao: 'NexoPay: Pré-Aceleração → Aceleração | Motivo registrado' },
    { id: 'a4', data: relDT(-31, 16, 0), usuarioId: 'u_giovana', acao: 'acesso', descricao: 'Login via Google institucional' },
  ];

  const settings = [{ id: 'geral', hubDriveUrl: DRIVE_DEMO, irlSheetUrl: '' }];

  return { users, ciclos, marcos, startups, founders, checkpoints, irls, okrs, mentors, mentorias, workshops, documents, ocorrencias, audit, settings };
}
