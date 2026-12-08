export type GreetingPeriod = 'Good morning' | 'Good afternoon' | 'Good evening';

const PHT_TIME_ZONE = 'Asia/Manila';

export function getPhilippineHour(date: Date = new Date()): number {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: PHT_TIME_ZONE,
    hour: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const hourPart = parts.find((part) => part.type === 'hour')?.value;
  const parsedHour = Number(hourPart);

  // Fallback for environments where hour12: false formats midnight as "24"
  if (Number.isNaN(parsedHour)) {
    return 0;
  }
  return parsedHour === 24 ? 0 : parsedHour;
}

export function getGreetingByPht(date: Date = new Date()): GreetingPeriod {
  const hour = getPhilippineHour(date);

  if (hour >= 0 && hour < 12) {
    return 'Good morning';
  }

  if (hour >= 12 && hour < 18) {
    return 'Good afternoon';
  }

  return 'Good evening';
}