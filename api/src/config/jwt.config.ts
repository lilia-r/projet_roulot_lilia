import type { SignOptions } from 'jsonwebtoken';

// Configuration centralisée des paramètres JWT lus depuis les variables d'environnement (.env / Render)
const defaultAccessSecret = 'dev_access_secret_a_changer_en_production';
const defaultRefreshSecret = 'dev_refresh_secret_a_changer_en_production';

export const jwtConfig = {
  // Secret servant à signer et vérifier les JWT d'accès
  accessSecret: process.env.ACCESS_TOKEN_SECRET || process.env.JWT_SECRET || defaultAccessSecret,
  // Secret distinct pour les JWT de rafraîchissement
  refreshSecret: process.env.REFRESH_TOKEN_SECRET || defaultRefreshSecret,
  // Durée de vie du token d'accès (passer JWT_EXPIRES_IN=5s pour tester le cas d'expiration)
  accessExpiresIn: (process.env.JWT_EXPIRES_IN || '15m') as SignOptions['expiresIn'],
  // Durée de vie du token de rafraîchissement
  refreshExpiresIn: (process.env.JWT_REFRESH_EXPIRES_IN || '7d') as SignOptions['expiresIn'],
};

if (!process.env.ACCESS_TOKEN_SECRET && !process.env.JWT_SECRET) {
  console.warn(
    '[JWT] Attention : ACCESS_TOKEN_SECRET non défini dans les variables d’environnement (secret de développement utilisé).',
  );
}
