export const DEFAULT_REMINDERS = { enabled: false, start: 480, end: 1320, interval: 60 };
export const MAX_DAILY_REMINDERS = 64;

export function localDay(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');
}

export function positiveInteger(text) {
  const value = Number(text.trim());
  return /^\d+$/.test(text.trim()) && Number.isSafeInteger(value) && value > 0
    ? value
    : null;
}

export function formatTime(minutes) {
  const hour = String(Math.floor(minutes / 60)).padStart(2, '0');
  const minute = String(minutes % 60).padStart(2, '0');
  return `${hour}:${minute}`;
}

export function dailyReminderTimes({ start, end, interval }) {
  const windowLength = (end - start + 1440) % 1440;
  if (windowLength === 0) {
    throw new Error('Escolha horários inicial e final diferentes.');
  }
  if (!Number.isInteger(interval) || interval < 1 || interval > 1439) {
    throw new Error('Informe um intervalo entre 1 e 1439 minutos.');
  }
  const count = Math.floor(windowLength / interval) + 1;
  if (count > MAX_DAILY_REMINDERS) {
    throw new Error('Aumente o intervalo ou reduza a janela para ter até 64 lembretes por dia.');
  }
  return Array.from({ length: count }, (_, index) => (start + index * interval) % 1440);
}
