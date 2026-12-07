# Frontend do Unifor Hub

Interface em React e Vite, baseada no protótipo do Figma, com componentes reutilizáveis e layout responsivo. Usa React Router para navegação, Recharts para gráficos, Lucide para ícones e CSS com estilos compartilhados.

A descrição das funcionalidades está no [README principal](../README.md).

## Ambientes

| Ambiente padrão | Autenticação | Origem dos dados |
| --- | --- | --- |
| Desenvolvimento com `npm run dev` | Firebase Authentication | Dados locais no navegador |
| Build de produção | Firebase Authentication | API na Vercel e banco MySQL |

Em `.env.development`, `VITE_DATA_SOURCE=local` seleciona o armazenamento local com dados iniciais de demonstração. Os perfis locais não concedem acesso ao banco compartilhado.

Em `.env.production`, `VITE_DATA_SOURCE=http` seleciona a API `https://unifor-hub-api.vercel.app`. `VITE_LOCAL_DEMO=false` desativa a criação de coordenadores locais no build de produção. Os perfis de acesso vêm do banco.

Autenticação e armazenamento são configurações distintas: com Firebase configurado, o login é real mesmo quando os demais dados ficam no navegador. Sem configuração Firebase, a interface oferece o modo demonstração sem verificação de senha.

## Executar localmente

Use Node compatível com o lockfile; os pacotes atuais do Firebase indicam Node 24.12 ou superior. Dentro de `frontend`:

```powershell
npm ci
npm run dev
```

Abra o endereço exibido pelo Vite, normalmente `http://localhost:5173/`. A configuração pública do Firebase está versionada, portanto não é preciso criar um `.env` para trabalhar na demonstração local.

## Conectar à API

Para desenvolver com uma API local, crie `.env.development.local` com:

```dotenv
VITE_DATA_SOURCE=http
VITE_API_URL=http://localhost:3333
VITE_LOCAL_DEMO=false
```

A API deve estar em execução, permitir a origem do frontend e ter um perfil ativo correspondente à conta autenticada. O domínio institucional e a verificação do e-mail seguem a configuração do backend. Consulte o [guia da API](../backend/README.md) para preparar banco, tabelas, primeiro coordenador e ciclo inicial.

Para usar outro projeto Firebase, personalize `VITE_FIREBASE_*` em `.env.development.local` e `.env.production.local`. Esta API verifica os tokens com as chaves públicas do Google e o ID do projeto, sem exigir uma chave privada de conta de serviço para autenticação.

## Organização do código

- `src/App.jsx`: rotas e providers.
- `src/pages`: telas do sistema, incluindo Auditoria.
- `src/components`: layout, campos, formulários e gráficos.
- `src/contexts`: sessão, dados compartilhados e mensagens.
- `src/services/repositories.js`: operações locais ou via API.
- `src/services/firebase.js`: autenticação.
- `src/services/integrations`: utilitários de links e importações.
- `src/styles`: cores, tipografia, layout e responsividade.

Veja [os principais fluxos](../docs/estrutura-do-projeto.md). As integrações externas ainda pendentes estão resumidas no README principal e no guia do backend.

## Verificar e publicar

```powershell
npm test
npm run build
```

Os testes do frontend verificam o escopo por ciclo e trilha. O build gera `dist`. Esses comandos não substituem conferir os fluxos com a API e testar diferentes tamanhos de tela.

Para publicar no projeto Firebase configurado em `.firebaserc`:

```powershell
firebase login
firebase deploy --only hosting
```

O `firebase.json` executa o build antes de publicar apenas o frontend. A API e o banco são serviços separados. O site continua acessível com o computador desligado, desde que os serviços remotos estejam disponíveis.

As variáveis `VITE_*` entram nos arquivos do navegador e devem conter somente configuração pública. Senhas do MySQL, tokens e chaves administrativas ficam no ambiente do backend, fora do GitHub.
