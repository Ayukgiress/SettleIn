export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function addDays(date: Date, n: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

export function daysBetween(a: Date, b: Date): number {
  return Math.ceil((startOfDay(b).getTime() - startOfDay(a).getTime()) / 86400000);
}

export function isBeforeDate(iso: string, date: Date): boolean {
  return new Date(iso).getTime() < startOfDay(date).getTime();
}

export function isOnOrAfterDate(iso: string, date: Date): boolean {
  return new Date(iso).getTime() >= startOfDay(date).getTime();
}

export function isPast(iso: string): boolean {
  return new Date(iso).getTime() < startOfDay(new Date()).getTime();
}

export function formatDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function reminderSchedule(dueDate: string): { offset: number; at: Date }[] {
  const due = new Date(dueDate);
  const time = new Date(due);
  time.setHours(9, 0, 0, 0);
  return [7, 3, 1].map((offset) => {
    const at = new Date(time);
    at.setDate(at.getDate() - offset);
    return { offset, at };
  });
}
