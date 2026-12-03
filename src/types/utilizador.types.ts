export const PERFIS = ["ADMIN", "GESTOR", "VISUALIZADOR"] as const;
export type Perfil = (typeof PERFIS)[number];

export interface Utilizador extends RegistoUtilizador {
  password_hash: string;
}

export interface RegistoUtilizador {
  id: number;
  username: string;
  criado_em: string;
  perfil: Perfil;
  versao_sessao: number;
}

export interface UtilizadorPublico {
  id: number;
  username: string;
  criadoEm: string;
  perfil: Perfil;
}

export interface RegistarUtilizadorRequest {
  username: string;
  password: string;
  perfil?: Perfil;
}

export interface AutenticarUtilizadorRequest {
  username: string;
  password: string;
}

export interface AtualizarUtilizadorRequest {
  username?: string;
  password?: string;
  perfil?: Perfil;
}

export interface TokenPayload {
  sub: number;
  username: string;
  versaoSessao: number;
  iat?: number;
  exp?: number;
}

export interface Sessao {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: number;
  utilizador: UtilizadorPublico;
}
