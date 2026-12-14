// Интерфейсы (оставлены без изменений, чтобы ничего не сломать в компонентах)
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

// Внутренний тип для хранения пользователя вместе с паролем в localStorage
interface IStoredUser extends IUser {
  password: string;
}

const USERS_STORAGE_KEY = 'rspt_registered_users';
const TOKEN_STORAGE_KEY = 'token';

// Вспомогательные функции работы с localStorage
const getStoredUsers = (): IStoredUser[] => {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const saveStoredUsers = (users: IStoredUser[]) => {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
};

// Небольшая задержка для имитации сетевого запроса
const delay = (ms = 300) => new Promise((resolve) => setTimeout(resolve, ms));

// API методы (полностью совместимы с остальным приложением)
export const authApi = {
  // Регистрация
  async register(data: IRegistrationData): Promise<IAuthResponse> {
    await delay();

    const users = getStoredUsers();
    const emailNormalized = data.email.trim().toLowerCase();

    // Проверка, не занят ли email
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
