export type UserRole = "CUSTOMER" | "SELLER" | "ADMIN" | "OWNER" | "PACKER" | "MANAGER";

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
  emailVerified: boolean;
  createdAt: string;
}

export type User = AuthUser;

export interface RegisterInput {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface CsrfTokenResponse {
  headerName: string;
  token: string;
}

export interface MessageResponse {
  message: string;
}

/** Matches the backend authorization rule for /api/v1/admin routes. */
export function isAdminRole(role?: string | null): boolean {
  return role === "ADMIN";
}
