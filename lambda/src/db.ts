import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';
import { Pool } from 'pg';

const secrets = new SecretsManagerClient({});

// Read on every new connection so password rotation is picked up.
async function password(): Promise<string> {
  const out = await secrets.send(new GetSecretValueCommand({ SecretId: process.env.DB_SECRET_ARN }));
  return JSON.parse(out.SecretString!).password;
}

export const pool = new Pool({
  host: process.env.DB_HOST, database: 'app', user: 'appadmin',
  password, ssl: true, max: 1,
});
