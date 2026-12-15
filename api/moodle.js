export function moodleClient({ baseUrl, token, fetcher = fetch }) {
 const endpoint = new URL('webservice/rest/server.php', baseUrl.replace(/\/?$/, '/'));
 if (endpoint.protocol !== 'https:' || endpoint.username || endpoint.password) {
  throw new Error('Configura una URL HTTPS de Moodle sin credenciales en la URL.');
 }
 return async function call(operation, fields) {
  const form = new URLSearchParams(fields);
  form.set('wstoken', token);
  form.set('wsfunction', operation);
  form.set('moodlewsrestformat', 'json');
  const response = await fetcher(endpoint, {
   method: 'POST', body: form, redirect: 'error', signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('Moodle rechazó la solicitud.');
  const payload = await response.json();
  if (payload?.exception || payload?.errorcode) throw new Error('Moodle devolvió un error de servicio.');
  return payload;
 };
}
