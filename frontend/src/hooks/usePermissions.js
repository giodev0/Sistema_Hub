import { useAuth } from '../contexts/AuthContext';

/**
 * Matriz de permissões (Requisitos V1, seção 3) + decisões da equipe:
 *  - Coordenador: todas as trilhas, gestão de usuários, auditoria, ciclos.
 *  - Analista / Bolsista: operações do dia a dia somente nas próprias trilhas
 *    (o filtro por trilha é aplicado no DataContext).
 */
export function usePermissions() {
  const { user } = useAuth();
  const perfil = user?.perfil;
  const isCoord = perfil === 'coordenador';
  return {
    perfil,
    isCoord,
    canManageUsers: isCoord, // somente o coordenador cadastra/edita usuários
    canViewAudit: isCoord,
    canManageCycles: isCoord,
    canEditHubSettings: isCoord,
    // Operações de trilha liberadas para os três perfis, conforme a matriz de permissões
    canOperate: Boolean(perfil),
    trilhas: user?.trilhas || [],
  };
}
