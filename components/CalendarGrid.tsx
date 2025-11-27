import React from 'react';
import { DayData, CalendarEvent, Person } from '../types';
import { WEEKDAYS, formatDate } from '../constants';
import { Plus } from 'lucide-react';

interface CalendarGridProps {
  currentDate: Date;
  events: CalendarEvent[];
  people: Person[];
  onDayClick: (dateStr: string) => void;
  onEventClick: (event: CalendarEvent) => void;
}

export const CalendarGrid: React.FC<CalendarGridProps> = ({ 
  currentDate, 
  events, 
  people, 
  onDayClick, 
  onEventClick 
}) => {
  
  const getEventsForDate = (date: Date): CalendarEvent[] => {
      const dateStr = formatDate(date);
      
      return events.filter(e => {
        // Handle migration from old data if needed, though App.tsx should handle it
        const start = e.startDate || (e as any).date;
        const end = e.endDate || (e as any).date;
        return dateStr >= start && dateStr <= end;
      }).sort((a, b) => {
        // Sort: All day first, then by time
        if (a.isAllDay && !b.isAllDay) return -1;
        if (!a.isAllDay && b.isAllDay) return 1;
        if (a.isAllDay && b.isAllDay) return 0;
        return (a.time || '').localeCompare(b.time || '');
      });
  };

  // Helper to generate grid days
  const generateDays = (): DayData[] => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth(); // 0-indexed
    
    const firstDayOfMonth = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    // Adjust for Monday start (Monday = 1, Sunday = 0 in JS getDay(), but we want Mon=0, Sun=6)
    let startDayOfWeek = firstDayOfMonth.getDay() - 1;
    if (startDayOfWeek === -1) startDayOfWeek = 6;

    const days: DayData[] = [];

    // Previous month padding
    const prevMonthLastDate = new Date(year, month, 0).getDate();
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
        const d = new Date(year, month - 1, prevMonthLastDate - i);
        days.push({
            date: d,
            isCurrentMonth: false,
            isToday: false,
            events: getEventsForDate(d)
        });
    }

    // Current month
    const todayStr = formatDate(new Date());
    for (let i = 1; i <= daysInMonth; i++) {
        const d = new Date(year, month, i);
        days.push({
            date: d,
            isCurrentMonth: true,
            isToday: formatDate(d) === todayStr,
            events: getEventsForDate(d)
        });
    }

    // Next month padding to complete grid (6 rows * 7 cols = 42)
    const remainingCells = 42 - days.length;
    for (let i = 1; i <= remainingCells; i++) {
        const d = new Date(year, month + 1, i);
        days.push({
            date: d,
            isCurrentMonth: false,
            isToday: false,
            events: getEventsForDate(d)
        });
    }

    return days;
  };

  const getPersonColor = (id: string) => {
      return people.find(p => p.id === id)?.color || '#cbd5e1';
  };

  const days = generateDays();

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden flex flex-col h-full">
      {/* Weekday Header */}
      <div className="grid grid-cols-7 border-b border-gray-200 bg-gray-50">
        {WEEKDAYS.map(day => (
          <div key={day} className="py-2 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 flex-1 auto-rows-fr bg-gray-200 gap-px border border-gray-200">
        {days.map((day, index) => (
          <div 
            key={index} 
            className={`min-h-[100px] bg-white p-1 flex flex-col relative group transition hover:bg-gray-50
              ${!day.isCurrentMonth ? 'bg-gray-50 text-gray-400' : 'text-gray-900'}
              ${day.isToday ? 'bg-indigo-50' : ''}
            `}
            onClick={(e) => {
                // Prevent opening new event modal if clicked on existing event
                if(e.target === e.currentTarget) onDayClick(formatDate(day.date));
            }}
          >
            <div className="flex justify-between items-start">
                <span className={`text-sm font-medium h-7 w-7 flex items-center justify-center rounded-full
                    ${day.isToday ? 'bg-indigo-600 text-white' : ''}
                `}>
                {day.date.getDate()}
                </span>
                <button 
                    onClick={(e) => {
                        e.stopPropagation();
                        onDayClick(formatDate(day.date));
                    }}
                    className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-indigo-600 p-1"
                >
                    <Plus size={14} />
                </button>
            </div>
            
            <div className="flex-1 mt-1 space-y-1 overflow-y-auto max-h-[120px] custom-scrollbar">
                {day.events.map(event => {
                    const color = getPersonColor(event.personId);
                    return (
                        <div 
                            key={event.id}
                            onClick={(e) => {
                                e.stopPropagation();
                                onEventClick(event);
                            }}
                            className={`px-2 py-1 text-xs rounded cursor-pointer shadow-sm hover:opacity-80 transition-opacity truncate flex items-center gap-1
                                ${event.isAllDay 
                                    ? 'text-white' 
                                    : 'border-l-4 text-gray-700 bg-opacity-10'
                                }
                            `}
                            style={{ 
                                backgroundColor: event.isAllDay ? color : `${color}1A`, // 1A = ~10% opacity
                                borderLeftColor: event.isAllDay ? undefined : color
                            }}
                            title={`${event.isAllDay ? 'Ganztägig' : event.time} - ${event.title} (${people.find(p => p.id === event.personId)?.name})`}
                        >
                            {!event.isAllDay && (
                                <span className="font-semibold opacity-75 w-9 flex-shrink-0">{event.time}</span>
                            )}
                            <span className="truncate font-medium">{event.title}</span>
                        </div>
                    );
                })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};