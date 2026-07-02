import { nanoid } from 'nanoid';
import type { Employee, EmployeeRole } from '@/core/types';

export interface RoleDefinition {
  role: EmployeeRole;
  /** monthly salary, ₽ */
  monthlySalary: number;
  /** one-off cost to hire, ₽ */
  hireFee: number;
  /** emoji used in HR panel cards */
  emoji: string;
}

export const ROLE_DEFINITIONS: Record<EmployeeRole, RoleDefinition> = {
  loader: { role: 'loader', monthlySalary: 35_000, hireFee: 15_000, emoji: '📦' },
  driver: { role: 'driver', monthlySalary: 55_000, hireFee: 25_000, emoji: '🚛' },
  manager: { role: 'manager', monthlySalary: 90_000, hireFee: 50_000, emoji: '🗂️' },
  analyst: { role: 'analyst', monthlySalary: 110_000, hireFee: 60_000, emoji: '📊' },
};

const FIRST_NAMES = [
  'Иван', 'Алексей', 'Дмитрий', 'Сергей', 'Андрей',
  'Михаил', 'Никита', 'Олег', 'Павел', 'Роман',
  'Артём', 'Кирилл', 'Виктор', 'Денис', 'Юрий',
  'Анна', 'Ольга', 'Мария', 'Елена', 'Татьяна',
];

const LAST_NAMES = [
  'Иванов', 'Петров', 'Сидоров', 'Кузнецов', 'Смирнов',
  'Попов', 'Лебедев', 'Козлов', 'Новиков', 'Морозов',
  'Соколов', 'Волков', 'Зайцев', 'Орлов', 'Павлов',
];

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

export function generateEmployeeName(role: EmployeeRole): string {
  const first = pick(FIRST_NAMES);
  const last = pick(LAST_NAMES);
  const isFemale = ['Анна', 'Ольга', 'Мария', 'Елена', 'Татьяна'].includes(first);
  const surname = isFemale ? `${last}а` : last;
  // suffixes (минор) — keep simple
  void role;
  return `${first} ${surname}`;
}

export function createEmployee(role: EmployeeRole, hiredAt: Date): Employee {
  const def = ROLE_DEFINITIONS[role];
  return {
    id: nanoid(8),
    name: generateEmployeeName(role),
    role,
    salary: def.monthlySalary,
    hiredAt: hiredAt.toISOString(),
  };
}

export function createStarterEmployees(startDate: Date): Employee[] {
  return [
    createEmployee('loader', startDate),
    createEmployee('loader', startDate),
    createEmployee('driver', startDate),
  ];
}
