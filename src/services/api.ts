// Интерфейсы (оставлены без изменений)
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

const USERS_STORAGE_KEY = 'rspt_registered_users';
const TOKEN_STORAGE_KEY = 'token';

// Общий аккаунт по умолчанию (работает на любом устройстве без регистрации)
const DEFAULT_USERS: IStoredUser[] = [
  {
    id: 'default-admin-1',
    username: 'sintsovro@rsp-m.ru',
    email: 'sintsovro@rsp-m.ru',
    password: 'Rspt2026',
    role: 'Генеральный директор',
    firstName: 'Руслан',
    lastName: 'Синцов',
    position: 'Руководитель',
    department: 'РСП-Т',
    isActive: true,
  },
];

// Вспомогательные функции работы с localStorage
const getStoredUsers = (): IStoredUser[] => {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    const localUsers: IStoredUser[] = raw ? JSON.parse(raw) : [];

    // Объединяем предустановленных пользователей с теми, кто зарегистрировался локально
    const mergedUsers = [...DEFAULT_USERS];
    for (const user of localUsers) {
      if (!mergedUsers.some((u) => u.email.toLowerCase() === user.email.toLowerCase())) {
        mergedUsers.push(user);
      }
    }
    return mergedUsers;
  } catch {
    return [...DEFAULT_USERS];
  }
};

const saveStoredUsers = (users: IStoredUser[]) => {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
};

const delay = (ms = 300) => new Promise((resolve) => setTimeout(resolve, ms));

// API методы
export const authApi = {
  // Регистрация нового локального пользователя
  async register(data: IRegistrationData): Promise<IAuthResponse> {
    await delay();

    const users = getStoredUsers();
    const emailNormalized = data.email.trim().toLowerCase();

    if (users.some((u) => u.email.toLowerCase() === emailNormalized)) {
      throw {
        response: {
          data: { message: 'Пользователь с таким email уже зарегистрирован' },
        },
      };
    }

    const newUser: IStoredUser = {
      id: Date.now().toString(),
      username: data.username || emailNormalized.split('@')[0],
      email: emailNormalized,
      password: data.password,
      role: data.role || 'Технолог',
      firstName: data.firstName || '',
      lastName: data.lastName || '',
      position: data.position || '',
      department: data.department || '',
      isActive: true,
    };

    users.push(newUser);
    saveStoredUsers(users);

    const token = `local-token-${newUser.id}`;
    localStorage.setItem(TOKEN_STORAGE_KEY, token);

    const { password, ...userWithoutPassword } = newUser;
    return {
      token,
      user: userWithoutPassword,
      message: 'Регистрация прошла успешно',
    };
  },

  // Вход
  async login(data: ILoginData): Promise<IAuthResponse> {
    await delay();

    const users = getStoredUsers();
    const emailNormalized = data.email.trim().toLowerCase();

    const foundUser = users.find(
      (u) => u.email.toLowerCase() === emailNormalized && u.password === data.password
    );

    if (!foundUser) {
      throw {
        response: {
          data: { message: 'Неверный email или пароль' },
        },
      };
    }

    const token = `local-token-${foundUser.id}`;
    localStorage.setItem(TOKEN_STORAGE_KEY, token);

    const { password, ...userWithoutPassword } = foundUser;
    return {
      token,
      user: userWithoutPassword,
      message: 'Вход выполнен успешно',
    };
  },

  // Получение текущего пользователя по токену
  async getCurrentUser(): Promise<IUser> {
    await delay(100);

    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token || !token.startsWith('local-token-')) {
      throw { response: { status: 401, data: { message: 'Не авторизован' } } };
    }

    const userId = token.replace('local-token-', '');
    const users = getStoredUsers();
    const foundUser = users.find((u) => u.id === userId);

    if (!foundUser) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      throw { response: { status: 401, data: { message: 'Пользователь не найден' } } };
    }

    const { password, ...userWithoutPassword } = foundUser;
    return userWithoutPassword;
  },

  // Выход
  logout() {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  },
};

export default authApi;
