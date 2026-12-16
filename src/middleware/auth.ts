import type { NextFunction, Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';
import { verifySessionToken } from '../lib/auth-crypto.ts';
import { adminAuth } from '../lib/firebase-admin.ts';
import type { AuthUser, UserRole } from '../types.ts';

export interface AuthRequest extends Request {
  authUser?: AuthUser;
}

export async function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Autenticação necessária.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Token de acesso vazio.' });
    return;
  }

  try {
    const customSession = verifySessionToken(token);
    if (customSession) {
      const [dbUser] = await db
        .select({
          id: users.id,
          email: users.email,
          name: users.name,
          role: users.role,
          active: users.active,
        })
        .from(users)
        .where(eq(users.id, customSession.userId))
        .limit(1);

      if (!dbUser || !dbUser.active) {
        res.status(401).json({ error: 'Sessão inválida ou usuário desativado.' });
        return;
      }

      req.authUser = {
        id: dbUser.id,
        email: dbUser.email,
        name: dbUser.name,
        role: dbUser.role as UserRole,
      };
      next();
      return;
    }

    const decoded = await adminAuth.verifyIdToken(token);
    const email = (decoded.email ?? '').trim().toLowerCase();
    if (!email) {
      res.status(401).json({ error: 'Conta sem e-mail verificado.' });
      return;
    }

    const [dbUser] = await db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        role: users.role,
        active: users.active,
      })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!dbUser || !dbUser.active) {
      res.status(403).json({ error: 'Usuário não autorizado para acessar o painel.' });
      return;
    }

    req.authUser = {
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.name,
      role: dbUser.role as UserRole,
    };
    next();
  } catch (error) {
    console.error('Erro na verificação de autenticação:', error);
    res.status(401).json({ error: 'Sessão expirada ou inválida. Faça login novamente.' });
  }
}

export function requireRole(allowedRoles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      res.status(401).json({ error: 'Autenticação necessária.' });
      return;
    }
    if (!allowedRoles.includes(req.authUser.role)) {
      res.status(403).json({ error: 'Você não tem permissão para executar esta ação.' });
      return;
    }
    next();
  };
}
