'use client';
import { useEffect, useState } from 'react';

async function api(path, { token, body, method } = {}) {
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body) headers['Content-Type'] = 'application/json';
  const response = await fetch('/api/' + path, {
    method: method || (body ? 'POST' : 'GET'), headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'No se pudo completar la solicitud.');
  return data;
}

export default function Campus() {
  const [session, setSession] = useState(null);
  const [register, setRegister] = useState(false);
  const [items, setItems] = useState([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function refresh(current) {
    if (current.user.role === 'admin') setItems(await api('applicants', current));
    else setItems(await api('courses', current));
  }
  useEffect(() => {
    let active = true;
    const token = sessionStorage.getItem('iinicia-session');
    if (token) api('me', { token }).then(user => {
      if (active) { const current = { token, user }; setSession(current); return refresh(current); }
    }).catch(error => { if (active) setMessage(error.message); });
    return () => { active = false; };
  }, []);

  async function run(operation) {
    setBusy(true);
    setMessage('');
    try { await operation(); }
    catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }

  function submit(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    run(async () => {
      if (register) await api('register', { body });
      const current = await api('login', { body: { email: body.email, password: body.password } });
      sessionStorage.setItem('iinicia-session', current.token);
      setItems([]);
      setSession(current);
      await refresh(current);
    });
  }

  return <section id="campus">
    <h2>Mi Campus</h2>
    {message && <p role="status">{message}</p>}
    {!session ? <>
      <form onSubmit={submit} className="campus-form">
        {register && <label>Nombre completo<input name="name" required minLength={2} maxLength={120} autoComplete="name" /></label>}
        <label>Correo<input type="email" name="email" autoComplete="email" required /></label>
        <label>Contraseña<input type="password" name="password" autoComplete={register ? 'new-password' : 'current-password'} minLength={12} maxLength={128} required /></label>
        <button disabled={busy}>{register ? 'Crear cuenta' : 'Iniciar sesión'}</button>
      </form>
      <button type="button" disabled={busy} onClick={() => { setMessage(''); setRegister(!register); }}>{register ? 'Ya tengo cuenta' : 'Registrarme'}</button>
    </> : <>
      <p>Hola, {session.user.name}.</p>
      {session.user.role === 'applicant' && <p>Tu cuenta está pendiente de autorización académica.</p>}
      {session.user.role === 'admin' && <h3>Solicitudes pendientes</h3>}
      {session.user.role === 'student' && <h3>Mis cursos</h3>}
      {session.user.role !== 'applicant' && !items.length && <p>Sin elementos disponibles.</p>}
      <ul>{items.map(item => <li key={item.id}>
        {session.user.role === 'admin' ? <>
          {item.name} ({item.email}) <button disabled={busy} onClick={() => run(async () => {
            await api('applicants/' + item.id + '/approve', { token: session.token, method: 'POST' });
            await refresh(session);
          })}>Autorizar y matricular</button>
        </> : <>{item.title} {item.url && <a href={item.url}>Abrir en Moodle</a>}</>}
      </li>)}</ul>
      <button disabled={busy} onClick={() => run(async () => {
        try { await api('logout', { token: session.token, method: 'POST' }); }
        finally { sessionStorage.removeItem('iinicia-session'); setSession(null); setItems([]); }
      })}>Cerrar sesión</button>
    </>}
  </section>;
}
