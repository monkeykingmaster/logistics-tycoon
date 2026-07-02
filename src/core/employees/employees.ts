import type { Employee, EmployeeRole, GameState, Shipment } from '@/core/types';

export function countByRole(employees: Employee[], role: EmployeeRole): number {
  let n = 0;
  for (const e of employees) if (e.role === role) n += 1;
  return n;
}

/** Number of shipments currently tying up a driver (outbound only). */
export function countDriverConsumingShipments(shipments: Shipment[]): number {
  let n = 0;
  for (const sh of shipments) {
    if (sh.status !== 'in-transit') continue;
    // Procurement is inbound — supplier's truck, supplier's driver.
    if (sh.purpose === 'procurement') continue;
    n += 1;
  }
  return n;
}

export function getFreeDriverCount(
  state: Pick<GameState, 'employees' | 'shipments'>,
): number {
  const total = countByRole(state.employees, 'driver');
  const used = countDriverConsumingShipments(state.shipments);
  return Math.max(0, total - used);
}

export function getTotalMonthlySalary(employees: Employee[]): number {
  let sum = 0;
  for (const e of employees) sum += e.salary;
  return sum;
}
