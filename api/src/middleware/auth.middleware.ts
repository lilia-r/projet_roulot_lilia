import { Request, Response, NextFunction } from 'express';
import { TokenExpiredError, JsonWebTokenError } from 'jsonwebtoken';
import { verifyAccessToken, VerifiedAuthPayload } from '../utils/jwt.utils';

// Étend Request pour exposer l'utilisateur authentifié (req.user) aux contrôleurs protégés
export interface AuthenticatedRequest extends Request {
  user?: VerifiedAuthPayload;
}

// Middleware Express de contrôle JWT (schéma strict "Authorization: Bearer <token>")
export const authenticateJWT = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  const authHeader = req.headers.authorization;

  // Cas 3 : aucun header Authorization -> 401 Unauthorized
  if (!authHeader) {
    return res.status(401).json({
      message: 'Accès refusé : header Authorization manquant.',
    });
  }

  // Cas 4 : schéma invalide (doit commencer exactement par "Bearer " suivi d'un token non vide)
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      message: 'Schéma d’autorisation invalide. Format attendu : Authorization: Bearer <token>',
    });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({
      message: 'Token manquant après le préfixe Bearer.',
    });
  }

  try {
    // Cas 2 : vérifie signature + durée de vie puis laisse passer vers la route demandée
    const decoded = verifyAccessToken(token);
    req.user = decoded;
    return next();
  } catch (error) {
    // Cas 5 : token expiré -> 401
    if (error instanceof TokenExpiredError) {
      return res.status(401).json({
        message: 'Token expiré. Veuillez vous reconnecter ou rafraîchir votre token.',
      });
    }

    // Cas 4 : token modifié / signature invalide -> 401
    if (error instanceof JsonWebTokenError) {
      return res.status(401).json({
        message: 'Token invalide.',
      });
    }

    return res.status(401).json({
      message: 'Échec de vérification du token.',
    });
  }
};
