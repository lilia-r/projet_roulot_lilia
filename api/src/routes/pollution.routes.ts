import { Router } from 'express';
import {
  getAllPollutions,
  createPollution,
  deletePollution,
} from '../controllers/pollution.controllers';
import { authenticateJWT } from '../middleware/auth.middleware';

const router = Router();

// Protège toutes les routes /api/pollutions avec le middleware de contrôle JWT (Authorization: Bearer <token>)
router.use(authenticateJWT);

// Associe chaque adresse et méthode HTTP à son contrôleur.
router.get('/', getAllPollutions);
router.post('/', createPollution);
router.delete('/:id', deletePollution);

export default router;
