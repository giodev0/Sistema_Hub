# Backend do Unifor Hub

API REST em Node.js (Express 5) + MySQL 8, com login validado pelo Firebase. Roda localmente ou na Vercel.

## Como a API funciona

- Toda rota fica em `/api/<recurso>`: `GET` lista, `POST` cria, `PATCH /:id` edita e `DELETE /:id` exclui.
- Recursos: `users`, `ciclos`, `marcos`, `startups`, `founders`, `checkpoints`, `irls`, `okrs`, `mentors`, `mentorias`, `workshops`, `documents`, `ocorrencias`, `audit`, `settings`. Eles são configurados em `src/resources.js`.
- O frontend envia o ID token do Firebase em `Authorization: Bearer <token>`. A API confere o token, o domínio `@edu.unifor.br` ou `@unifor.br`, se o e-mail foi verificado e se o perfil está ativo na tabela `users`.
- `GET /health` responde `{ ok, db }` e confere também a conexão com o banco.

### Permissões

| Perfil | Pode |
|---|---|
| Coordenador | Tudo |
| Analista / Bolsista | Ver e operar somente as startups das próprias trilhas (founders, checkpoints, IRL, OKRs, mentorias, ocorrências, documentos), workshops das suas trilhas, mentores e marcos. Pode registrar o próprio último acesso e editar o Demo Day do ciclo. |
| Só o coordenador | Usuários, criar ou editar ciclos e configurações do Hub |

Em uma edição, o registro original e o resultado precisam estar no escopo do usuário: ninguém consegue "puxar" um registro de outra trilha nem mover o seu para fora.

### Proteções contra falhas

- **Validação** de todo dado recebido (obrigatórios, tipos, datas, horários, enums, tamanhos e links só `http(s)`). O erro volta como 400 e diz qual campo está errado.
- **Transações**: cada gravação e o registro técnico em `audit_api` acontecem juntos ou não acontecem.
- **Erros com status correto**: 400 dados inválidos, 401 sessão inválida, 403 sem permissão, 404 não encontrado, 405 operação proibida, 409 duplicado ou registro com vínculos, 413 arquivo grande demais, 429 excesso de requisições, 503 banco ou Firebase fora do ar. As respostas são em texto, que o frontend mostra ao usuário.
- **Auditoria**: em `audit`, a API grava o autor e a data reais, ignorando o que o navegador manda, e ninguém altera nem apaga. `audit_api` registra toda gravação feita pela API.
- **Documentos** nunca são excluídos, só arquivados.
- Logs em JSON com `requestId` (também devolvido no cabeçalho `X-Request-Id`), cabeçalhos de segurança (helmet), limite de requisições por IP e CORS restrito.

## Rodar no seu computador

Requisitos: Node 20.19 ou mais novo. O MySQL é opcional, porque o projeto sobe um temporário.

```powershell
cd backend
npm ci
Copy-Item .env.example .env
```

### 1. Banco de dados

Para um banco temporário, sem instalar MySQL (os dados somem ao fechar), deixe este comando rodando em outro terminal:

```powershell
npm run dev:db
```

No `.env`, configure `DB_HOST=127.0.0.1`, `DB_PORT=3307`, `DB_USER=root` e `DB_PASSWORD=` (vazio).

Se preferir usar seu próprio MySQL 8, preencha as variáveis `DB_*` ou `DATABASE_URL` no `.env`.

### 2. Tabelas, primeiro coordenador e primeiro ciclo

```powershell
npm run db:migrate
npm run create-coordinator -- "Nome do coordenador" email@edu.unifor.br
npm run create-cycle -- 2026-2027 2026-02-01 2027-01-31
```

`db:migrate` pode ser executado de novo sem apagar dados. `create-cycle` é necessário porque a tela de ciclos só mostra "+ Novo ciclo" depois que já existe algum ciclo.

### 3. Iniciar a API

```powershell
npm run dev
```

### Testar sem login do Firebase

No `.env`, configure `AUTH_DEV_BYPASS=true` e `AUTH_DEV_EMAIL=<e-mail do coordenador>`. Depois rode o frontend apontando para a API, sem a configuração do Firebase:

```powershell
cd ..\frontend
$env:VITE_DATA_SOURCE="http"; $env:VITE_API_URL="http://localhost:3333"; npm run dev -- --mode e2e
```

O modo `e2e` não carrega `.env.development`, então o frontend entra em modo demonstração e todas as chamadas vão para a API como o usuário de `AUTH_DEV_EMAIL`. Esse atalho é ignorado automaticamente na Vercel e com `NODE_ENV=production`.

## Testes

```powershell
npm test
```

São 43 testes:
- **Unitários:** conversão de linhas e validação.
- **Integração:** sobem um MySQL 8.4 real temporário (baixado na primeira execução) e testam a API inteira: login, CRUD de todas as entidades, validação, permissões por trilha, transações, auditoria e banco fora do ar.

Para usar um banco já existente, defina `TEST_DATABASE_URL`. Use um banco descartável, porque os testes gravam dados nele.

## Publicar na Vercel

1. **Banco MySQL na nuvem.** A Vercel não hospeda MySQL. Provisione um banco MySQL 8 em um plano adequado ao uso da equipe. Anote host, porta, usuário, senha e nome do banco.
2. **Tabelas.** No seu computador, coloque esses dados no `.env` (com `DB_SSL=true` e `DB_SSL_CA_FILE=ca.pem`, salvando o *CA certificate* do Aiven em `backend/ca.pem`) e rode `npm run db:migrate`, `npm run create-coordinator ...` e `npm run create-cycle ...`.
3. **Projeto na Vercel.** O backend é publicado a partir da branch `main` no projeto `unifor-hub-api`, com **Root Directory** definido como `backend`. O `vercel.json` encaminha as rotas para `api/index.js`. Para publicação manual, o repositório também oferece `npm run deploy` a partir de `backend`.
4. **Variáveis de ambiente na Vercel:**
   - `DATABASE_URL=mysql://usuario:senha@host:porta/banco`, ou as variáveis `DB_*`
   - `DB_SSL=true`
   - `DB_SSL_CA` = conteúdo do *CA certificate* do Aiven (o texto inteiro, de `-----BEGIN CERTIFICATE-----` a `-----END CERTIFICATE-----`)
   - `CORS_ORIGIN=https://unifor-hub.web.app,https://unifor-hub.firebaseapp.com` (os endereços do frontend, separados por vírgula)
   - `FIREBASE_PROJECT_ID=unifor-hub`
   - `ALLOWED_EMAIL_DOMAINS=edu.unifor.br,unifor.br`
   - Não defina `AUTH_DEV_BYPASS`.
5. **Conferir.** Depois do deploy, abra `https://unifor-hub-api.vercel.app/health`. Deve aparecer `{"ok":true,"db":"ok"}`.
6. **Ligar o frontend.** No build do frontend, use `VITE_DATA_SOURCE=http` e `VITE_API_URL=https://<seu-projeto>.vercel.app`.

Não é preciso chave privada do Firebase: a validação dos tokens usa só o ID do projeto e as chaves públicas do Google (biblioteca `jose`, método documentado pelo Firebase; o `firebase-admin` não carrega no ambiente da Vercel). O arquivo `.env` nunca deve ir para o GitHub (já está no `.gitignore`).

### Continuidade e recuperação do MySQL

Confirme o plano do MySQL no painel da Aiven. Se o serviço ainda estiver no plano gratuito, exporte e valide uma cópia dos dados e migre para outro serviço compatível com MySQL ou atualize o plano antes de **21 de dezembro de 2026**. Nessa data a Aiven vai desativar os serviços MySQL gratuitos restantes e apagar seus dados e backups. [Opções de migração da Aiven](https://aiven.io/docs/products/mysql/howto/mysql-free-tier-migration-options)

Se mudar de servidor, atualize a conexão e o certificado TLS na Vercel, faça um novo deploy e confira `/health` e os fluxos de leitura e gravação. A consulta diária a `/health` verifica a conexão naquele momento. Teste a restauração de backups em um banco separado.

### E-mail verificado

Por padrão (`REQUIRE_EMAIL_VERIFIED=true`), a API recusa contas Firebase com e-mail não verificado. Assim ninguém cria uma conta de e-mail e senha usando o endereço de outra pessoa. Contas que entram pelo Google institucional já vêm verificadas. Contas de e-mail e senha criadas no console do Firebase precisam ter o e-mail verificado; se a equipe decidir aceitar contas não verificadas, use `REQUIRE_EMAIL_VERIFIED=false`.

## Listar arquivos do Drive

1. Habilite a Google Drive API no projeto Google Cloud e prepare uma conta de serviço para o Hub. [Credenciais do Google Workspace](https://developers.google.com/workspace/guides/create-credentials)
2. Compartilhe a pasta com o endereço dessa conta de serviço como **Leitor**. Configure o JSON da credencial em `GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON` no ambiente do backend.
3. Em **Documentos → Alterar pasta do Drive do Hub**, salve o link da pasta. Abra **Vincular documento → Buscar arquivos no Drive** com o perfil de coordenador.

A integração consulta os nomes e links dos arquivos diretamente nessa pasta. O formulário salva o vínculo após o coordenador escolher o tipo e confirmar.

## Sincronizar checkpoints com o Google Agenda

1. Habilite a Google Calendar API e compartilhe uma agenda dedicada com a conta de serviço, com permissão de editar eventos. [Compartilhamento da agenda](https://developers.google.com/workspace/calendar/api/concepts/sharing)
2. Configure o identificador da agenda em `GOOGLE_CALENDAR_ID` no ambiente do backend. O backend reutiliza a conta de serviço do Drive. Para usar uma conta diferente na Agenda, configure o JSON em `GOOGLE_CALENDAR_SERVICE_ACCOUNT_JSON`.
3. No frontend conectado à API, habilite `VITE_GOOGLE_CALENDAR_SYNC=true`. Ao agendar ou reagendar um checkpoint, marque **Sincronizar com a Agenda do Hub**.

A integração salva um evento de 35 minutos com o horário de Fortaleza e atualiza o mesmo evento ao receber outra sincronização. Se o Google estiver indisponível, abra o checkpoint e tente sincronizar de novo. O evento contém o nome da startup, data, hora e formato do encontro. Desmarcar um checkpoint agendado no Hub também remove o evento criado pela sincronização.

## Importar inscrições e check-ins do Sympla

1. Na conta organizadora, gere um token em **Minha Conta → Integrações** e configure `SYMPLA_API_TOKEN` no ambiente da API. [Documentação da Sympla](https://developers.sympla.com.br/docs)
2. Habilite `VITE_SYMPLA_IMPORT=true` no frontend conectado à API.
3. Em **Workshops → Participantes**, como coordenador, clique em **Buscar eventos no Sympla**, selecione o evento e consulte as inscrições. Aplique as sugestões e revise a lista antes de salvar.

O backend cruza os e-mails com os founders das startups ativas do ciclo e das trilhas do workshop. Vários ingressos podem corresponder à mesma startup. A importação apresenta as quantidades de casos ambíguos e sem correspondência para conferência manual. O vínculo de presença é salvo no Hub.

## Estrutura

```
api/index.js           entrada na Vercel
src/app.js             monta o Express (middlewares, rotas, erros)
src/index.js           servidor local com desligamento limpo
src/config.js          variáveis de ambiente
src/db.js              pool MySQL (UTC, TLS) e transações
src/firebase.js        validação dos tokens
src/middleware/auth.js login e perfil
src/permissions.js     regras de acesso por perfil e trilha
src/resources.js       recursos, campos e tipos
src/validation.js      validação dos dados recebidos
src/rowMapper.js       conversão banco ↔ API (camelCase, JSON, datas ISO)
src/errors.js          tradução de erros para respostas HTTP
db/schema.sql          esquema (reaplicável)
scripts/               migração, primeiro coordenador, primeiro ciclo, banco temporário, publicação
tests/                 testes unitários e de integração
```

## Ainda não incluído

- **Outras automações com Google Workspace.** Criação de pastas, envio de arquivos, sincronização com Planilhas e convites pelo Google Agenda dependem de implementação e autorização. [Planejamento no README principal](../README.md#integrações-e-evolução-planejada)
- **Limite de requisições:** fica na memória de cada instância. Na Vercel, cada instância conta separadamente.
