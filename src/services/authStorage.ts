export interface AuthUser {
  username: string;
  displayName: string;
  createdAt: string;
}

interface StoredUserRecord extends AuthUser {
  passwordHash: string;
}

const USERS_STORAGE_KEY = 'ttabo_users_v1';
const SESSION_STORAGE_KEY = 'ttabo_current_user_v1';

async function hashPassword(password: string): Promise<string> {
  try {
    if (window.crypto?.subtle) {
      const encoded = new TextEncoder().encode(`ttabo:${password}`);
      const digest = await window.crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fallback below if subtle crypto is unavailable
  }
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    hash = (hash * 31 + password.charCodeAt(i)) >>> 0;
  }
  return `fb-${hash.toString(16)}`;
}

function readStoredUsers(): StoredUserRecord[] {
  try {
    const raw = window.localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredUserRecord[]) : [];
  } catch {
    return [];
  }
}

function writeStoredUsers(users: StoredUserRecord[]): void {
  try {
    window.localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
  } catch {
    // Ignore storage quota errors safely
  }
}

function persistSession(user: AuthUser | null): void {
  try {
    if (user) {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user));
    } else {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors safely
  }
}

export function getCurrentUser(): AuthUser | null {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    if (parsed && typeof parsed.username === 'string' && typeof parsed.displayName === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export async function registerUser(params: {
  username: string;
  password: string;
  displayName: string;
}): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
  const normalizedUsername = params.username.trim();
  const rawPassword = params.password;
  const trimmedName = params.displayName.trim();

  if (!normalizedUsername || !rawPassword.trim() || !trimmedName) {
    return {
      ok: false,
      error: '아이디, 비밀번호, 이름(또는 닉네임)을 모두 입력해 주세요.',
    };
  }

  if (normalizedUsername.length < 2) {
    return {
      ok: false,
      error: '아이디는 2글자 이상으로 입력해 주세요.',
    };
  }

  if (rawPassword.length < 4) {
    return {
      ok: false,
      error: '비밀번호는 4자리 이상으로 입력해 주세요.',
    };
  }

  const users = readStoredUsers();
  const duplicate = users.some(
    (u) => u.username.toLowerCase() === normalizedUsername.toLowerCase(),
  );
  if (duplicate) {
    return {
      ok: false,
      error: '이미 사용 중인 아이디입니다. 다른 아이디를 입력해 주세요.',
    };
  }

  const passwordHash = await hashPassword(rawPassword);
  const newUserRecord: StoredUserRecord = {
    username: normalizedUsername,
    displayName: trimmedName,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  writeStoredUsers([...users, newUserRecord]);

  const sessionUser: AuthUser = {
    username: newUserRecord.username,
    displayName: newUserRecord.displayName,
    createdAt: newUserRecord.createdAt,
  };
  persistSession(sessionUser);

  return { ok: true, user: sessionUser };
}

export async function loginUser(params: {
  username: string;
  password: string;
}): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
  const normalizedUsername = params.username.trim();
  const rawPassword = params.password;

  if (!normalizedUsername || !rawPassword.trim()) {
    return {
      ok: false,
      error: '아이디와 비밀번호를 모두 입력해 주세요.',
    };
  }

  const users = readStoredUsers();
  const matched = users.find(
    (u) => u.username.toLowerCase() === normalizedUsername.toLowerCase(),
  );

  if (!matched) {
    return {
      ok: false,
      error: '가입된 아이디를 찾을 수 없습니다. 아이디를 확인하거나 회원가입을 진행해 주세요.',
    };
  }

  const incomingHash = await hashPassword(rawPassword);
  if (matched.passwordHash !== incomingHash) {
    return {
      ok: false,
      error: '비밀번호가 일치하지 않습니다. 다시 확인해 주세요.',
    };
  }

  const sessionUser: AuthUser = {
    username: matched.username,
    displayName: matched.displayName,
    createdAt: matched.createdAt,
  };
  persistSession(sessionUser);

  return { ok: true, user: sessionUser };
}

export function logoutUser(): void {
  persistSession(null);
}
