import { Router } from 'express';
import bcrypt from 'bcryptjs';
import type { LoginRequest, PasswordChange, RegisterRequest, TeamMember, UserRole } from '../types';
import { currentUser, issueToken, requireAuth, revokeToken, toPublicUser } from '../auth';
import { db, type Account } from '../db';
import { fail } from '../http';

const ROLE_NAMES: Record<UserRole, string> = {
  owner: 'Власник',
  admin: 'Адміністратор',
  employee: 'Працівник',
};

export const authRouter = Router();

authRouter.post('/login', async (req, res) => {
  const { email = '', password = '', role } = (req.body ?? {}) as Partial<LoginRequest>;
  if (!email.trim() || !password || !role) {
    return fail(422, 'Вкажіть email/телефон, пароль і роль');
  }
  const login = email.trim().toLowerCase();
  const digits = login.replace(/\D/g, '');
  const account = db.data.accounts.find(
    (a) =>
      a.email === login ||
      (digits.length >= 9 && db.member(a.memberId)?.phone.replace(/\D/g, '').endsWith(digits))
  );
  if (!account || !(await bcrypt.compare(password, account.passwordHash))) {
    return fail(401, 'Невірний email/телефон або пароль');
  }
  if (account.role !== role) fail(403, `Цей акаунт не має ролі «${ROLE_NAMES[role]}»`);
  if (account.memberId && db.member(account.memberId)?.active === false) {
    fail(403, 'Акаунт деактивовано власником закладу');
  }
  res.json({ token: issueToken(account), user: toPublicUser(account) });
});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const lastDigits = (phone: string) => phone.replace(/\D/g, '').slice(-9);

authRouter.get('/venues', (_req, res) => {
  res.json(db.data.venues.map((v) => ({ name: v.name })));
});

authRouter.post('/register', async (req, res) => {
  const body = (req.body ?? {}) as Partial<RegisterRequest>;
  const name = (body.name ?? '').trim().replace(/\s+/g, ' ');
  const email = (body.email ?? '').trim().toLowerCase();
  const phone = (body.phone ?? '').trim();
  const venue = body.venue ?? '';
  const password = body.password ?? '';
  const role = body.role;

  if (role !== 'employee' && role !== 'owner') fail(422, 'Оберіть роль: працівник або власник');

  if (name.split(' ').length < 2 || name.length < 5) fail(422, 'Вкажіть прізвище та імʼя');
  if (!EMAIL_RE.test(email)) fail(422, 'Вкажіть коректну електронну пошту');
  if (role === 'employee') {
    if (phone.replace(/\D/g, '').length < 10) fail(422, 'Вкажіть коректний номер телефону');
    if (!db.data.venues.some((v) => v.name === venue)) fail(422, 'Оберіть заклад');
  }
  if (password.length < 8) fail(422, 'Пароль має містити від 8 символів');

  if (db.data.accounts.some((a) => a.email === email)) {
    fail(409, 'Акаунт з такою поштою вже існує');
  }
  if (role === 'employee' && db.data.team.some((m) => lastDigits(m.phone) === lastDigits(phone))) {
    fail(409, 'Акаунт з таким телефоном вже існує');
  }

  if (role === 'owner') {
    const owner: Account = {
      id: db.nextId('u'),
      email,
      name,
      role: 'owner',
      roleLabel: 'Власник бізнесу',
      passwordHash: await bcrypt.hash(password, 10),
    };
    db.data.accounts.push(owner);
    db.commit();
    return res.status(201).json({ token: issueToken(owner), user: toPublicUser(owner) });
  }

  const member: TeamMember = {
    id: db.nextId('t'),
    name,
    role: 'Працівник',
    venue,
    rate: 0,
    active: true,
    phone,
  };
  const account: Account = {
    id: db.nextId('u'),
    email,
    name,
    role: 'employee',
    roleLabel: 'Працівник',
    memberId: member.id,
    venue,
    passwordHash: await bcrypt.hash(password, 10),
  };
  db.data.team.push(member);
  db.data.accounts.push(account);
  db.commit();
  res.status(201).json({ token: issueToken(account), user: toPublicUser(account) });
});

authRouter.get('/me', requireAuth(), (req, res) => {
  res.json(currentUser(req));
});

authRouter.post('/logout', requireAuth(), (req, res) => {
  revokeToken(req.tokenId!);
  res.status(204).end();
});

authRouter.post('/password', requireAuth(), async (req, res) => {
  const { currentPassword = '', newPassword = '' } = (req.body ?? {}) as Partial<PasswordChange>;
  const account = db.data.accounts.find((a) => a.id === currentUser(req).id)!;
  if (!(await bcrypt.compare(currentPassword, account.passwordHash))) {
    fail(422, 'Поточний пароль невірний');
  }
  if (newPassword.length < 8) fail(422, 'Новий пароль має містити від 8 символів');
  account.passwordHash = await bcrypt.hash(newPassword, 10);
  for (const [jti, session] of Object.entries(db.data.sessions)) {
    if (session.userId === account.id && jti !== req.tokenId) delete db.data.sessions[jti];
  }
  db.commit();
  res.status(204).end();
});
