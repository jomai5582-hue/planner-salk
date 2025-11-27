import React, { useState } from 'react';
import { Person } from '../types';
import { Button } from './Button';
import { Trash2, Plus, User, Pencil, Check, X, AlertTriangle } from 'lucide-react';

interface PersonManagerProps {
  people: Person[];
  onAddPerson: (person: Omit<Person, 'id'>) => void;
  onEditPerson: (person: Person) => void;
  onDeletePerson: (id: string) => void;
  onDeleteAllPeople: () => void;
}

export const PersonManager: React.FC<PersonManagerProps> = ({ 
  people, 
  onAddPerson, 
  onEditPerson, 
  onDeletePerson,
  onDeleteAllPeople
}) => {
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState('#3b82f6');

  // Edit State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState('');

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newName.trim()) {
      onAddPerson({ name: newName, color: newColor });
      setNewName('');
      // randomize next color slightly for variety default
      const colors = ['#ef4444', '#f97316', '#f59e0b', '#84cc16', '#10b981', '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6', '#d946ef', '#f43f5e'];
      setNewColor(colors[Math.floor(Math.random() * colors.length)]);
    }
  };

  const startEditing = (person: Person) => {
    setEditingId(person.id);
    setEditName(person.name);
    setEditColor(person.color);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditName('');
    setEditColor('');
  };

  const saveEditing = () => {
    if (editingId && editName.trim()) {
      onEditPerson({
        id: editingId,
        name: editName,
        color: editColor
      });
      setEditingId(null);
    }
  };

  return (
    <div className="bg-white p-4 rounded-lg shadow h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
            <User size={20} /> Personen
        </h2>
        {people.length > 0 && (
            <button 
                type="button"
                onClick={onDeleteAllPeople}
                className="text-red-500 hover:text-red-700 p-1 hover:bg-red-50 rounded transition-colors"
                title="Alle Personen löschen"
            >
                <Trash2 size={18} />
            </button>
        )}
      </div>
      
      <div className="space-y-3 mb-6 flex-1 overflow-y-auto custom-scrollbar">
        {people.length === 0 && (
             <div className="text-center text-sm text-gray-400 py-4">
                Keine Personen vorhanden.
             </div>
        )}
        {people.map(person => (
          <div key={person.id} className={`flex items-center justify-between p-2 rounded-md transition-colors ${editingId === person.id ? 'bg-indigo-50' : 'hover:bg-gray-50 group'}`}>
            
            {editingId === person.id ? (
              <div className="flex items-center gap-2 w-full">
                 <input
                  type="color"
                  value={editColor}
                  onChange={(e) => setEditColor(e.target.value)}
                  className="h-6 w-6 rounded border border-gray-300 p-0 cursor-pointer flex-shrink-0"
                />
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="flex-1 min-w-0 text-sm border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 py-1 px-2"
                  autoFocus
                />
                <button 
                  type="button"
                  onClick={saveEditing}
                  className="text-green-600 hover:text-green-700 p-1"
                  title="Speichern"
                >
                  <Check size={16} />
                </button>
                <button 
                  type="button"
                  onClick={cancelEditing}
                  className="text-gray-500 hover:text-gray-700 p-1"
                  title="Abbrechen"
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 overflow-hidden">
                  <div 
                    className="w-4 h-4 rounded-full flex-shrink-0" 
                    style={{ backgroundColor: person.color }}
                  />
                  <span className="text-sm font-medium text-gray-700 truncate">{person.name}</span>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    type="button"
                    onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        startEditing(person);
                    }}
                    className="text-gray-400 hover:text-indigo-600 p-1"
                    title="Bearbeiten"
                  >
                    <Pencil size={14} />
                  </button>
                  <button 
                    type="button"
                    onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onDeletePerson(person.id);
                    }}
                    className="text-gray-400 hover:text-red-500 p-1"
                    title="Löschen"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      <form onSubmit={handleAddSubmit} className="mt-auto border-t pt-4">
        <label className="block text-xs font-medium text-gray-500 mb-1">Neue Person hinzufügen</label>
        <div className="flex flex-col gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Name"
            className="block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-sm p-2 border"
          />
          <div className="flex gap-2">
            <input
              type="color"
              value={newColor}
              onChange={(e) => setNewColor(e.target.value)}
              className="h-9 w-12 rounded border border-gray-300 p-1 cursor-pointer"
            />
            <Button type="submit" size="sm" className="flex-1" disabled={!newName.trim()}>
              <Plus size={16} className="mr-1" /> Hinzufügen
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};