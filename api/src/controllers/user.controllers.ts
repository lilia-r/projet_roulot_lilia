import { Request, Response } from 'express';
import { Op } from 'sequelize';
import { TokenExpiredError } from 'jsonwebtoken';
import db from '../models';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from '../utils/jwt.utils';

// GET /api/users
export const getAllUsers = async (req: Request, res: Response) => {
  try {
    // Récupère les utilisateurs sans inclure leur mot de passe dans la réponse.
    const users = await db.users.findAll({
      attributes: { exclude: ['password'] },
    });
    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ message: 'Erreur récupération users', error });
  }
};

// POST /api/users
export const createUser = async (req: Request, res: Response) => {
  try {
    const { username, email, password } = req.body;

    // 1. Vérification de la présence et du caractère non vide des champs obligatoires
    if (
      typeof username !== 'string' ||
      !username.trim() ||
      typeof email !== 'string' ||
      !email.trim() ||
      typeof password !== 'string' ||
      !password.trim()
    ) {
      return res.status(400).json({
        message: 'Les champs username, email et password sont obligatoires.',
      });
    }

    // 2. Vérification du format de l'email et de la longueur minimale du mot de passe
    const normalizedEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Format d’email invalide.' });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: 'Le mot de passe doit contenir au moins 6 caractères.',
      });
    }

    // 3. Vérification de l'unicité de l'email en base de données
    const existingUser = await db.users.findOne({
      where: { email: normalizedEmail },
    });
    if (existingUser) {
      return res.status(409).json({ message: 'Cet email est déjà utilisé.' });
    }

    // 4. Création de l'utilisateur dans la base
    const newUser = await db.users.create({
      username: username.trim(),
      email: normalizedEmail,
      password,
    });

    // On renvoie l'utilisateur créé sans exposer son mot de passe
    const { password: _, ...userWithoutPassword } = newUser.toJSON();
    return res.status(201).json(userWithoutPassword);
  } catch (error) {
    return res.status(500).json({ message: 'Erreur création user', error });
  }
};

// POST /api/signup : crée un compte utilisateur depuis le formulaire Angular d'inscription
export const signUp = async (req: Request, res: Response) => {
  try {
    // On accepte "name" (envoyé par le front Angular) ou "username" par compatibilité
    const rawName = req.body.name ?? req.body.username;
    const { email, password } = req.body;

    // 1. Vérifie que les champs obligatoires sont présents et non vides
    if (
      typeof rawName !== 'string' ||
      !rawName.trim() ||
      typeof email !== 'string' ||
      !email.trim() ||
      typeof password !== 'string' ||
      !password.trim()
    ) {
      return res.status(400).json({
        message: 'Les champs nom, email et mot de passe sont obligatoires.',
      });
    }

    // 2. Normalise l'email et vérifie son format + longueur minimale du mot de passe
    const normalizedEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Format d’email invalide.' });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: 'Le mot de passe doit contenir au moins 6 caractères.',
      });
    }

    // 3. Empêche la création de deux comptes avec la même adresse email (code HTTP 409 Conflict)
    const existingUser = await db.users.findOne({
      where: { email: normalizedEmail },
    });
    if (existingUser) {
      return res.status(409).json({ message: 'Cet email est déjà utilisé.' });
    }

    // 4. Enregistre le nouvel utilisateur en base PostgreSQL via Sequelize
    const newUser = await db.users.create({
      username: rawName.trim(),
      email: normalizedEmail,
      password,
    });

    // 5. Génère les JWT et renvoie 201 Created sans exposer le mot de passe
    const tokenPayload = {
      id: newUser.id,
      email: newUser.email,
      username: newUser.username,
    };
    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    res.setHeader('Authorization', `Bearer ${accessToken}`);

    return res.status(201).json({
      message: 'Inscription réussie.',
      user: {
        id: newUser.id,
        name: newUser.username,
        email: newUser.email,
      },
      accessToken,
      refreshToken,
    });
  } catch (error) {
    return res.status(500).json({ message: "Erreur lors de l'inscription.", error });
  }
};

// POST /api/utilisateur/login : vérifie les identifiants, signe un JWT d'accès (+ refresh)
// et place le token dans le header Authorization: Bearer <token> sans jamais renvoyer le mot de passe
export const login = async (req: Request, res: Response) => {
  try {
    // Accepte les formats courants : { email, password } ou { login, pass } ou { username, password }
    const rawIdentifier = req.body.email ?? req.body.login ?? req.body.username;
    const rawPassword = req.body.password ?? req.body.pass;

    if (
      typeof rawIdentifier !== 'string' ||
      !rawIdentifier.trim() ||
      typeof rawPassword !== 'string' ||
      !rawPassword.trim()
    ) {
      return res.status(400).json({
        message: 'Identifiant (email/login) et mot de passe requis.',
      });
    }

    const identifier = rawIdentifier.trim();
    const user = await db.users.findOne({
      where: {
        [Op.or]: [{ email: identifier.toLowerCase() }, { username: identifier }],
      },
    });

    if (!user || user.password !== rawPassword) {
      return res.status(401).json({
        message: 'Identifiants invalides.',
      });
    }

    const tokenPayload = {
      id: user.id,
      email: user.email,
      username: user.username,
    };

    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    // Envoie le JWT dans le header Authorization au format Bearer (Cas 1 Postman)
    res.setHeader('Authorization', `Bearer ${accessToken}`);

    // Réponse JSON propre sans aucun champ password / pass
    return res.status(200).json({
      message: 'Connexion réussie.',
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
      },
      accessToken,
      refreshToken,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Erreur lors de la connexion.', error });
  }
};

// POST /api/utilisateur/refresh : renouvelle un JWT d'accès à partir d'un refreshToken valide
export const refreshAccessToken = (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  const headerToken =
    authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.slice('Bearer '.length).trim()
      : undefined;

  const refreshToken =
    typeof req.body?.refreshToken === 'string' && req.body.refreshToken.trim()
      ? req.body.refreshToken.trim()
      : headerToken;

  if (!refreshToken) {
    return res.status(401).json({
      message: 'Refresh token manquant.',
    });
  }

  try {
    const decoded = verifyRefreshToken(refreshToken);
    const newAccessToken = generateAccessToken({
      id: decoded.id,
      email: decoded.email,
      username: decoded.username,
    });

    res.setHeader('Authorization', `Bearer ${newAccessToken}`);

    return res.status(200).json({
      message: "Token d'accès rafraîchi.",
      accessToken: newAccessToken,
    });
  } catch (error) {
    if (error instanceof TokenExpiredError) {
      return res.status(401).json({
        message: 'Refresh token expiré. Veuillez vous reconnecter.',
      });
    }
    return res.status(401).json({
      message: 'Refresh token invalide.',
    });
  }
};
