export interface Person {
  id: string;
  name: string;
  color: string; // Tailwind class or hex code
}

export interface CalendarEvent {
  id: string;
  title: string;
  startDate: string; // ISO Date string YYYY-MM-DD
  endDate: string;   // ISO Date string YYYY-MM-DD
  isAllDay: boolean;
  time?: string; // HH:mm (optional if isAllDay)
  personId: string;
  note: string;
}

export enum ViewMode {
  Month = 'MONTH',
  List = 'LIST'
}

export interface DayData {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  events: CalendarEvent[];
}