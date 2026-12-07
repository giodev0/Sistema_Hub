// Ponto de entrada na Vercel: a aplicação Express é a função serverless.
// O vercel.json redireciona todas as rotas (/health, /api/...) para cá.
import { createApp } from '../src/app.js';

export default createApp();
