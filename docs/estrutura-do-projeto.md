# Como o projeto está organizado

## Por onde começar

- `frontend/src/App.jsx`: reúne os providers e as rotas. O `ControleAcesso` decide entre login e sistema a partir da sessão.
- `frontend/src/pages`: contém as telas. Cada uma combina os componentes visuais e as operações de dados que precisa.
- `frontend/src/components`: reúne campos, botões, cards, gráficos e modais usados em mais de uma tela.
- `frontend/src/styles`: separa tokens, componentes, layout, páginas e login. Não há Tailwind no projeto.

## O que acontece no login

O `Login.jsx` recebe e-mail/senha ou aciona o Google. O serviço `firebase.js` autentica a conta. Depois, o `AuthContext` procura o perfil no Hub e registra o acesso. Por isso uma conta criada no Firebase também precisa de um perfil ativo no sistema.

Na demonstração, os e-mails configurados nos arquivos de ambiente recebem perfis locais de coordenador. Isso não cria contas ou permissões administrativas no Firebase. Em produção, os perfis vêm do banco por meio da API.

## De onde vêm os dados

As páginas usam `useData()`, que é fornecido pelo `DataContext`. Ele carrega as coleções e atualiza o estado do React depois de criar, editar ou remover registros.

O arquivo `services/repositories.js` escolhe a origem:

- `local`: usa `localStorage` e inicia a base fictícia com `seed.js`;
- `http`: chama a API Node, enviando o token Firebase.

O arquivo `services/escopoDados.js` escolhe o ciclo e filtra os registros das trilhas visíveis. Esse filtro organiza a interface; no modo HTTP, as permissões também precisam ser verificadas pela API.

## Regras e formulários

O hook `useForm` guarda os valores e erros de cada formulário. Os modais passam a validação e a função que salva os dados.

As contas dos indicadores ficam em `utils/metrics.js`: cobertura de checkpoints, IRL, faltas e mentorias. A página do dashboard usa esses resultados para montar os cards e gráficos.

## Backend

O `backend/src/app.js` monta o Express; `src/index.js` o inicia localmente e `api/index.js` na Vercel. O middleware de autenticação verifica o token do Firebase e procura o perfil no MySQL. As rotas de recursos usam as tabelas descritas em `resources.js`, validam os dados (`validation.js`), aplicam as regras por perfil e trilha (`permissions.js`) e gravam em transação. `rowMapper.js` converte nomes de campos, JSON, booleanos e datas entre o banco e a API.

Para rodar, testar e publicar, veja `backend/README.md`. A configuração de produção já usa a API na Vercel (`VITE_DATA_SOURCE=http`) e o MySQL. O desenvolvimento padrão mantém dados locais de demonstração.

## Verificações

### Nomes no código

As páginas e os modais do sistema usam português: `Painel`, `PerfilStartup`, `PerfilMentor`, `ModalUsuario` e `ModalAdvertencia`, por exemplo. Regras de negócio seguem a mesma ideia, como `selecionarCiclo`, `filtrarDadosVisiveis`, `indicadoresPainel` e `notaIrl`.

Convenções do React e componentes genéricos continuam em inglês (`children`, `onClick`, `Provider`, `Button`, `Modal`). Termos usados pelo Hub, como startup, workshop, checkpoint, IRL e OKR, foram mantidos. Os nomes das coleções e campos compartilhados com a API não mudaram; por exemplo, `startupId`, `users`, `founders` e `documents` continuam como estão no contrato do backend.

Execute `npm test` em `frontend` para conferir filtros de ciclo e trilha. Em `backend`, o mesmo comando sobe um MySQL temporário e testa a API inteira (login, cadastros, validação, permissões e transações).

Execute `npm run build` em `frontend` para validar a compilação. Para publicar, use `firebase deploy --only hosting` nessa mesma pasta.
