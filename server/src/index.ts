import { ApolloServer } from '@apollo/server';
import { startStandaloneServer } from '@apollo/server/standalone';
import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';
import { createServer } from 'node:http';
import { Pool } from 'pg';

const secrets = new SecretsManagerClient({});
const pool = new Pool({
  host: process.env.DB_HOST, database: 'app', user: 'appadmin', ssl: true,
  password: async () => {
    const out = await secrets.send(new GetSecretValueCommand({ SecretId: process.env.DB_SECRET_ARN }));
    return JSON.parse(out.SecretString!).password as string;
  },
});

const typeDefs = `
  type Item { id: ID!, title: String! }
  type Query { items: [Item!]! }
  type Mutation { addItem(title: String!): Item! }
`;
const resolvers = {
  Query: { items: async () => (await pool.query('SELECT id, title FROM items ORDER BY id DESC LIMIT 100')).rows },
  Mutation: {
    addItem: async (_: unknown, { title }: { title: string }) =>
      (await pool.query('INSERT INTO items (title) VALUES ($1) RETURNING id, title', [title])).rows[0],
  },
};

async function main() {
  await pool.query('CREATE TABLE IF NOT EXISTS items (id SERIAL PRIMARY KEY, title VARCHAR(200) NOT NULL)');

  // Apollo listens on 4001 inside the container; port 4000 adds /health for the ALB.
  await startStandaloneServer(new ApolloServer({ typeDefs, resolvers }), { listen: { port: 4001, host: '127.0.0.1' } });
  createServer(async (req, res) => {
    if (req.url === '/health') return void res.end('ok');
    try {
      const chunks: Buffer[] = [];
      for await (const c of req) chunks.push(c);
      const upstream = await fetch('http://127.0.0.1:4001/', {
        method: req.method,
        headers: { 'content-type': 'application/json' },
        body: req.method === 'POST' ? Buffer.concat(chunks).toString() : undefined,
      });
      res.writeHead(upstream.status, { 'content-type': 'application/json' });
      res.end(await upstream.text());
    } catch {
      res.writeHead(502).end();
    }
  }).listen(4000);
}

main().catch((err) => { console.error(err); process.exit(1); });
