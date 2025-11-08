import { useState } from "react";

export default function NoteForm({ onSave, initial }) {
  const [title, setTitle] = useState(initial?.title || "");
  const [content, setContent] = useState(initial?.content || "");
  const [tags, setTags] = useState((initial?.tags || []).join(","));
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        title,
        content,
        tags: tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      });
      setTitle("");
      setContent("");
      setTags("");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-gray-200 p-5 rounded-xl shadow-sm hover:shadow-md transition-all duration-300"
    >
      <h2 className="text-lg font-semibold mb-4 text-gray-700 flex items-center gap-2">
        📝 Create a New Note
      </h2>

      <input
        id="noteTitleInput" // 👈 important for focus on "Create a new note" click
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Note title"
        className="w-full p-2 border rounded-md mb-3 focus:ring-2 focus:ring-blue-400 focus:border-blue-400 outline-none"
        required
      />

      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Write your note content..."
        rows={4}
        className="w-full p-2 border rounded-md mb-3 focus:ring-2 focus:ring-blue-400 focus:border-blue-400 outline-none"
      />

      <input
        value={tags}
        onChange={(e) => setTags(e.target.value)}
        placeholder="Tags (comma separated)"
        className="w-full p-2 border rounded-md mb-4 focus:ring-2 focus:ring-blue-400 focus:border-blue-400 outline-none"
      />

      <button
        type="submit"
        disabled={saving}
        className={`w-full py-2 rounded-md text-white font-medium ${
          saving
            ? "bg-gray-400 cursor-not-allowed"
            : "bg-green-600 hover:bg-green-700 active:scale-[0.98] transition-all"
        }`}
      >
        {saving ? "Saving..." : "💾 Save Note"}
      </button>
    </form>
  );
}
