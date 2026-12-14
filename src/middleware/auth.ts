import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getOrCreateFirebaseUser } from '../../server/db/database.ts';

export interface DbAuthUser {
  id: number;
  uid: string;
  email: string;
  name: string;
  role: 'student' | 'admin';
}

export interface AuthRequest extends Request {
  firebaseUser?: DecodedIdToken;
  user?: DbAuthUser;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing authentication token.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty authentication token.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.firebaseUser = decoded;
    const email = decoded.email || `${decoded.uid}@careeriq.edu`;
    const displayName = decoded.name || email.split('@')[0] || 'CareerIQ Student';
    const dbUser = await getOrCreateFirebaseUser(decoded.uid, email, displayName);
    req.user = dbUser;
    next();
  } catch (error) {
    console.error('Firebase token verification or user sync failed:', error);
    res.status(401).json({ error: 'Unauthorized: Invalid or expired session token.' });
  }
};

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next();
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    next();
    return;
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.firebaseUser = decoded;
    const email = decoded.email || `${decoded.uid}@careeriq.edu`;
    const displayName = decoded.name || email.split('@')[0] || 'CareerIQ Student';
    req.user = await getOrCreateFirebaseUser(decoded.uid, email, displayName);
  } catch {
    // Ignore invalid optional token for public endpoints
  }
  next();
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  await requireAuth(req, res, () => {
    if (req.user?.role !== 'admin') {
      res.status(403).json({ error: 'Administrator privileges required for this route.' });
      return;
    }
    next();
  });
};
