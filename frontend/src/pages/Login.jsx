import { useEffect, useState } from 'react';
import { Eye, EyeClosed } from 'lucide-react';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import { Field, Input } from '../components/ui/Field';
import { useAuth } from '../contexts/AuthContext';
import { DEMO_MODE } from '../config/env';
import { dataAdapter } from '../services/repositories';
import { perfilLabel, trilhaLabel } from '../constants/domain';
import hubWhite from '../assets/figma-login/hub-white.png';
import hubBlue from '../assets/figma-login/hub-blue.png';
import heroMark from '../assets/figma-login/hero-mark.svg';
import panelMark from '../assets/figma-login/panel-mark.svg';
import googleIcon from '../assets/figma-login/google.svg';
import dividerLeft from '../assets/figma-login/divider-left.svg';
import dividerRight from '../assets/figma-login/divider-right.svg';

function IconeGoogle() {
  return (
    <span className="login-google-icon" aria-hidden="true"><img src={googleIcon} width="26.25" height="26.25" alt="" /></span>
  );
}

function ModalRecuperarSenha({ onClose }) {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState(null);
  const [sending, setSending] = useState(false);
  const send = async () => {
    setSending(true);
    try {
      await resetPassword(email);
      setMsg({ ok: true, text: 'Enviamos um link de recuperação para o seu e-mail.' });
    } catch (e) {
      setMsg({ ok: false, text: e.message });
    } finally {
      setSending(false);
    }
  };
  return (
    <Modal
      title="Recuperar senha"
      onClose={onClose}
      onSubmit={send}
      size="sm"
      footer={(
        <>
          <Button type="submit" disabled={!email || sending}>Enviar link</Button>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
        </>
      )}
    >
      <p className="muted">Um link de recuperação será enviado ao e-mail informado.</p>
      <Field label="E-mail"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
      {msg && <p className={msg.ok ? 'tone-success' : 'field-error'}>{msg.text}</p>}
    </Modal>
  );
}

export default function Login() {
  const { loginWithEmail, loginWithGoogle } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [senhaVisivel, setSenhaVisivel] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [recover, setRecover] = useState(false);
  const [demoUsers, setDemoUsers] = useState([]);

  useEffect(() => {
    if (DEMO_MODE) dataAdapter.list('users').then((u) => setDemoUsers(u.filter((x) => x.status === 'ativo'))).catch(() => {});
  }, []);

  const run = async (fn) => {
    setError('');
    setBusy(true);
    try { await fn(); } catch (e) {
      const messages = {
        'auth/invalid-credential': 'E-mail ou senha incorretos. Confira os dados da conta criada no Firebase.',
        'auth/user-not-found': 'E-mail ou senha incorretos. Confira os dados da conta criada no Firebase.',
        'auth/wrong-password': 'E-mail ou senha incorretos. Confira os dados da conta criada no Firebase.',
        'auth/invalid-email': 'Informe um endereço de e-mail válido.',
        'auth/user-disabled': 'Esta conta foi desativada no Firebase.',
        'auth/too-many-requests': 'Muitas tentativas de login. Aguarde um pouco antes de tentar novamente.',
        'auth/network-request-failed': 'Não foi possível conectar ao Firebase. Confira sua conexão.',
        'auth/unauthorized-domain': 'Este domínio ainda precisa ser autorizado nas configurações do Firebase.',
        'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Permita pop-ups para este site.',
        'auth/popup-closed-by-user': 'A janela do Google foi fechada antes de concluir o login.',
      };
      setError(messages[e.code] || e.message || 'Não foi possível entrar.');
    } finally { setBusy(false); }
  };

  return (
    <div className="login">
      <section className="login-hero">
        <div className="login-brand">
          <a className="login-brand-logo" href="https://unifor.br/web/pesquisa-inovacao/hub" target="_blank" rel="noopener noreferrer" aria-label="Conheça o Unifor Hub"><img src={hubWhite} alt="" /></a>
          <span><strong>UNIFOR HUB</strong><small>Gestão de Startups</small></span>
        </div>
        <div className="login-watermark" aria-hidden="true"><img src={heroMark} alt="" /></div>
        <div className="login-hero-text">
          <h1>Gestão integrada para acompanhar startups em cada etapa.</h1>
          <p>Centralize trilhas, checkpoints, IRL, OKRs, mentorias, workshops e documentos, mantendo a integração com o Google Workspace.</p>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-panel-mark login-panel-mark-top" aria-hidden="true"><img src={panelMark} alt="" /></div>
        <div className="login-panel-mark login-panel-mark-bottom" aria-hidden="true"><img src={panelMark} alt="" /></div>
        <form className="login-form" onSubmit={(e) => { e.preventDefault(); run(() => loginWithEmail(email, password)); }} noValidate>
          <h2>Entrar no Unifor Hub</h2>
          <p className="muted">Acesse com sua conta institucional ou e-mail cadastrado.</p>
          <Field label="E-mail" htmlFor="login-email">
            <Input id="login-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome.sobrenome@edu.unifor.br" />
          </Field>
          <Field label="Senha" htmlFor="login-pass">
            <div className="login-password">
              <Input id="login-pass" type={senhaVisivel ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={DEMO_MODE ? 'Não é verificada no modo demonstração' : '••••••••'} />              <button type="button" className="login-password-toggle" aria-label={senhaVisivel ? 'Ocultar senha' : 'Mostrar senha'} aria-controls="login-pass" onClick={() => setSenhaVisivel((visivel) => !visivel)}>
                {senhaVisivel ? <Eye size={22} aria-hidden="true" /> : <EyeClosed size={22} aria-hidden="true" />}
              </button>
            </div>
          </Field>
          <button type="button" className="link-btn forgot" onClick={() => setRecover(true)}>Esqueci minha senha</button>
          {error && <p className="login-error" role="alert">{error}</p>}
          <Button type="submit" className="btn-block" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</Button>
          <div className="or"><span className="login-divider"><img src={dividerLeft} width="214.444" height="1.25" alt="" /></span><span>ou</span><span className="login-divider"><img src={dividerRight} width="214.444" height="1.25" alt="" /></span></div>
          <Button
            variant="secondary"
            className="btn-block"
            onClick={() => run(loginWithGoogle)}
            disabled={busy || DEMO_MODE}
            title={DEMO_MODE ? 'Requer Firebase configurado' : undefined}
          >
            <IconeGoogle /> Continuar com Google institucional
          </Button>

          {DEMO_MODE && (
            <div className="demo-access">
              <p><strong>Modo demonstração.</strong> O Firebase ainda não foi configurado, então a senha não é verificada. Escolha um perfil para testar as permissões:</p>
              <div className="demo-users">
                {demoUsers.map((u) => (
                  <button key={u.id} type="button" className="demo-user" onClick={() => run(() => loginWithEmail(u.email))}>
                    <strong>{u.nome}</strong>
                    <small>{perfilLabel(u.perfil)} · {u.perfil === 'coordenador' ? 'Todas as trilhas' : u.trilhas.map(trilhaLabel).join(', ')}</small>
                  </button>
                ))}
              </div>
            </div>
          )}
        </form>
        <a className="login-corner-logo" href="https://unifor.br/web/pesquisa-inovacao/hub" target="_blank" rel="noopener noreferrer" aria-label="Conheça o Unifor Hub"><img src={hubBlue} alt="Unifor Hub" /></a>
      </section>
      {recover && <ModalRecuperarSenha onClose={() => setRecover(false)} />}
    </div>
  );
}
