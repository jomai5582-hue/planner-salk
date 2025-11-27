import React, { useState, useEffect } from 'react';
import { CalendarEvent, Person, ViewMode } from './types';
import { DEFAULT_PEOPLE, MONTHS } from './constants';
import { CalendarGrid } from './components/CalendarGrid';
import { EventTable } from './components/EventTable';
import { PersonManager } from './components/PersonManager';
import { EventForm } from './components/EventForm';
import { Modal } from './components/Modal';
import { Button } from './components/Button'; // Added Button import
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, LayoutGrid, List, WifiOff, AlertTriangle } from 'lucide-react'; // Added AlertTriangle

const App: React.FC = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [people, setPeople] = useState<Person[]>(DEFAULT_PEOPLE);
  
  // View Mode State
  const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.Month);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | undefined>(undefined);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);

  // Delete Person Modal State
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [personToDelete, setPersonToDelete] = useState<Person | null>(null);

  // Online Status
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Load from local storage (simple persistence)
  useEffect(() => {
    const savedEvents = localStorage.getItem('tp_events');
    const savedPeople = localStorage.getItem('tp_people');
    
    if (savedEvents) {
        const parsedEvents = JSON.parse(savedEvents);
        // Migration Logic for old events with 'date' but no start/end
        const migratedEvents = parsedEvents.map((e: any) => ({
            ...e,
            startDate: e.startDate || e.date,
            endDate: e.endDate || e.date,
            isAllDay: e.isAllDay ?? false
        }));
        setEvents(migratedEvents);
    }
    
    if (savedPeople) setPeople(JSON.parse(savedPeople));
  }, []);

  // Save to local storage
  useEffect(() => {
    localStorage.setItem('tp_events', JSON.stringify(events));
    localStorage.setItem('tp_people', JSON.stringify(people));
  }, [events, people]);

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  const handleAddEvent = (dateStr?: string) => {
    if (people.length === 0) {
        alert("Bitte fügen Sie zuerst mindestens eine Person hinzu.");
        return;
    }
    setSelectedDate(dateStr);
    setSelectedEvent(null);
    setIsModalOpen(true);
  };

  const handleEditEvent = (event: CalendarEvent) => {
    setSelectedEvent(event);
    setSelectedDate(undefined);
    setIsModalOpen(true);
  };

  const handleSaveEvent = (eventData: CalendarEvent | Omit<CalendarEvent, 'id'>) => {
    if ('id' in eventData) {
        // Edit
        setEvents(events.map(e => e.id === eventData.id ? eventData : e));
    } else {
        // New
        const newEvent: CalendarEvent = {
            ...eventData,
            id: Math.random().toString(36).substr(2, 9)
        };
        setEvents([...events, newEvent]);
    }
    setIsModalOpen(false);
  };

  const handleDeleteEvent = (id: string) => {
    setEvents(events.filter(e => e.id !== id));
    setIsModalOpen(false);
  };

  const handleAddPerson = (person: Omit<Person, 'id'>) => {
    const newPerson: Person = {
        ...person,
        id: Math.random().toString(36).substr(2, 9)
    };
    setPeople([...people, newPerson]);
  };

  const handleEditPerson = (updatedPerson: Person) => {
    setPeople(people.map(p => p.id === updatedPerson.id ? updatedPerson : p));
  };

  // Triggered by the trash icon in PersonManager
  const handleDeletePersonClick = (id: string) => {
    const person = people.find(p => p.id === id);
    if (person) {
        setPersonToDelete(person);
        setIsDeleteModalOpen(true);
    }
  };

  // Confirmed deletion action
  const confirmDeletePerson = () => {
      if (!personToDelete) return;

      // Use functional updates to ensure strict state consistency
      const id = personToDelete.id;
      setPeople(prevPeople => prevPeople.filter(p => p.id !== id));
      setEvents(prevEvents => prevEvents.filter(e => e.personId !== id));
      
      setIsDeleteModalOpen(false);
      setPersonToDelete(null);
  };

  const handleDeleteAllPeople = () => {
      if (people.length === 0) return;
      
      if (window.confirm("WARNUNG: Möchten Sie wirklich ALLE Personen und ALLE Termine löschen?\n\nDies kann nicht rückgängig gemacht werden.")) {
          setPeople([]);
          setEvents([]);
      }
  };

  const handleImportData = (importedEvents: CalendarEvent[], newPeople: Person[]) => {
    // Merge new people if any
    if (newPeople.length > 0) {
        setPeople(prev => [...prev, ...newPeople]);
    }
    // Merge events
    if (importedEvents.length > 0) {
        setEvents(prev => [...prev, ...importedEvents]);
        alert(`${importedEvents.length} Termine und ${newPeople.length} neue Personen erfolgreich importiert.`);
    } else {
        alert("Keine gültigen Termine gefunden.");
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-white shadow-sm z-10 relative">
        {isOffline && (
             <div className="bg-gray-800 text-white text-xs py-1 text-center flex justify-center items-center gap-2">
                <WifiOff size={12} />
                <span>Offline Modus - KI Funktionen deaktiviert</span>
             </div>
        )}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 w-full sm:w-auto justify-center sm:justify-start">
                <div className="bg-indigo-600 p-2 rounded-lg">
                    <CalendarIcon className="text-white h-6 w-6" />
                </div>
                <h1 className="text-xl font-bold text-gray-900">TeamPlaner AI</h1>
            </div>
            
            <div className="flex items-center space-x-4">
                {viewMode === ViewMode.Month && (
                    <div className="flex items-center bg-gray-100 rounded-lg p-1 shadow-inner">
                        <button onClick={handlePrevMonth} className="p-1 hover:bg-white hover:shadow-sm rounded-md transition-all">
                            <ChevronLeft className="w-5 h-5 text-gray-600" />
                        </button>
                        <span className="px-4 font-semibold text-gray-700 w-32 text-center select-none text-sm">
                            {MONTHS[currentDate.getMonth()]} {currentDate.getFullYear()}
                        </span>
                        <button onClick={handleNextMonth} className="p-1 hover:bg-white hover:shadow-sm rounded-md transition-all">
                            <ChevronRight className="w-5 h-5 text-gray-600" />
                        </button>
                    </div>
                )}
                
                <button 
                    onClick={handleToday} 
                    className="text-sm font-medium text-indigo-600 hover:text-indigo-800 px-3 py-1 hidden sm:block"
                    title="Zum aktuellen Datum springen"
                >
                    Heute
                </button>

                <div className="flex bg-gray-100 rounded-lg p-1 shadow-inner">
                    <button
                        onClick={() => setViewMode(ViewMode.Month)}
                        className={`p-2 rounded-md transition-all ${viewMode === ViewMode.Month ? 'bg-white shadow-sm text-indigo-600 scale-105' : 'text-gray-500 hover:text-gray-700'}`}
                        title="Kalenderansicht"
                    >
                        <LayoutGrid size={20} />
                    </button>
                    <button
                        onClick={() => setViewMode(ViewMode.List)}
                        className={`p-2 rounded-md transition-all ${viewMode === ViewMode.List ? 'bg-white shadow-sm text-indigo-600 scale-105' : 'text-gray-500 hover:text-gray-700'}`}
                        title="Tabellenansicht"
                    >
                        <List size={20} />
                    </button>
                </div>
            </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex gap-6 flex-col md:flex-row h-[calc(100vh-80px)]">
        
        {/* Sidebar - Person Manager */}
        <aside className="w-full md:w-64 flex-shrink-0 md:h-full overflow-y-hidden">
            <PersonManager 
                people={people}
                onAddPerson={handleAddPerson}
                onEditPerson={handleEditPerson}
                onDeletePerson={handleDeletePersonClick}
                onDeleteAllPeople={handleDeleteAllPeople}
            />
        </aside>

        {/* Main View (Grid or Table) */}
        <div className="flex-1 h-full pb-6">
            {viewMode === ViewMode.Month ? (
                <CalendarGrid 
                    currentDate={currentDate}
                    events={events}
                    people={people}
                    onDayClick={handleAddEvent}
                    onEventClick={handleEditEvent}
                />
            ) : (
                <EventTable 
                    events={events}
                    people={people}
                    onEventClick={handleEditEvent}
                    onImportData={handleImportData}
                />
            )}
        </div>
      </main>

      {/* Event Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={selectedEvent ? "Termin bearbeiten" : "Neuer Termin"}
      >
        <EventForm 
            people={people}
            onSave={handleSaveEvent}
            onClose={() => setIsModalOpen(false)}
            initialDate={selectedDate}
            existingEvent={selectedEvent}
            onDelete={handleDeleteEvent}
        />
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="Person entfernen"
      >
        <div className="space-y-4">
            <div className="flex items-center gap-3 bg-red-50 p-3 rounded-md text-red-800">
                <AlertTriangle className="flex-shrink-0" size={24} />
                <div>
                    <p className="font-medium">Sind Sie sicher?</p>
                    <p className="text-sm mt-1">
                        Möchten Sie <strong>{personToDelete?.name}</strong> wirklich löschen?
                    </p>
                </div>
            </div>
            <p className="text-sm text-gray-600">
                Achtung: Alle Termine, die dieser Person zugeordnet sind, werden ebenfalls unwiderruflich aus dem Kalender gelöscht.
            </p>
            <div className="flex justify-end space-x-3 mt-6">
                <Button variant="secondary" onClick={() => setIsDeleteModalOpen(false)}>
                    Abbrechen
                </Button>
                <Button variant="danger" onClick={confirmDeletePerson}>
                    Ja, löschen
                </Button>
            </div>
        </div>
      </Modal>
    </div>
  );
};

export default App;