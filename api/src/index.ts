import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import routes from './routes';
import db from './models';

// Création et configuration du serveur Express.
const app = express();
const port = Number(process.env.PORT) || 3000;

// Autorise les appels du navigateur, expose le header Authorization (JWT Bearer) et lit le JSON.
app.use(
  cors({
    exposedHeaders: ['Authorization'],
  }),
);
app.use(express.json());

// Route demandée par Render pour valider le démarrage
app.get('/health', (req, res) => {
  res.status(200).send('OK');
});

// Toutes les routes de l'API commencent par /api.
app.use('/api', routes);

// Crée automatiquement les tables manquantes (pollutions, users) dans PostgreSQL au démarrage
db.sequelize
  .sync()
  .then(() => {
    console.log('Base de données synchronisée (tables prêtes).');
    app.listen(port, '0.0.0.0', () => {
      console.log(`Serveur démarré sur le port ${port}`);
    });
  })
  .catch((error) => {
    console.error('Erreur lors de la synchronisation de la base de données :', error);
    process.exit(1);
  });
