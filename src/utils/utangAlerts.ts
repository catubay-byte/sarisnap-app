import { SukiCustomer } from '../types/sukipay';

export type DueUrgency = 'overdue' | 'due_today' | 'due_soon' | 'upcoming';

export interface UtangDueAlert {
  customer: SukiCustomer;
  daysLeft: number;
  urgency: DueUrgency;
  statusLabel: string;
}

export function getLocalTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseLocalDateMs(isoDate: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  return new Date(year, month, day).getTime();
}

export function getDaysUntilDue(dueDate: string): number | null {
  if (!dueDate) return null;
  const dueMs = parseLocalDateMs(dueDate);
  const todayMs = parseLocalDateMs(getLocalTodayIso());
  if (dueMs === null || todayMs === null) return null;
  return Math.round((dueMs - todayMs) / 86400000);
}

export function describeDueStatus(dueDate: string): {
  daysLeft: number;
  urgency: DueUrgency;
  statusLabel: string;
} | null {
  const daysLeft = getDaysUntilDue(dueDate);
  if (daysLeft === null) return null;

  if (daysLeft < 0) {
    const overdueDays = Math.abs(daysLeft);
    return {
      daysLeft,
      urgency: 'overdue',
      statusLabel: `Lampas na (${overdueDays} araw)`,
    };
  }
  if (daysLeft === 0) {
    return {
      daysLeft,
      urgency: 'due_today',
      statusLabel: 'Singilan ngayon!',
    };
  }
  if (daysLeft === 1) {
    return {
      daysLeft,
      urgency: 'due_soon',
      statusLabel: 'Bukas na ang bayad',
    };
  }
  if (daysLeft <= 3) {
    return {
      daysLeft,
      urgency: 'due_soon',
      statusLabel: `Sa ${daysLeft} araw ang bayad`,
    };
  }
  return {
    daysLeft,
    urgency: 'upcoming',
    statusLabel: `Sa ${daysLeft} araw`,
  };
}

export function getUtangDueAlerts(sukiList: SukiCustomer[]): UtangDueAlert[] {
  return sukiList
    .filter((s) => s.totalUtang > 0 && Boolean(s.dueDate))
    .map((customer) => {
      const status = describeDueStatus(customer.dueDate);
      if (!status) return null;
      return {
        customer,
        daysLeft: status.daysLeft,
        urgency: status.urgency,
        statusLabel: status.statusLabel,
      };
    })
    .filter((item): item is UtangDueAlert => item !== null && item.daysLeft <= 3)
    .sort((a, b) => a.daysLeft - b.daysLeft || b.customer.totalUtang - a.customer.totalUtang);
}
