import { useState } from 'react';
import { UserPlus } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import Panel from '../components/ui/Panel';
import Badge from '../components/ui/Badge';
import Avatar from '../components/ui/Avatar';
import ModalUsuario from '../components/modals/ModalUsuario';
import { useData } from '../contexts/DataContext';
import { useAuth } from '../contexts/AuthContext';
import { usePermissions } from '../hooks/usePermissions';
import { TRILHAS, perfilLabel, trilhaLabel } from '../constants/domain';
import { formatRelative } from '../utils/format';

/** Usuários internos. Somente o coordenador cria ou edita (regra pedida pela equipe). */
export default function Usuarios() {
  const { db } = useData();
  const { user } = useAuth();
  const { canManageUsers } = usePermissions();
  const [modal, setModal] = useState(null);
  const order = { coordenador: 0, analista: 1, bolsista: 2 };
  const users = [...db.users].sort((a, b) => order[a.perfil] - order[b.perfil] || a.nome.localeCompare(b.nome));

  return (
    <>
      <PageHeader
        title="Usuários"
        subtitle="Gestão de usuários internos, perfis e trilhas de atuação."
        actions={canManageUsers && <Button icon={UserPlus} onClick={() => setModal({})}>Novo usuário</Button>}
      />
      {!canManageUsers && <p className="info-line">Apenas o coordenador pode cadastrar ou alterar usuários.</p>}
      <Panel flush>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Usuário</th><th>Perfil</th><th>Trilhas</th><th>Último Acesso</th><th>Status</th>{canManageUsers && <th />}</tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="cell-entity">
                      <Avatar name={u.nome} size={54} />
                      <div><strong>{u.nome}{u.id === user.id && <span className="you"> (você)</span>}</strong><span>{u.email}</span></div>
                    </div>
                  </td>
                  <td>{perfilLabel(u.perfil)}</td>
                  <td>{u.perfil === 'coordenador' || u.trilhas.length === TRILHAS.length ? 'Todas' : u.trilhas.map(trilhaLabel).join(', ')}</td>
                  <td>{formatRelative(u.ultimoAcesso)}</td>
                  <td><Badge tone={u.status === 'ativo' ? 'success' : 'neutral'}>{u.status === 'ativo' ? 'Ativo' : 'Inativo'}</Badge></td>
                  {canManageUsers && <td><Button variant="ghost" size="sm" onClick={() => setModal({ user: u })} disabled={u.id === user.id}>Editar</Button></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      {modal && canManageUsers && <ModalUsuario userRecord={modal.user} onClose={() => setModal(null)} />}
    </>
  );
}
