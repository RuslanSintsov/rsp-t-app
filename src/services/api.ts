export interface IUser {
  id: string;
  username: string;
  email: string;
  role: string;
  firstName: string;
  lastName: string;
  position: string;
  department: string;
  isActive: boolean;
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
  position: string;
  department: string;
}

export interface IAuthResponse {
  token: string;
  user: IUser;
  message: string;
}

interface IStoredUser extends IUser {
  password: string;
}

const USERS_STORAGE_KEY = 'rspt_registered_users_v2';
const TOKEN_STORAGE_KEY = 'rspt_auth_token';

// Предустановленные аккаунты (работают на любом устройстве)
const DEFAULT_USERS: IStoredUser[] = [
  {
    id: 'admin-maeestro',
    username: 'maeestro@list.ru',
    email: 'maeestro@list.ru',
    password: 'Rspt2026',
    role: 'Администратор',
    firstName: 'Руслан',
    lastName: 'Синцов',
    position: 'Руководитель',
    department: 'РСП-Т',
    isActive: true,
  },
];

const getStoredUsers = (): IStoredUser[] => {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    const localUsers: IStoredUser[] = raw ? JSON.parse(raw) : [];
    const merged = [...DEFAULT_USERS];
    for (const user of localUsers) {
      if (!merged.some((u) => u.email.toLowerCase() === user.email.toLowerCase())) {
        merged.push(user);
      }
    }
    return merged;
  } catch {
    return [...DEFAULT_USERS];
  }
};

const saveStoredUsers = (users: IStoredUser[]) => {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
};

export const authApi = {
  async register(data: IRegistrationData): Promise<IAuthResponse> {
    const users = getStoredUsers();
    const emailNormalized = data.email.trim().toLowerCase();

    if (users.some((u) => u.email.toLowerCase() === emailNormalized)) {
      throw new Error('Пользователь с таким email уже зарегистрирован');
    }

    const newUser: IStoredUser = {
      id: `user-${Date.now()}`,
      username: emailNormalized,
      email: emailNormalized,
      password: data.password,
      role: data.role || 'Технолог',
      firstName: data.firstName.trim(),
      lastName: data.lastName.trim(),
      position: data.position.trim(),
      department: data.department || 'РСП-Т',
      isActive: true,
    };

    users.push(newUser);
    saveStoredUsers(users);

    const token = `token:${newUser.id}`;
    localStorage.setItem(TOKEN_STORAGE_KEY, token);

    const { password, ...userWithoutPassword } = newUser;
    return { token, user: userWithoutPassword, message: 'Регистрация успешна' };
  },

  async login(data: ILoginData): Promise<IAuthResponse> {
    const users = getStoredUsers();
    const emailNormalized = data.email.trim().toLowerCase();

    const foundUser = users.find(
      (u) => u.email.toLowerCase() === emailNormalized && u.password === data.password
    );

    if (!foundUser) {
      throw new Error('Неверный email или пароль');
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
    const users = getStoredUsers();
    const foundUser = users.find((u) => u.id === userId);

    if (!foundUser) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      throw new Error('Пользователь не найден');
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
