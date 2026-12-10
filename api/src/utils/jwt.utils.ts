import jwt, { JwtPayload } from 'jsonwebtoken';
import { jwtConfig } from '../config/jwt.config';

// Données minimales embarquées dans le payload du JWT (jamais de mot de passe !)
export interface AuthTokenPayload {
  id: number;
  email: string;
  username: string;
}

export type VerifiedAuthPayload = JwtPayload & AuthTokenPayload;

// Génère un JWT d'accès signé avec une durée de vie limitée
export const generateAccessToken = (payload: AuthTokenPayload): string => {
  return jwt.sign(payload, jwtConfig.accessSecret, {
    expiresIn: jwtConfig.accessExpiresIn,
  });
};

// Génère un JWT de rafraîchissement signé avec un secret distinct et une durée de vie plus longue
export const generateRefreshToken = (payload: AuthTokenPayload): string => {
  return jwt.sign(payload, jwtConfig.refreshSecret, {
    expiresIn: jwtConfig.refreshExpiresIn,
  });
};

// Vérifie la signature et l'expiration d'un JWT d'accès
export const verifyAccessToken = (token: string): VerifiedAuthPayload => {
  return jwt.verify(token, jwtConfig.accessSecret) as VerifiedAuthPayload;
};

// Vérifie la signature et l'expiration d'un JWT de rafraîchissement
export const verifyRefreshToken = (token: string): VerifiedAuthPayload => {
  return jwt.verify(token, jwtConfig.refreshSecret) as VerifiedAuthPayload;
};
