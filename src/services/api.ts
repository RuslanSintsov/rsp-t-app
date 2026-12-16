export type UserRole =
  | 'Начальник'
  | 'Главный инженер'
  | 'Технолог'
  | 'Мастер'
  | 'Лаборант'
  | 'Технический директор'
  | 'Генеральный директор';

export const ALLOWED_ROLES: UserRole[] = [
  'Начальник',
  'Главный инженер',
  'Технолог',
  'Мастер',
  'Лаборант',
  'Технический директор',
  'Генеральный директор',
];

export type UserStatus = 'approved' | 'pending' | 'banned';

export interface IUser {
  id: string;
  username: string;
  email: string;
  role: UserRole | string;
  firstName: string;
  lastName: string;
  phone?: string;
  position: string;
  department: string;
  isActive: boolean;
  status?: UserStatus;
}

export interface ILoginData {
  email: string;
  password: string;
}

export interface IRegistrationData {
  username: string;
  email: string;
  password: string;
  role: string;
  firstName: string;
  lastName: string;
  phone?: string;
  position: string;
  department: string;
}

export interface IAuthResponse {
  token: string;
  user: IUser;
  message: string;
}

export interface IStoredUser extends IUser {
  password: string;
  status: UserStatus;
}

const PROJECT_ID = 'xstveexcztldkxzdebwt';
const USERS_REST_URL = `https://${PROJECT_ID}.supabase.co/rest/v1/app_users`;
const SUPABASE_KEY = 'sb_publishable_mFkuyG_3AuX4vihQTQykNw_TZVKtzVF';
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhzdHZlZXhjenRsZGt4emRlYnd0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM5MDY4NzksImV4cCI6MjA4OTQ4Mjg3OX0.fO0eV0fP5Q9Z2N4j8k9m1L3p7r9t1v3x5z7b9d1f3h5';

// Внимание: замените строку SUPABASE_KEY выше на ваш действующий anon-ключ из weldingStorage.ts!
const TOKEN_STORAGE_KEY = 'rspt_auth_token';

// Белый список руководства и разрешенных сотрудников
interface WhitelistRule {
  role: UserRole;
  lastName: string;
  firstNamePrefix: string;
  phones: string[];
  isAdmin?: boolean;
}

const WHITELIST: WhitelistRule[] = [
  {
    role: 'Начальник',
    lastName: 'велик',
    firstNamePrefix: 'николай',
    phones: ['79080458891', '79105272187'],
  },
  {
    role: 'Генеральный директор',
    lastName: 'грачев',
    firstNamePrefix: 'роман',
    phones: ['79858017109'],
  },
  {
    role: 'Технический директор',
    lastName: 'резанов',
    firstNamePrefix: 'виктор',
    phones: ['79175136633'],
  },
  {
    role: 'Главный инженер',
    lastName: 'синцов',
    firstNamePrefix: 'р',
    phones: ['79025437483'],
    isAdmin: true,
  },
  {
    role: 'Технолог',
    lastName: 'борисов',
    firstNamePrefix: 'сергей',
    phones: ['79208726215'],
  },
];

function normalizePhone(raw?: string): string {
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('8')) {
    return '7' + digits.slice(1);
  }
  if (digits.length === 10) {
    return '7' + digits;
  }
  return digits;
}

function checkWhitelist(
  role: string,
  firstName: string,
  lastName: string,
  phone?: string
): WhitelistRule | null {
  const normPhone = normalizePhone(phone);
  const f = firstName.trim().toLowerCase().replace(/ё/g, 'е');
  const l = lastName.trim().toLowerCase().replace(/ё/g, 'е');

  for (const rule of WHITELIST) {
    if (rule.role !== role) continue;
    const phoneMatch = rule.phones.includes(normPhone);
    const nameMatch =
      (l.includes(rule.lastName) && f.startsWith(rule.firstNamePrefix)) ||
      (f.includes(rule.lastName) && l.startsWith(rule.firstNamePrefix));

    if (phoneMatch && nameMatch) {
      return rule;
    }
  }
  return null;
}
const getHeaders = () => ({
  'Content-Type': 'application/json',
  apikey: SUPABASE_KEY,
  Authorization: `Bearer ${SUPABASE_KEY}`,
});

const DEFAULT_ADMIN: IStoredUser = {
  id: 'admin-maeestro',
  username: 'maeestro@list.ru',
  email: 'maeestro@list.ru',
  password: 'Rspt2026',
  role: 'Главный инженер',
  firstName: 'Руслан',
  lastName: 'Синцов',
  phone: '+79025437483',
  position: 'Главный инженер',
  department: 'РСП-Т',
  isActive: true,
  status: 'approved',
};

export const authApi = {
  // Получить всех пользователей из облака
  async fetchAllUsers(): Promise<IStoredUser[]> {
    const res = await fetch(`${USERS_REST_URL}?select=id,email,data&order=created_at.desc`, {
      method: 'GET',
      headers: getHeaders(),
    });
    if (!res.ok) {
      throw new Error(`Ошибка загрузки пользователей: ${res.status}`);
    }
    const rows: Array<{ id: string; email: string; data: IStoredUser }> = await res.json();
    const list = rows.map((r) => r.data);

    // Гарантируем, что главный админ всегда есть в базе
    if (!list.some((u) => u.email.toLowerCase() === DEFAULT_ADMIN.email)) {
      await this.saveUser(DEFAULT_ADMIN);
      return [DEFAULT_ADMIN, ...list];
    }
    return list;
  },

  async saveUser(user: IStoredUser): Promise<void> {
    const res = await fetch(USERS_REST_URL, {
      method: 'POST',
      headers: {
        ...getHeaders(),
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify({
        id: user.id,
        email: user.email.toLowerCase(),
        data: user,
      }),
    });
    if (!res.ok) {
      throw new Error(`Ошибка сохранения пользователя: ${res.status}`);
    }
  },

  async deleteUser(id: string): Promise<void> {
    const res = await fetch(`${USERS_REST_URL}?id=eq.${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    if (!res.ok) {
      throw new Error(`Ошибка удаления пользователя: ${res.status}`);
    }
  },

  // Регистрация с проверкой белого списка по должности, ФИО и телефону
  async register(data: IRegistrationData): Promise<IAuthResponse> {
    const matchedRule = checkWhitelist(data.role, data.firstName, data.lastName, data.phone);

    if (!matchedRule) {
      throw new Error('Регистрация недоступна или данные не совпадают. Обратитесь к администратору.');
    }

    const emailNormalized = data.email.trim().toLowerCase();
    const users = await this.fetchAllUsers();

    // Если это админ (Синцов Р.О.), разрешаем обновить/создать учетку сразу активной
    const isAdminUser = !!matchedRule.isAdmin || emailNormalized === 'maeestro@list.ru';
    const existing = users.find((u) => u.email.toLowerCase() === emailNormalized);

    if (existing && !isAdminUser) {
      if (existing.status === 'banned') {
        throw new Error('Ваша учетная запись заблокирована. Обратитесь к администратору.');
      }
      if (existing.status === 'pending') {
        throw new Error('Ваша заявка уже отправлена и ожидает согласования администратором.');
      }
      throw new Error('Пользователь с таким email уже зарегистрирован.');
    }

    const userStatus: UserStatus = isAdminUser ? 'approved' : 'pending';

    const newUser: IStoredUser = {
      id: existing?.id || `user-${Date.now()}`,
      username: emailNormalized,
      email: emailNormalized,
      password: data.password,
      role: data.role,
      firstName: data.firstName.trim(),
      lastName: data.lastName.trim(),
      phone: data.phone?.trim() || '',
      position: data.role,
      department: data.department || 'РСП-Т',
      isActive: userStatus === 'approved',
      status: userStatus,
    };

    await this.saveUser(newUser);

    if (userStatus === 'pending') {
      throw new Error(
        'Заявка на регистрацию принята! Ожидайте подтверждения администратором (Главным инженером).'
      );
    }

    const token = `token:${newUser.id}`;
    localStorage.setItem(TOKEN_STORAGE_KEY, token);

    const { password, ...userWithoutPassword } = newUser;
    return { token, user: userWithoutPassword, message: 'Регистрация успешна' };
  },

  // Вход с проверкой статуса согласования и бана
  async login(data: ILoginData): Promise<IAuthResponse> {
    const emailNormalized = data.email.trim().toLowerCase();
    const users = await this.fetchAllUsers();

    const foundUser = users.find(
      (u) => u.email.toLowerCase() === emailNormalized && u.password === data.password
    );

    if (!foundUser) {
      throw new Error('Неверный email или пароль');
    }

    if (foundUser.status === 'banned') {
      throw new Error('Доступ закрыт: учетная запись заблокирована администратором.');
    }

    if (foundUser.status === 'pending') {
      throw new Error('Ваша заявка еще не согласована администратором. Обратитесь к администратору.');
    }

    const token = `token:${foundUser.id}`;
    localStorage.setItem(TOKEN_STORAGE_KEY, token);

    const { password, ...userWithoutPassword } = foundUser;
    return { token, user: userWithoutPassword, message: 'Вход выполнен' };
  },

  async getCurrentUser(): Promise<IUser> {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token || !token.startsWith('token:')) {
      throw new Error('Не авторизован');
    }

    const userId = token.replace('token:', '');
    const users = await this.fetchAllUsers();
    const foundUser = users.find((u) => u.id === userId);

    if (!foundUser || foundUser.status !== 'approved') {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      throw new Error('Доступ отозван или пользователь не найден');
    }

    const { password, ...userWithoutPassword } = foundUser;
    return userWithoutPassword;
  },

  logout() {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem('token');
  },
};

export default authApi;
