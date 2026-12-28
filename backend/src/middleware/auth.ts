import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthRequest extends Request {
  userId?: number;
}

const getSecret = () => process.env.JWT_SECRET || 'verdant-dev-secret-change-in-prod';

export function signAuthToken(userId: number): string {
  return jwt.sign({ sub: userId }, getSecret(), { expiresIn: '30d' });
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) {
    res.status(401).json({ message: 'Authentication required.' });
    return;
  }
  try {
    const payload = jwt.verify(token, getSecret()) as { sub?: number | string };
    req.userId = Number(payload.sub);
    next();
  } catch {
    res.status(401).json({ message: 'Session expired. Please sign in again.' });
  }
}
