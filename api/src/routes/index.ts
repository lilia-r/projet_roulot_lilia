import { Router } from 'express';
import pollutionRoutes from './pollution.routes';
import userRoutes from './user.routes';
import utilisateurRoutes from './utilisateur.routes';
import { signUp } from '../controllers/user.controllers';

const router = Router();

// Regroupe les routes de l'API par ressource (toutes préfixées par /api dans index.ts)
router.use('/pollutions', pollutionRoutes);
router.use('/users', userRoutes);
// Routes d'authentification JWT : POST /api/utilisateur/login, /refresh, /register, GET /me
router.use('/utilisateur', utilisateurRoutes);
// Route d'inscription appelée par AuthService côté Angular (POST /api/signup)
router.post('/signup', signUp);

export default router;
