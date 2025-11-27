import React, { useState, useMemo, useRef } from 'react';
import { CalendarEvent, Person } from '../types';
import { Button } from './Button';
import { Modal } from './Modal';
import { ArrowUpDown, ArrowUp, ArrowDown, Download, FileText, Upload, Calendar, List } from 'lucide-react';
import { MONTHS } from '../constants';

interface EventTableProps {
  events: CalendarEvent[];
  people: Person[];
  onEventClick: (event: CalendarEvent) => void;
  onImportData?: (events: CalendarEvent[], newPeople: Person[]) => void;
}

type SortField = 'startDate' | 'title' | 'person' | 'isAllDay' | 'duration';
type SortDirection = 'asc' | 'desc';

// Helper outside component for reuse
const getDurationInDays = (start: string, end: string): number => {
  const s = new Date(start);
  const e = new Date(end);
  s.setHours(0, 0, 0, 0);
  e.setHours(0, 0, 0, 0);
  
  const diffTime = e.getTime() - s.getTime();
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24)); 
  return diffDays + 1;
};

// Helper to format date safely from YYYY-MM-DD to DD.MM.YYYY
const formatDateDisplay = (dateStr: string) => {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    return `${parts[2]}.${parts[1]}.${parts[0]}`;
};

export const EventTable: React.FC<EventTableProps> = ({ events, people, onEventClick, onImportData }) => {
  const [sortField, setSortField] = useState<SortField>('startDate');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // PDF Modal State
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [reportType, setReportType] = useState<'list' | 'year'>('list');
  
  // List Report State
  const [pdfStart, setPdfStart] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0]; // Start of current year
  });
  const [pdfEnd, setPdfEnd] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), 11, 31).toISOString().split('T')[0]; // End of current year
  });

  // Year Report State
  const [pdfYear, setPdfYear] = useState(new Date().getFullYear());

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const sortedEvents = useMemo(() => {
    return [...events].sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case 'startDate':
          comparison = a.startDate.localeCompare(b.startDate);
          if (comparison === 0) {
             const timeA = a.isAllDay ? '00:00' : a.time || '';
             const timeB = b.isAllDay ? '00:00' : b.time || '';
             comparison = timeA.localeCompare(timeB);
          }
          break;
        case 'title':
          comparison = a.title.localeCompare(b.title);
          break;
        case 'person':
          const pA = people.find(p => p.id === a.personId)?.name || '';
          const pB = people.find(p => p.id === b.personId)?.name || '';
          comparison = pA.localeCompare(pB);
          break;
        case 'isAllDay':
          comparison = (a.isAllDay === b.isAllDay) ? 0 : a.isAllDay ? -1 : 1;
          break;
        case 'duration':
          const durA = getDurationInDays(a.startDate, a.endDate);
          const durB = getDurationInDays(b.startDate, b.endDate);
          comparison = durA - durB;
          break;
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [events, people, sortField, sortDirection]);

  // Helper to get German weekday
  const getWeekday = (dateStr: string) => {
    if (!dateStr) return '';
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString('de-DE', { weekday: 'long' });
  };

  const handleExportCsv = () => {
    const headers = ['Wochentag', 'Startdatum', 'Enddatum', 'Zeit', 'Titel', 'Person', 'Notiz', 'Dauer (Tage)'];
    const rows = sortedEvents.map(event => {
      const personName = people.find(p => p.id === event.personId)?.name || 'Unbekannt';
      const duration = getDurationInDays(event.startDate, event.endDate);
      const escape = (text: string | number | undefined) => {
        if (text === undefined || text === null) return '';
        const str = String(text);
        if (str.includes('"') || str.includes(';') || str.includes('\n')) {
            return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      };
      return [
        escape(getWeekday(event.startDate)),
        escape(formatDateDisplay(event.startDate)),
        escape(formatDateDisplay(event.endDate)),
        escape(event.isAllDay ? 'Ganztägig' : event.time),
        escape(event.title),
        escape(personName),
        escape(event.note),
        escape(duration)
      ].join(';');
    });
    const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `termine_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImportClick = () => {
      fileInputRef.current?.click();
  };

  const parseDateFromCsv = (dateStr: string): string => {
      // Expected format DD.MM.YYYY (from German Export) or YYYY-MM-DD
      if (!dateStr) return '';
      
      // Check for DD.MM.YYYY
      const deMatch = dateStr.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
      if (deMatch) {
          return `${deMatch[3]}-${deMatch[2].padStart(2,'0')}-${deMatch[1].padStart(2,'0')}`;
      }
      
      // Check if it is already ISO
      if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
          return dateStr;
      }

      return ''; // Invalid
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
          try {
            // Use runtime check to ensure result is a string
            const result = reader.result;
            if (typeof result !== 'string') return;
            const text = result;

            const lines = text.split(/\r\n|\n/);
            if (lines.length < 2) return; // Header only or empty

            const newEvents: CalendarEvent[] = [];
            const newPeople: Person[] = [];
            const currentPeopleMap = new Map(people.map(p => [p.name.toLowerCase(), p.id]));
            const newPeopleMap = new Map<string, string>(); // Name -> ID

            // Helper to get person ID (existing or new)
            const getPersonId = (name: string): string => {
                const normalized = name.trim();
                const lower = normalized.toLowerCase();
                
                if (currentPeopleMap.has(lower)) return currentPeopleMap.get(lower)!;
                if (newPeopleMap.has(lower)) return newPeopleMap.get(lower)!;

                // Create new person
                const newId = Math.random().toString(36).substr(2, 9);
                const colors = ['#ef4444', '#f97316', '#f59e0b', '#84cc16', '#10b981', '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6', '#d946ef', '#f43f5e'];
                const randomColor = colors[Math.floor(Math.random() * colors.length)];
                
                const person: Person = { id: newId, name: normalized, color: randomColor };
                newPeople.push(person);
                newPeopleMap.set(lower, newId);
                return newId;
            };

            // Skip header (index 0)
            for (let i = 1; i < lines.length; i++) {
                const line = lines[i].trim();
                if (!line) continue;

                // Simple semi-colon split logic (assuming basic CSV structure from our export)
                // Handle quotes if necessary (basic implementation)
                const parts = line.split(';').map(p => {
                    let val = p.trim();
                    if (val.startsWith('"') && val.endsWith('"')) {
                        val = val.slice(1, -1).replace(/""/g, '"');
                    }
                    return val;
                });

                if (parts.length < 6) continue; // Not enough columns

                // Indices based on Export: 
                // 0:Wochentag, 1:Start, 2:End, 3:Zeit, 4:Titel, 5:Person, 6:Notiz, 7:Dauer
                const startStr = parts[1];
                const endStr = parts[2];
                const timeStr = parts[3];
                const title = parts[4];
                const personName = parts[5];
                const note = parts[6] || '';

                const startDate = parseDateFromCsv(startStr);
                // If end date is missing/invalid, assume same as start
                const endDate = parseDateFromCsv(endStr) || startDate; 

                if (!startDate || !title || !personName) continue;

                const isAllDay = timeStr.toLowerCase() === 'ganztägig';

                const newEvent: CalendarEvent = {
                    id: Math.random().toString(36).substr(2, 9),
                    title,
                    startDate,
                    endDate,
                    isAllDay,
                    time: isAllDay ? undefined : timeStr,
                    personId: getPersonId(personName),
                    note
                };

                newEvents.push(newEvent);
            }

            if (onImportData) {
                onImportData(newEvents, newPeople);
            }

          } catch (err) {
              console.error("Import Error", err);
              alert("Fehler beim Importieren der Datei. Bitte prüfen Sie das Format.");
          }
          
          // Reset input
          if (fileInputRef.current) fileInputRef.current.value = '';
      };
      reader.readAsText(file, 'UTF-8');
  };

  const handleGenerateListPdf = () => {
    // 1. Filter events based on selected range (Include overlap)
    const filteredEvents = events.filter(e => {
        return e.endDate >= pdfStart && e.startDate <= pdfEnd;
    });

    // 2. Group by Person
    const groupedData = people.map(person => {
        const personEvents = filteredEvents
            .filter(e => e.personId === person.id)
            .sort((a, b) => a.startDate.localeCompare(b.startDate));
        
        const totalDays = personEvents.reduce((sum, e) => sum + getDurationInDays(e.startDate, e.endDate), 0);
        const weeks = Math.floor(totalDays / 7);
        const days = totalDays % 7;

        return {
            person,
            events: personEvents,
            stats: { totalDays, weeks, days }
        };
    }).filter(group => group.events.length > 0);

    // 3. Construct HTML
    const printContent = `
      <html>
        <head>
          <title>Terminbericht</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; padding: 20px; color: #333; }
            h1 { color: #1f2937; margin-bottom: 5px; }
            .subtitle { color: #6b7280; margin-bottom: 30px; font-size: 14px; }
            .person-section { margin-bottom: 40px; break-inside: avoid; }
            .person-header { 
                background-color: #f3f4f6; 
                padding: 10px 15px; 
                border-radius: 6px; 
                margin-bottom: 10px;
                display: flex; 
                justify-content: space-between; 
                align-items: center;
                border-left: 5px solid #ccc;
            }
            .person-name { font-size: 18px; font-weight: bold; display: flex; align-items: center; gap: 10px; }
            .person-stats { font-weight: 600; color: #4b5563; font-size: 14px; }
            table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 5px; }
            th, td { text-align: left; padding: 8px 12px; border-bottom: 1px solid #e5e7eb; }
            th { color: #6b7280; font-weight: 600; border-bottom: 2px solid #e5e7eb; }
            tr:last-child td { border-bottom: none; }
            .date-col { width: 25%; white-space: nowrap; }
            .dur-col { width: 10%; text-align: right; }
            .title-col { font-weight: 500; }
            .note-col { color: #6b7280; font-size: 12px; }
            @media print {
                button { display: none; }
                body { -webkit-print-color-adjust: exact; }
            }
          </style>
        </head>
        <body>
          <h1>Terminbericht</h1>
          <p class="subtitle">Zeitraum: ${formatDateDisplay(pdfStart)} bis ${formatDateDisplay(pdfEnd)}</p>
          
          ${groupedData.map(group => `
            <div class="person-section">
                <div class="person-header" style="border-left-color: ${group.person.color}">
                    <div class="person-name">
                        <span style="display:inline-block;width:12px;height:12px;border-radius:50%;background-color:${group.person.color};"></span>
                        ${group.person.name}
                    </div>
                    <div class="person-stats">
                        Gesamt: ${group.stats.totalDays} Tage (${group.stats.weeks > 0 ? `${group.stats.weeks} Wo. ` : ''}${group.stats.days} Tg.)
                    </div>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th class="date-col">Datum</th>
                            <th class="dur-col">Tage</th>
                            <th class="title-col">Titel</th>
                            <th class="note-col">Notiz</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${group.events.map(e => `
                            <tr>
                                <td class="date-col">
                                    ${formatDateDisplay(e.startDate)}
                                    ${e.startDate !== e.endDate ? ` - <br>${formatDateDisplay(e.endDate)}` : ''}
                                </td>
                                <td class="dur-col">${getDurationInDays(e.startDate, e.endDate)}</td>
                                <td class="title-col">${e.title} ${e.isAllDay ? '<span style="font-size:0.8em;color:#888">(Ganztägig)</span>' : `<span style="font-size:0.8em;color:#888">(${e.time})</span>`}</td>
                                <td class="note-col">${e.note || '-'}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
          `).join('')}
          
          ${groupedData.length === 0 ? '<p style="text-align:center;color:#666;margin-top:50px;">Keine Termine in diesem Zeitraum gefunden.</p>' : ''}
          
          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
        printWindow.document.write(printContent);
        printWindow.document.close();
    }
    setShowPdfModal(false);
  };

  const handleGenerateYearlyPdf = () => {
    // Generate 12 months HTML
    const monthsHtml = MONTHS.map((monthName, monthIndex) => {
        const firstDay = new Date(pdfYear, monthIndex, 1);
        const daysInMonth = new Date(pdfYear, monthIndex + 1, 0).getDate();
        
        // 0 = Monday, 6 = Sunday adjustment
        let startDay = firstDay.getDay() - 1;
        if (startDay === -1) startDay = 6;

        let daysHtml = '';
        // Empty cells
        for(let i=0; i<startDay; i++) {
            daysHtml += '<div class="day empty"></div>';
        }

        // Days
        for(let day=1; day<=daysInMonth; day++) {
            const dateStr = `${pdfYear}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            
            // Find events for this day
            const dayEvents = events.filter(e => dateStr >= e.startDate && dateStr <= e.endDate);
            
            // Unique people involved
            const personIds = Array.from(new Set(dayEvents.map(e => e.personId)));
            
            let style = '';
            if (personIds.length === 1) {
                const person = people.find(p => p.id === personIds[0]);
                if (person) style = `background-color: ${person.color}; color: white;`;
            } else if (personIds.length > 1) {
                const colors = personIds.map(id => people.find(p => p.id === id)?.color || '#ccc');
                const gradient = colors.map((c, i) => {
                    // Create stripes
                    return `${c} ${i * (100/colors.length)}%, ${c} ${(i+1) * (100/colors.length)}%`;
                }).join(', ');
                style = `background: linear-gradient(135deg, ${gradient}); color: white;`;
            }

            daysHtml += `<div class="day" style="${style}">${day}</div>`;
        }

        return `
            <div class="month-container">
                <div class="month-title">${monthName}</div>
                <div class="weekdays">
                    <div>Mo</div><div>Di</div><div>Mi</div><div>Do</div><div>Fr</div><div>Sa</div><div>So</div>
                </div>
                <div class="days-grid">
                    ${daysHtml}
                </div>
            </div>
        `;
    }).join('');

    const legendHtml = people.map(p => `
        <div class="legend-item">
            <span class="legend-color" style="background-color: ${p.color}"></span>
            <span>${p.name}</span>
        </div>
    `).join('');

    const printContent = `
      <html>
        <head>
          <title>Jahreskalender ${pdfYear}</title>
          <style>
            @page { size: A4 landscape; margin: 5mm; }
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #333; margin: 0; }
            h1 { text-align: center; margin: 0 0 8px 0; font-size: 18px; color: #1f2937; }
            
            .calendar-grid {
                display: grid;
                grid-template-columns: repeat(4, 1fr);
                gap: 6px;
                width: 100%;
            }
            
            .month-container {
                border: 1px solid #e5e7eb;
                border-radius: 3px;
                overflow: hidden;
                display: flex;
                flex-direction: column;
            }
            
            .month-title {
                background-color: #f3f4f6;
                font-weight: bold;
                text-align: center;
                font-size: 10px;
                padding: 2px 0;
                border-bottom: 1px solid #e5e7eb;
            }

            .weekdays {
                display: grid;
                grid-template-columns: repeat(7, 1fr);
                background-color: #fff;
                font-size: 8px;
                text-align: center;
                color: #6b7280;
                padding: 1px 0;
                border-bottom: 1px solid #f3f4f6;
            }

            .days-grid {
                display: grid;
                grid-template-columns: repeat(7, 1fr);
                font-size: 9px;
                flex: 1;
            }

            .day {
                padding: 2px 0;
                display: flex;
                align-items: center;
                justify-content: center;
                border-top: 1px solid #f3f4f6;
                border-right: 1px solid #f3f4f6;
            }
            
            .day:nth-child(7n) { border-right: none; }
            
            .legend {
                display: flex;
                flex-wrap: wrap;
                justify-content: center;
                gap: 10px;
                margin-top: 8px;
                font-size: 10px;
            }
            
            .legend-item { display: flex; align-items: center; gap: 4px; }
            .legend-color { width: 10px; height: 10px; border-radius: 2px; display: inline-block; }

            @media print {
                body { -webkit-print-color-adjust: exact; }
            }
          </style>
        </head>
        <body>
            <h1>Jahresplaner ${pdfYear}</h1>
            <div class="calendar-grid">
                ${monthsHtml}
            </div>
            <div class="legend">
                ${legendHtml}
            </div>
            <script>
                window.onload = function() { window.print(); }
            </script>
        </body>
      </html>
    `;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
        printWindow.document.write(printContent);
        printWindow.document.close();
    }
    setShowPdfModal(false);
  };

  const SortIcon = ({ field }: { field: SortField }) => {
     if (sortField !== field) return <ArrowUpDown size={14} className="ml-1 text-gray-400 inline" />;
     return sortDirection === 'asc' 
        ? <ArrowUp size={14} className="ml-1 text-indigo-600 inline" /> 
        : <ArrowDown size={14} className="ml-1 text-indigo-600 inline" />;
  };

  return (
    <div className="bg-white shadow rounded-lg overflow-hidden flex flex-col h-full">
      {/* Toolbar */}
      <div className="p-4 border-b border-gray-200 flex flex-wrap justify-between items-center bg-gray-50 gap-2">
        <h3 className="text-lg font-medium text-gray-800">Terminübersicht</h3>
        <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => setShowPdfModal(true)} title="Druckfertige Liste erstellen">
                <FileText size={16} className="mr-2" />
                PDF Bericht
            </Button>
            <Button variant="secondary" size="sm" onClick={handleExportCsv} title="Als CSV für Excel exportieren">
                <Download size={16} className="mr-2" />
                Excel Export
            </Button>
             {onImportData && (
                <>
                    <input 
                        type="file" 
                        ref={fileInputRef}
                        className="hidden" 
                        accept=".csv"
                        onChange={handleFileChange}
                    />
                    <Button variant="secondary" size="sm" onClick={handleImportClick} title="CSV Datei importieren">
                        <Upload size={16} className="mr-2" />
                        Import
                    </Button>
                </>
            )}
        </div>
      </div>

      <div className="overflow-auto flex-1 custom-scrollbar">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50 sticky top-0 z-10 shadow-sm">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Tag
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none group"
                onClick={() => handleSort('startDate')}
              >
                <div className="flex items-center">Datum <SortIcon field="startDate"/></div>
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none group"
                onClick={() => handleSort('isAllDay')}
              >
                <div className="flex items-center">Zeit <SortIcon field="isAllDay"/></div>
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none group"
                onClick={() => handleSort('title')}
              >
                 <div className="flex items-center">Titel <SortIcon field="title"/></div>
              </th>
              <th 
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none group"
                onClick={() => handleSort('person')}
              >
                 <div className="flex items-center">Person <SortIcon field="person"/></div>
              </th>
               <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Notiz
              </th>
              <th 
                className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none group"
                onClick={() => handleSort('duration')}
              >
                 <div className="flex items-center justify-end">Tage <SortIcon field="duration"/></div>
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {sortedEvents.map((event) => {
               const person = people.find(p => p.id === event.personId);
               const duration = getDurationInDays(event.startDate, event.endDate);
               return (
                 <tr 
                    key={event.id} 
                    onClick={() => onEventClick(event)}
                    className="hover:bg-indigo-50 cursor-pointer transition-colors"
                 >
                   <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                     {getWeekday(event.startDate)}
                   </td>
                   <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                     {formatDateDisplay(event.startDate)}
                     {event.startDate !== event.endDate && ` - ${formatDateDisplay(event.endDate)}`}
                   </td>
                   <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                     {event.isAllDay ? <span className="text-indigo-600 font-medium text-xs bg-indigo-50 px-2 py-1 rounded-full">Ganztägig</span> : event.time}
                   </td>
                   <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                     {event.title}
                   </td>
                   <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: person?.color || '#9ca3af' }}></div>
                        <span className="text-sm text-gray-700">{person?.name || 'Unbekannt'}</span>
                      </div>
                   </td>
                   <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate" title={event.note}>
                     {event.note}
                   </td>
                   <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right">
                     {duration}
                   </td>
                 </tr>
               );
            })}
            {sortedEvents.length === 0 && (
                <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-gray-500 bg-gray-50">
                        <p className="text-base font-medium">Keine Termine gefunden</p>
                        <p className="text-sm mt-1">Erstellen Sie einen neuen Termin, um ihn hier zu sehen.</p>
                    </td>
                </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* PDF Selection Modal */}
      <Modal
        isOpen={showPdfModal}
        onClose={() => setShowPdfModal(false)}
        title="PDF Bericht erstellen"
      >
        <div className="space-y-6">
            
            {/* Tabs */}
            <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
                <button
                    className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-colors flex items-center justify-center gap-2 ${reportType === 'list' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                    onClick={() => setReportType('list')}
                >
                    <List size={16} /> Detaillierte Liste
                </button>
                <button
                    className={`flex-1 py-2 px-4 text-sm font-medium rounded-md transition-colors flex items-center justify-center gap-2 ${reportType === 'year' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                    onClick={() => setReportType('year')}
                >
                    <Calendar size={16} /> Jahresübersicht
                </button>
            </div>

            {reportType === 'list' ? (
                <div className="space-y-4">
                    <p className="text-sm text-gray-600">Erstellt eine Liste aller Termine, gruppiert nach Personen, mit einer Berechnung der gesamten Urlaubstage.</p>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Von</label>
                            <input 
                                type="date" 
                                value={pdfStart}
                                onChange={(e) => setPdfStart(e.target.value)}
                                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Bis</label>
                            <input 
                                type="date" 
                                value={pdfEnd}
                                min={pdfStart}
                                onChange={(e) => setPdfEnd(e.target.value)}
                                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
                            />
                        </div>
                    </div>
                </div>
            ) : (
                <div className="space-y-4">
                    <p className="text-sm text-gray-600">Erstellt einen visuellen Jahreskalender im A4 Querformat. Termine werden farblich markiert.</p>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Jahr</label>
                        <input 
                            type="number" 
                            value={pdfYear}
                            onChange={(e) => setPdfYear(parseInt(e.target.value))}
                            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
                        />
                    </div>
                </div>
            )}

            <div className="flex justify-end pt-4 border-t mt-4 gap-2">
                <Button variant="secondary" onClick={() => setShowPdfModal(false)}>Abbrechen</Button>
                <Button variant="primary" onClick={reportType === 'list' ? handleGenerateListPdf : handleGenerateYearlyPdf}>
                    <FileText size={16} className="mr-1"/> 
                    {reportType === 'list' ? 'Liste erstellen' : 'Kalender erstellen'}
                </Button>
            </div>
        </div>
      </Modal>
    </div>
  );
};