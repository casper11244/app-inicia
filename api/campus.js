import { DatabaseSync } from 'node:sqlite';
import { randomBytes, randomUUID, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { moodleClient } from './moodle.js';

export class CampusError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const reject = (status, message) => { throw new CampusError(status, message); };
const digest = value => createHash('sha256').update(value).digest('hex');
function passwordHash(password, salt = randomBytes(16).toString('hex')) {
  return salt + ':' + scryptSync(password, salt, 64).toString('hex');
}

export function createCampus(env = process.env, fetcher = fetch) {
  const demo = env.CAMPUS_DEMO === 'true';
  if (!demo && (!env.MOODLE_URL || !env.MOODLE_TOKEN || !/^\d+$/.test(env.MOODLE_COURSE_ID ?? '') || !/^\d+$/.test(env.MOODLE_STUDENT_ROLE_ID ?? ''))) {
    throw new Error('Configura Moodle o activa CAMPUS_DEMO=true para desarrollo.');
  }
  const moodle = demo ? null : moodleClient({ baseUrl: env.MOODLE_URL, token: env.MOODLE_TOKEN, fetcher });
  const db = new DatabaseSync(env.CAMPUS_DB || 'campus.sqlite');
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL, role TEXT NOT NULL, moodle_id INTEGER UNIQUE
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), expires INTEGER NOT NULL
    );
  `);
  const courseId = Number(env.MOODLE_COURSE_ID || 1);
  const adminEmail = env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = env.ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword || adminPassword.length < 12 || adminPassword.length > 128) {
    throw new Error('Configura ADMIN_EMAIL y ADMIN_PASSWORD con una contraseña de 12 a 128 caracteres.');
  }
  db.prepare('INSERT OR IGNORE INTO users VALUES (?, ?, ?, ?, ?, NULL)')
    .run(randomUUID(), 'Administración académica', adminEmail, passwordHash(adminPassword), 'admin');

  const findEmail = db.prepare('SELECT * FROM users WHERE email = ?');
  const findId = db.prepare('SELECT * FROM users WHERE id = ?');
  const dummyPassword = passwordHash(randomUUID());
  const publicUser = ({ id, name, email, role }) => ({ id, name, email, role });
  function authenticate(token) {
    if (typeof token !== 'string' || !/^[0-9a-f]{64}$/.test(token)) reject(401, 'Inicia sesión.');
    const user = db.prepare('SELECT users.* FROM sessions JOIN users ON users.id = sessions.user_id WHERE token = ? AND expires > ?')
      .get(digest(token), Date.now());
    if (!user) reject(401, 'La sesión no es válida.');
    return user;
  }
  function admin(token) {
    if (authenticate(token).role !== 'admin') reject(403, 'Se requiere autorización académica.');
  }
  function credentials(input) {
    const email = typeof input?.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = input?.password;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
        typeof password !== 'string' || password.length < 12 || password.length > 128) {
      reject(400, 'Escribe un correo válido y una contraseña de 12 a 128 caracteres.');
    }
    return { email, password };
  }
  const pending = new Map();
  function group(token) {
    const user = authenticate(token);
    if (!['admin','coordinator','teacher'].includes(user.role)) reject(403, 'Acceso restringido.');
    if (user.role === 'teacher') return db.prepare("SELECT name FROM users WHERE role='student' ORDER BY name").all();
    return db.prepare("SELECT id,name,email,role FROM users WHERE role!='admin' ORDER BY name").all();
  }
  function assign(token, id, role) {
    admin(token);
    if (!['teacher','coordinator','support'].includes(role)) reject(400, 'Rol inválido.');
    const target = findId.get(id);
    if (!target || target.role !== 'applicant' || pending.has(id) || target.moodle_id) reject(409, 'La solicitud ya fue procesada.');
    db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role,id);
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id);
    return publicUser(findId.get(id));
  }
  async function approveUser(user) {
    let moodleId = user.moodle_id;
    if (moodle) {
      const username = 'iinicia_' + user.id.replaceAll('-', '');
      const matches = await moodle('core_user_get_users_by_field', { field: 'username', 'values[0]': username });
      const existing = matches.find(account => account.username === username);
      if (!moodleId) {
        const [firstName, ...surname] = user.name.split(/\s+/);
        const created = existing ?? (await moodle('core_user_create_users', {
          'users[0][username]': username,
          'users[0][firstname]': firstName,
          'users[0][lastname]': surname.join(' ') || '.',
          'users[0][email]': user.email,
          'users[0][auth]': env.MOODLE_AUTH_PLUGIN || 'manual',
          'users[0][password]': 'Aa1!' + randomBytes(24).toString('hex'),
        }))[0];
        if (!Number.isInteger(created?.id)) throw new Error('Moodle no confirmó el alta de la cuenta.');
        moodleId = created.id;
        db.prepare('UPDATE users SET moodle_id = ? WHERE id = ?').run(moodleId, user.id);
      }
      await moodle('enrol_manual_enrol_users', {
        'enrolments[0][roleid]': env.MOODLE_STUDENT_ROLE_ID,
        'enrolments[0][userid]': String(moodleId),
        'enrolments[0][courseid]': String(courseId),
      });
    }
    db.prepare("UPDATE users SET role = 'student' WHERE id = ?").run(user.id);
    return publicUser(findId.get(user.id));
  }
  return {
    group, assign,
    async enter(token, id) {
      const user = authenticate(token);
      if (!moodle || user.role !== 'student' || !user.moodle_id) reject(403, 'Se requiere matrícula activa.');
      const course = (await this.courses(token)).find(item => String(item.id) === id);
      if (!course) reject(403, 'Curso sin autorización.');
      const username = 'iinicia_' + user.id.replaceAll('-', '');
      const result = await moodle('auth_userkey_request_login_url', { 'user[username]': username });
      const url = new URL(result.loginurl);
      if (url.origin !== new URL(env.MOODLE_URL).origin) reject(502, 'Destino inválido.');
      url.searchParams.set('wantsurl', course.url);
      return { url: url.href };
    },
    register(input) {
      const { email, password } = credentials(input);
      const name = typeof input?.name === 'string' ? input.name.trim() : '';
      if (name.length < 2 || name.length > 120) reject(400, 'Escribe tu nombre completo.');
      const id = randomUUID();
      const result = db.prepare("INSERT OR IGNORE INTO users VALUES (?, ?, ?, ?, 'applicant', NULL)")
        .run(id, name, email, passwordHash(password));
      if (!result.changes) reject(409, 'El correo ya está registrado.');
      return publicUser(findId.get(id));
    },
    login(input) {
      const { email, password } = credentials(input);
      const user = findEmail.get(email);
      const stored = user?.password ?? dummyPassword;
      const candidate = passwordHash(password, stored.split(':')[0]);
      if (!timingSafeEqual(Buffer.from(stored), Buffer.from(candidate)) || !user) reject(401, 'Credenciales incorrectas.');
      const token = randomBytes(32).toString('hex');
      db.prepare('DELETE FROM sessions WHERE expires <= ?').run(Date.now());
      db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(digest(token), user.id, Date.now() + 8 * 3600000);
      return { token, user: publicUser(user) };
    },
    logout(token) {
      authenticate(token);
      db.prepare('DELETE FROM sessions WHERE token = ?').run(digest(token));
      return { ok: true };
    },
    me: token => publicUser(authenticate(token)),
    applicants(token) {
      admin(token);
      return db.prepare("SELECT id, name, email, role FROM users WHERE role = 'applicant' ORDER BY name").all();
    },
    async approve(token, id) {
      admin(token);
      const user = findId.get(id);
      if (!user || !['applicant', 'student'].includes(user.role)) reject(404, 'Solicitud no encontrada.');
      if (user.role === 'student') return publicUser(user);
      if (!pending.has(id)) pending.set(id, approveUser(user).finally(() => pending.delete(id)));
      return pending.get(id);
    },
    async courses(token) {
      const user = authenticate(token);
      if (user.role !== 'student') return [];
      if (demo) return [{ id: courseId, title: 'Introducción a IINICIA', description: 'Curso de prueba para comprobar tu acceso al campus.', url: null }];
      const courses = await moodle('core_enrol_get_users_courses', { userid: String(user.moodle_id) });
      return courses.map(course => ({
        id: course.id, title: course.fullname, description: course.shortname,
        url: new URL('course/view.php?id=' + course.id, env.MOODLE_URL.replace(/\/?$/, '/')).href,
      }));
    },
  };
}
