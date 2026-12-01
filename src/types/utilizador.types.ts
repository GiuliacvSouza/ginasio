export interface Utilizador {
  id: number;
  username: string;
  password_hash: string;
  criado_em: string;
}

export interface UtilizadorPublico {
  id: number;
  username: string;
  criadoEm: string;
}

export interface RegistarUtilizadorRequest {
  username: string;
  password: string;
}

export interface AutenticarUtilizadorRequest {
  username: string;
  password: string;
}

export interface AtualizarUtilizadorRequest {
  username?: string;
  password?: string;
}

export interface TokenPayload {
  sub: number;
  username: string;
  iat?: number;
  exp?: number;
}

export interface Sessao {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: number;
  utilizador: UtilizadorPublico;
}
