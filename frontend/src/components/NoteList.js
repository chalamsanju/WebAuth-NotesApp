import { useState } from "react";
import NoteForm from "./NoteForm";

export default function NoteList({ notes, onUpdate, onDelete }) {
  const [editingNote, setEditingNote] = useState(null);

  if (!notes || notes.length === 0) return null;

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {notes.map((note) => (
        <div
          key={note._id}
          className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm hover:shadow-md transition"
        >
          {editingNote?._id === note._id ? (
            <NoteForm
              initial={editingNote}
              onSave={(payload) => {
                onUpdate(note._id, payload);
                setEditingNote(null);
              }}
            />
          ) : (
            <>
              <div className="flex justify-between items-center mb-2">
                <h3 className="text-lg font-semibold text-blue-700 break-words">
                  {note.title}
                </h3>
                <div className="flex space-x-2">
                  <button
                    onClick={() => setEditingNote(note)}
                    className="text-blue-500 hover:text-blue-700"
                    title="Edit"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => onDelete(note._id)}
                    className="text-red-500 hover:text-red-700"
                    title="Delete"
                  >
                    🗑️
                  </button>
                </div>
              </div>
              <p className="text-gray-700 mb-3 break-words">
                {note.content || "No content"}
              </p>
              {note.tags && note.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {note.tags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full text-xs"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      ))}
    </div>
  );
}
