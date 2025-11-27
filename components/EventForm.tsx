import React, { useState, useEffect } from 'react';
import { CalendarEvent, Person } from '../types';
import { Button } from './Button';
import { enhanceNote, suggestTitle } from '../services/geminiService';
import { formatDate } from '../constants';
import { Calendar, Clock, Sun, WifiOff } from 'lucide-react';

interface EventFormProps {
  initialDate?: string;
  existingEvent?: CalendarEvent | null;
  people: Person[];
  onSave: (event: Omit<CalendarEvent, 'id'> | CalendarEvent) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
}

export const EventForm: React.FC<EventFormProps> = ({
  initialDate,
  existingEvent,
  people,
  onSave,
  onDelete,
  onClose
}) => {
  // Handle migration from old data structure where 'date' existed but startDate/endDate might not
  const defaultDate = initialDate || formatDate(new Date());
  
  const [title, setTitle] = useState(existingEvent?.title || '');
  const [startDate, setStartDate] = useState(existingEvent?.startDate || (existingEvent as any)?.date || defaultDate);
  const [endDate, setEndDate] = useState(existingEvent?.endDate || (existingEvent as any)?.date || defaultDate);
  const [isAllDay, setIsAllDay] = useState(existingEvent?.isAllDay || false);
  const [time, setTime] = useState(existingEvent?.time || '12:00');
  
  const [personId, setPersonId] = useState(existingEvent?.personId || (people[0]?.id || ''));
  const [note, setNote] = useState(existingEvent?.note || '');
  const [isEnhancing, setIsEnhancing] = useState(false);
  
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const handleStatusChange = () => setIsOffline(!navigator.onLine);
    window.addEventListener('online', handleStatusChange);
    window.addEventListener('offline', handleStatusChange);
    return () => {
      window.removeEventListener('online', handleStatusChange);
      window.removeEventListener('offline', handleStatusChange);
    };
  }, []);

  useEffect(() => {
    if (!personId && people.length > 0) {
      setPersonId(people[0].id);
    }
  }, [people, personId]);

  // If start date changes and end date was same, move end date too
  const handleStartDateChange = (newStart: string) => {
    if (endDate === startDate) {
      setEndDate(newStart);
    }
    setStartDate(newStart);
  };

  const handleSetHoliday = () => {
    setTitle("Urlaub");
    setIsAllDay(true);
  };

  const handleEnhanceNote = async () => {
    if (!note || isOffline) return;
    setIsEnhancing(true);
    const timeStr = isAllDay ? 'Ganztägig' : time;
    const dateStr = startDate === endDate ? startDate : `${startDate} bis ${endDate}`;
    const context = `${title} am ${dateStr} (${timeStr})`;
    
    const improved = await enhanceNote(note, context);
    setNote(improved);
    
    if (!title) {
        const newTitle = await suggestTitle(note);
        setTitle(newTitle);
    }

    setIsEnhancing(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const eventData = {
      title,
      startDate,
      endDate,
      isAllDay,
      time: isAllDay ? undefined : time,
      personId,
      note,
      ...(existingEvent ? { id: existingEvent.id } : {})
    };
    onSave(eventData as any);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700">Titel</label>
        <div className="mt-1 flex rounded-md shadow-sm">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="flex-1 min-w-0 block w-full px-3 py-2 rounded-none rounded-l-md border border-gray-300 focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
            placeholder="Meeting, Zahnarzt, etc."
          />
          <button
            type="button"
            onClick={handleSetHoliday}
            className="inline-flex items-center px-3 py-2 border border-l-0 border-gray-300 rounded-r-md bg-gray-50 text-gray-500 text-sm hover:bg-gray-100 hover:text-orange-500 transition-colors"
            title="Als Urlaub eintragen"
          >
            <Sun size={16} className="mr-1" /> Urlaub
          </button>
        </div>
      </div>

      <div className="flex items-center space-x-2 mb-2">
        <input
          type="checkbox"
          id="isAllDay"
          checked={isAllDay}
          onChange={(e) => setIsAllDay(e.target.checked)}
          className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
        />
        <label htmlFor="isAllDay" className="ml-2 block text-sm text-gray-900">
          Ganztägiger Termin
        </label>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">Startdatum</label>
          <div className="mt-1 relative rounded-md shadow-sm">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Calendar size={14} className="text-gray-400" />
            </div>
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => handleStartDateChange(e.target.value)}
              className="block w-full pl-10 sm:text-sm border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 p-2 border"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">Enddatum</label>
          <div className="mt-1 relative rounded-md shadow-sm">
             <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Calendar size={14} className="text-gray-400" />
            </div>
            <input
              type="date"
              required
              value={endDate}
              min={startDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="block w-full pl-10 sm:text-sm border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 p-2 border"
            />
          </div>
        </div>
      </div>

      {!isAllDay && (
        <div>
          <label className="block text-sm font-medium text-gray-700">Uhrzeit</label>
           <div className="mt-1 relative rounded-md shadow-sm max-w-[150px]">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Clock size={14} className="text-gray-400" />
            </div>
            <input
              type="time"
              required={!isAllDay}
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="block w-full pl-10 sm:text-sm border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 p-2 border"
            />
          </div>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700">Person</label>
        <select
          value={personId}
          onChange={(e) => setPersonId(e.target.value)}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
        >
          {people.map(p => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>

      <div>
        <div className="flex justify-between items-center">
            <label className="block text-sm font-medium text-gray-700">Notiz</label>
            {isOffline ? (
                 <span className="text-xs text-gray-400 flex items-center" title="Keine Internetverbindung">
                    <WifiOff size={12} className="mr-1"/> KI offline
                 </span>
            ) : (
                <button
                    type="button"
                    onClick={handleEnhanceNote}
                    disabled={isEnhancing || !note}
                    className="text-xs text-indigo-600 hover:text-indigo-800 flex items-center"
                >
                    {isEnhancing ? 'Wird optimiert...' : '✨ Mit KI verbessern'}
                </button>
            )}
        </div>
        <textarea
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
          placeholder="Details zum Termin..."
        />
      </div>

      <div className="flex justify-end space-x-2 pt-4 border-t">
        {existingEvent && onDelete && (
            <Button type="button" variant="danger" onClick={() => onDelete(existingEvent.id)}>
                Löschen
            </Button>
        )}
        <Button type="button" variant="secondary" onClick={onClose}>
          Abbrechen
        </Button>
        <Button type="submit" variant="primary">
          Speichern
        </Button>
      </div>
    </form>
  );
};