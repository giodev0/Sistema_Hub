-- Sistema de Gestão do Unifor Hub — esquema MySQL 8
-- Os nomes de colunas seguem snake_case; a API converte para camelCase (padrão do frontend).
-- Campos JSON guardam listas pequenas que o frontend lê inteiras (trilhas de um usuário, notas do IRL, KRs).

-- Aplique com `npm run db:migrate` (cria o banco se faltar). O arquivo pode ser reaplicado: não apaga dados.

CREATE TABLE IF NOT EXISTS users (
  id            VARCHAR(40)  PRIMARY KEY,
  nome          VARCHAR(120) NOT NULL,
  email         VARCHAR(160) NOT NULL UNIQUE,
  perfil        ENUM('coordenador','analista','bolsista') NOT NULL,
  trilhas       JSON NOT NULL,                       -- ["pre_aceleracao","aceleracao","incubacao"]
  status        ENUM('ativo','inativo') NOT NULL DEFAULT 'ativo',
  ultimo_acesso DATETIME NULL,
  criado_em     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ciclos (
  id        VARCHAR(40) PRIMARY KEY,
  nome      VARCHAR(20) NOT NULL UNIQUE,             -- 2026-2027
  inicio    DATE NOT NULL,
  fim       DATE NOT NULL,
  atual     BOOLEAN NOT NULL DEFAULT FALSE,
  demo_day  JSON NULL,                               -- {data, local, startupsPrevistas, materialUrl}
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS marcos (
  id        VARCHAR(40) PRIMARY KEY,
  ciclo_id  VARCHAR(40) NOT NULL,
  tipo      VARCHAR(20) NOT NULL,                    -- inicio, palestra, irl, okr, evento, demoday, outro
  titulo    VARCHAR(200) NOT NULL,
  data      DATE NOT NULL,
  descricao TEXT NULL,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (ciclo_id) REFERENCES ciclos(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS startups (
  id               VARCHAR(40) PRIMARY KEY,
  ciclo_id         VARCHAR(40) NOT NULL,
  nome             VARCHAR(120) NOT NULL,
  cnpj             VARCHAR(18) NULL,
  segmento         VARCHAR(80) NOT NULL,
  trilha           ENUM('pre_aceleracao','aceleracao','incubacao') NOT NULL,
  residencia       ENUM('residente','nao_residente') NOT NULL,
  data_entrada     DATE NOT NULL,
  mantenedor       VARCHAR(60) NULL,
  responsavel_id   VARCHAR(40) NULL,
  descontinuada    BOOLEAN NOT NULL DEFAULT FALSE,
  drive_folder_url VARCHAR(500) NULL,
  contrato_url     VARCHAR(500) NULL,
  descricao        TEXT NULL,
  logo             MEDIUMTEXT NULL,
  criado_em        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_startup_ciclo (ciclo_id, nome),
  FOREIGN KEY (ciclo_id) REFERENCES ciclos(id),
  FOREIGN KEY (responsavel_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_startups_trilha (trilha)
);

CREATE TABLE IF NOT EXISTS founders (
  id         VARCHAR(40) PRIMARY KEY,
  startup_id VARCHAR(40) NOT NULL,
  nome       VARCHAR(120) NOT NULL,
  cargo      VARCHAR(60) NULL,
  email      VARCHAR(160) NULL,
  telefone   VARCHAR(20) NULL,
  cpf        VARCHAR(14) NULL,                       -- dado pessoal: restrinja o acesso (LGPD)
  foto       MEDIUMTEXT NULL,                        -- data URL hoje; ideal: URL do Firebase Storage/Drive
  criado_em  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (startup_id) REFERENCES startups(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS checkpoints (
  id             VARCHAR(40) PRIMARY KEY,
  startup_id     VARCHAR(40) NOT NULL,
  data           DATE NOT NULL,
  hora           VARCHAR(5) NOT NULL,
  responsavel_id VARCHAR(40) NULL,
  formato        VARCHAR(30) NOT NULL,
  pauta          TEXT NULL,
  status         ENUM('agendado','concluido','falta') NOT NULL DEFAULT 'agendado',
  ata            JSON NULL,                          -- {presenca, justificativa, decisoes, encaminhamentos, pendencias, ataUrl}
  criado_em      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (startup_id) REFERENCES startups(id) ON DELETE CASCADE,
  FOREIGN KEY (responsavel_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_ck_data (data)
);

CREATE TABLE IF NOT EXISTS irls (
  id            VARCHAR(40) PRIMARY KEY,
  startup_id    VARCHAR(40) NOT NULL,
  semestre      VARCHAR(6) NOT NULL,                 -- 2026.2
  data          DATE NOT NULL,
  scores        JSON NOT NULL,                       -- {mercado, produto, equipe, modeloNegocio, escalabilidade}
  observacoes   JSON NULL,
  documento_url VARCHAR(500) NULL,
  origem        ENUM('manual','planilha') NOT NULL DEFAULT 'manual',
  autor_id      VARCHAR(40) NULL,
  criado_em     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_irl_semestre (startup_id, semestre),
  FOREIGN KEY (startup_id) REFERENCES startups(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS okrs (
  id          VARCHAR(40) PRIMARY KEY,
  startup_id  VARCHAR(40) NOT NULL,
  semestre    VARCHAR(6) NOT NULL,
  numero      INT NOT NULL,
  titulo      VARCHAR(255) NOT NULL,
  responsavel VARCHAR(120) NULL,
  prazo       DATE NULL,
  status      ENUM('em_andamento','atencao','concluido') NOT NULL DEFAULT 'em_andamento',
  krs         JSON NOT NULL,                         -- [{id, descricao, progresso}]
  criado_em   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (startup_id) REFERENCES startups(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS mentors (
  id         VARCHAR(40) PRIMARY KEY,
  nome       VARCHAR(120) NOT NULL,
  email      VARCHAR(160) NOT NULL,
  whatsapp   VARCHAR(20) NULL,
  vinculo    VARCHAR(60) NOT NULL,
  area       VARCHAR(60) NOT NULL,
  expertises JSON NOT NULL,
  status     ENUM('ativo','inativo') NOT NULL DEFAULT 'ativo',
  foto       MEDIUMTEXT NULL,
  criado_em  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS mentorias (
  id          VARCHAR(40) PRIMARY KEY,
  mentor_id   VARCHAR(40) NOT NULL,
  startup_id  VARCHAR(40) NOT NULL,
  data        DATE NOT NULL,
  hora        VARCHAR(5) NOT NULL,
  necessidade VARCHAR(255) NULL,
  formato     VARCHAR(20) NOT NULL DEFAULT 'Online',
  status      ENUM('agendada','realizada','cancelada') NOT NULL DEFAULT 'agendada',
  observacoes TEXT NULL,
  criado_em   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (mentor_id) REFERENCES mentors(id),
  FOREIGN KEY (startup_id) REFERENCES startups(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS workshops (
  id              VARCHAR(40) PRIMARY KEY,
  ciclo_id        VARCHAR(40) NOT NULL,
  tema            VARCHAR(200) NOT NULL,
  facilitador     VARCHAR(120) NOT NULL,
  data            DATE NOT NULL,
  hora            VARCHAR(5) NULL,
  formato         ENUM('presencial','online') NOT NULL,
  local           VARCHAR(255) NULL,
  trilhas         JSON NOT NULL,
  material_url    VARCHAR(500) NULL,
  inscritos       JSON NOT NULL,                     -- ids de startups (V2: tabela workshop_participacoes)
  presencas       JSON NOT NULL,
  presenca_aberta BOOLEAN NOT NULL DEFAULT FALSE,
  criado_em       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (ciclo_id) REFERENCES ciclos(id)
);

CREATE TABLE IF NOT EXISTS documents (
  id             VARCHAR(40) PRIMARY KEY,
  nome           VARCHAR(255) NOT NULL,
  startup_id     VARCHAR(40) NULL,                   -- NULL = documento geral do Hub
  tipo           VARCHAR(20) NOT NULL,
  url            VARCHAR(500) NOT NULL,              -- o arquivo fica no Google Drive
  responsavel_id VARCHAR(40) NULL,
  atualizado_em  DATETIME NOT NULL,
  arquivado      BOOLEAN NOT NULL DEFAULT FALSE,     -- nunca apagar: histórico de documentos
  criado_em      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (startup_id) REFERENCES startups(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS ocorrencias (
  id            VARCHAR(40) PRIMARY KEY,
  startup_id    VARCHAR(40) NOT NULL,
  tipo          ENUM('advertencia','migracao','residencia','falta','descontinuacao') NOT NULL,
  motivo        VARCHAR(255) NULL,
  justificativa TEXT NULL,
  de            VARCHAR(30) NULL,
  para          VARCHAR(30) NULL,
  autor_id      VARCHAR(40) NULL,
  data          DATETIME NOT NULL,
  criado_em     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (startup_id) REFERENCES startups(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS audit (
  id         VARCHAR(40) PRIMARY KEY,
  data       DATETIME NOT NULL,
  usuario_id VARCHAR(40) NULL,
  acao       VARCHAR(20) NOT NULL,
  descricao  TEXT NOT NULL,
  criado_em  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_data (data)
);

CREATE TABLE IF NOT EXISTS settings (
  id            VARCHAR(40) PRIMARY KEY,
  hub_drive_url VARCHAR(500) NULL,
  irl_sheet_url VARCHAR(500) NULL,
  criado_em     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT IGNORE INTO settings (id) VALUES ('geral');

-- Registro técnico de toda gravação feita pela API, na mesma transação da alteração.
-- Diferente de `audit` (o histórico mostrado na tela), este não pode ser forjado pelo navegador.
CREATE TABLE IF NOT EXISTS audit_api (
  id          VARCHAR(40) PRIMARY KEY,
  data        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  usuario_id  VARCHAR(40) NOT NULL,
  metodo      VARCHAR(10) NOT NULL,
  recurso     VARCHAR(30) NOT NULL,
  registro_id VARCHAR(40) NOT NULL,
  acao        VARCHAR(20) NOT NULL,
  INDEX idx_audit_api_data (data),
  INDEX idx_audit_api_registro (recurso, registro_id)
);
