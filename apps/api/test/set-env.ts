import { testEnv } from './test-env';

// Corre antes de cada archivo de test: el env debe estar listo antes de importar la app.
Object.assign(process.env, testEnv());
