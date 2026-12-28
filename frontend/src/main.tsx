import { useEffect, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/api';

Amplify.configure({
  API: { GraphQL: {
    endpoint: import.meta.env.VITE_API_URL,
    apiKey: import.meta.env.VITE_API_KEY,
    defaultAuthMode: 'apiKey',
  } },
});
const client = generateClient();
type Item = { id: string; title: string };

function App() {
  const [items, setItems] = useState<Item[]>([]);
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');
  const merge = (next: Item[]) =>
    setItems((old) => [...new Map([...old, ...next].map((i) => [i.id, i])).values()].sort((a, b) => +b.id - +a.id));

  useEffect(() => {
    const sub = (client.graphql({ query: 'subscription { onItemAdded { id title } }' }) as any)
      .subscribe({
        next: ({ data }: any) => merge([data.onItemAdded]),
        error: () => setError('Live updates stopped. Reload the page.'),
      });
    (client.graphql({ query: 'query { items { id title } }' }) as Promise<any>)
      .then((r) => merge(r.data.items))
      .catch(() => setError('Could not load items. Reload the page.'));
    return () => sub.unsubscribe();
  }, []);

  async function add(e: FormEvent) {
    e.preventDefault();
    try {
      await client.graphql({ query: 'mutation($title: String!) { addItem(title: $title) { id title } }', variables: { title } });
      setTitle('');
      setError('');
    } catch {
      setError('Could not add the item. Try again.');
    }
  }

  return (
    <main>
      <h1>Items</h1>
      <form onSubmit={add}>
        <input aria-label="Title" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} />
        <button>Add item</button>
      </form>
      {error && <p role="alert">{error}</p>}
      <ul>{items.map((i) => <li key={i.id}>{i.title}</li>)}</ul>
    </main>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
