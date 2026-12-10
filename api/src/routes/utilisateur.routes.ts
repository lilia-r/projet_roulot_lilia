import { Router, Response } from 'express';
import { login, refreshAccessToken, signUp } from '../controllers/user.controllers';
import { authenticateJWT, AuthenticatedRequest } from '../middleware/auth.middleware';

const router = Router();

// POST /api/utilisateur/login : authentifie un utilisateur et renvoie le JWT dans le header Authorization: Bearer ...
router.post('/login', login);

// POST /api/utilisateur/refresh : génère un nouveau JWT d'accès à partir d'un JWT de rafraîchissement valide
router.post('/refresh', refreshAccessToken);

// POST /api/utilisateur/register : alias pratique pour créer un compte avant de tester le login
router.post('/register', signUp);

// GET /api/utilisateur/me : route protégée permettant de vérifier le payload du JWT actif
router.get('/me', authenticateJWT, (req: AuthenticatedRequest, res: Response) => {
  return res.status(200).json({ user: req.user });
});

export default router;
