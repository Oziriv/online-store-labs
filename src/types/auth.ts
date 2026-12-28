export type UserRole = 'USER' | 'ADMIN';

export function isUserRole(value: string): value is UserRole {
  return value === 'USER' || value === 'ADMIN';
}

export interface AuthUser {
  id: number;
  email: string;
  role: UserRole;
}
