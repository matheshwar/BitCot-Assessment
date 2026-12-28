import { cleanTitle } from './validate';

export const handler = async (event: { arguments: { title: string } }) => {
  const res = await fetch(process.env.SERVER_URL!, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      query: 'mutation($title: String!) { addItem(title: $title) { id title } }',
      variables: { title: cleanTitle(event.arguments.title) },
    }),
  });
  const body = (await res.json()) as { data?: { addItem: unknown }; errors?: { message: string }[] };
  if (!res.ok || body.errors || !body.data) throw new Error(body.errors?.[0]?.message ?? 'Server error');
  return body.data.addItem;
};
