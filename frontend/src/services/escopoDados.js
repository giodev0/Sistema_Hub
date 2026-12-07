export function selecionarCiclo(ciclos, cicloId) {
  return ciclos.find((ciclo) => ciclo.id === cicloId)
    || ciclos.find((ciclo) => ciclo.atual)
    || ciclos[0]
    || null;
}

// Filtra o que aparece nas telas. A API continua responsável pela autorização no servidor.
export function filtrarDadosVisiveis(dados, usuario, ciclo) {
  const ehCoordenador = usuario?.perfil === 'coordenador';
  const trilhasUsuario = new Set(usuario?.trilhas || []);
  const trilhaPermitida = (trilha) => ehCoordenador || trilhasUsuario.has(trilha);
  const pertenceAoCiclo = (registro) => !ciclo || registro.cicloId === ciclo.id;

  const startups = dados.startups.filter((startup) => trilhaPermitida(startup.trilha) && pertenceAoCiclo(startup));
  const idsStartups = new Set(startups.map((startup) => startup.id));
  const pertenceAStartup = (registro) => idsStartups.has(registro.startupId);

  const dadosVisiveis = {
    startups,
    founders: dados.founders.filter(pertenceAStartup),
    checkpoints: dados.checkpoints.filter(pertenceAStartup),
    irls: dados.irls.filter(pertenceAStartup),
    okrs: dados.okrs.filter(pertenceAStartup),
    mentorias: dados.mentorias.filter(pertenceAStartup),
    ocorrencias: dados.ocorrencias.filter(pertenceAStartup),
    documents: dados.documents.filter((documento) => !documento.startupId || pertenceAStartup(documento)),
    workshops: dados.workshops.filter((workshop) => pertenceAoCiclo(workshop) && workshop.trilhas.some(trilhaPermitida)),
    marcos: dados.marcos.filter(pertenceAoCiclo),
    mentors: dados.mentors,
    users: dados.users,
  };

  return { scoped: dadosVisiveis, inScope: trilhaPermitida };
}
