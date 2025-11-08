// pages/dashboard.jsx
import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/router";
import API from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import NoteForm from "../../components/NoteForm";
import NoteList from "../../components/NoteList";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiLogOut,
  FiHome,
  FiFileText,
  FiSettings,
  FiBell,
  FiMoon,
  FiSun,
  FiLayout,
  FiSearch,
  FiPlus,
  FiCheck,
  FiEdit3,
  FiX,
  FiStar,
} from "react-icons/fi";

/**
 * SkyVault Dashboard (complete)
 *
 * - Dark Mode
 * - Notifications toggle
 * - Compact / Spacious layout
 * - Auto Save (drafts -> localStorage -> API on idle)
 * - Top navigation (search + avatar)
 * - Glassmorphism + gradient accents
 * - Edit modal & Recent -> Edit action
 * - Favorites (stored locally)
 */

export default function Dashboard() {
  const { user, logout } = useAuth();
  const router = useRouter();

  // Data
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(false);

  // Layout & UI
  const [activeTab, setActiveTab] = useState("dashboard"); // 'dashboard' | 'notes' | 'settings' | 'favorites'
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Settings
  const [darkMode, setDarkMode] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [compactLayout, setCompactLayout] = useState(false);
  const [autoSave, setAutoSave] = useState(false);

  // Composer (Auto Save)
  const [composerTitle, setComposerTitle] = useState("");
  const [composerContent, setComposerContent] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const autosaveTimer = useRef(null);

  // Edit Modal state
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editNote, setEditNote] = useState(null);

  // Favorites (localStorage-backed map: { [noteId]: true })
  const [favoritesMap, setFavoritesMap] = useState({});

  // Toasts
  const [toasts, setToasts] = useState([]);

  // Refs
  const mounted = useRef(false);

  /* -----------------------
     Initialization & effects
     ----------------------- */

  // Load user + settings + favorites on mount
  useEffect(() => {
    if (!user) {
      router.push("/login");
      return;
    }

    fetchNotes();

    const storedTheme = localStorage.getItem("theme");
    const storedNotifications =
      localStorage.getItem("notifications") === "true";
    const storedLayout = localStorage.getItem("layoutMode") === "compact";
    const storedAutoSave = localStorage.getItem("autoSave") === "true";

    setDarkMode(storedTheme === "dark");
    setNotifications(storedNotifications);
    setCompactLayout(storedLayout);
    setAutoSave(storedAutoSave);

    // load composer draft
    const draft = JSON.parse(localStorage.getItem("noteDraft") || "{}");
    if (draft.title) setComposerTitle(draft.title);
    if (draft.content) setComposerContent(draft.content);

    // load favorites map
    const fav = JSON.parse(localStorage.getItem("sv_favorites") || "{}");
    setFavoritesMap(fav);

    mounted.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Apply dark mode to document
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [darkMode]);

  // Persist simple settings
  useEffect(() => {
    if (!mounted.current) return;
    localStorage.setItem("notifications", notifications);
  }, [notifications]);

  useEffect(() => {
    if (!mounted.current) return;
    localStorage.setItem("layoutMode", compactLayout ? "compact" : "spacious");
  }, [compactLayout]);

  useEffect(() => {
    if (!mounted.current) return;
    localStorage.setItem("autoSave", autoSave);
    if (!autoSave && autosaveTimer.current) {
      clearTimeout(autosaveTimer.current);
      autosaveTimer.current = null;
    }
  }, [autoSave]);

  // Save favoritesMap to localStorage on change
  useEffect(() => {
    localStorage.setItem("sv_favorites", JSON.stringify(favoritesMap));
  }, [favoritesMap]);

  /* -----------------------
     Notes API helpers
     ----------------------- */

  const fetchNotes = async (q = "") => {
    try {
      setLoading(true);
      const res = await API.get("/notes", { params: { q } });
      // apply favorites state from local storage to each note
      const merged = mergeFavoritesIntoNotes(res.data || [], favoritesMap);
      setNotes(merged);
    } catch (err) {
      console.error(err);
      pushToast("Failed to fetch notes", "error");
    } finally {
      setLoading(false);
    }
  };

  const createNote = async (payload) => {
    try {
      const res = await API.post("/notes", payload);
      // apply favoritesMap (new note won't be favorited by default)
      const noteWithFav = {
        ...res.data,
        favorite: !!favoritesMap[res.data._id],
      };
      setNotes((prev) => [noteWithFav, ...prev]);
      pushToast("Note saved", "success");
      return res.data;
    } catch (err) {
      console.error(err);
      pushToast("Failed to save note", "error");
      throw err;
    }
  };

  const updateNote = async (id, payload) => {
    try {
      const res = await API.put(`/notes/${id}`, payload);
      // preserve favorite state from favoritesMap
      const updated = { ...res.data, favorite: !!favoritesMap[res.data._id] };
      setNotes((prev) => prev.map((n) => (n._id === id ? updated : n)));
      pushToast("Note updated", "success");
      return res.data;
    } catch (err) {
      console.error(err);
      pushToast("Failed to update", "error");
      throw err;
    }
  };

  const deleteNote = async (id) => {
    try {
      await API.delete(`/notes/${id}`);
      setNotes((prev) => prev.filter((n) => n._id !== id));
      // remove favorite mapping for deleted note
      setFavoritesMap((prev) => {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });
      pushToast("Note deleted", "success");
    } catch (err) {
      console.error(err);
      pushToast("Failed to delete", "error");
    }
  };

  /* -----------------------
     Favorites (local) helpers
     ----------------------- */

  // Merge favorites map into notes array (used after fetching from API)
  const mergeFavoritesIntoNotes = (notesArr, favMap) =>
    notesArr.map((n) => ({ ...n, favorite: !!favMap[n._id] }));

  // Toggle favorite locally
  const toggleFavorite = (noteId) => {
    setFavoritesMap((prev) => {
      const next = { ...prev, [noteId]: !prev[noteId] };
      // reflect in notes state for UI immediate effect
      setNotes((ns) =>
        ns.map((n) =>
          n._id === noteId ? { ...n, favorite: !!next[noteId] } : n
        )
      );
      pushToast(
        next[noteId] ? "Added to Favorites" : "Removed from Favorites",
        "success"
      );
      return next;
    });
  };

  // Get array of favorite notes
  const favoriteNotes = notes.filter((n) => n.favorite);

  /* -----------------------
     UI helpers
     ----------------------- */

  // Search handler
  const handleSearch = (e) => {
    setSearchQuery(e.target.value);
    if (e.target.value.trim() === "") {
      fetchNotes();
      return;
    }
    const q = e.target.value.toLowerCase();
    const filtered = notes.filter(
      (n) =>
        (n.title && n.title.toLowerCase().includes(q)) ||
        (n.content && n.content.toLowerCase().includes(q))
    );
    setNotes(filtered);
  };

  const pushToast = (message, type = "info") => {
    const id = Date.now();
    setToasts((t) => [{ id, message, type }, ...t]);
    setTimeout(() => {
      setToasts((t) => t.filter((x) => x.id !== id));
    }, 3500);
  };

  // Composer save
  const handleComposerSave = async () => {
    if (!composerTitle.trim() && !composerContent.trim()) {
      pushToast("Nothing to save", "info");
      return;
    }
    setIsSaving(true);
    try {
      await createNote({
        title: composerTitle.trim() || "Untitled",
        content: composerContent.trim() || "",
      });
      setComposerTitle("");
      setComposerContent("");
      localStorage.removeItem("noteDraft");
    } finally {
      setIsSaving(false);
    }
  };

  // Autosave draft -> localStorage -> optional server create
  useEffect(() => {
    const draft = {
      title: composerTitle,
      content: composerContent,
      savedAt: Date.now(),
    };
    localStorage.setItem("noteDraft", JSON.stringify(draft));

    if (autoSave) {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
      autosaveTimer.current = setTimeout(async () => {
        if (composerTitle.trim() || composerContent.trim()) {
          setIsSaving(true);
          try {
            await createNote({
              title: composerTitle.trim() || "Untitled (auto)",
              content: composerContent.trim() || "",
            });
            setComposerTitle("");
            setComposerContent("");
            localStorage.removeItem("noteDraft");
          } catch (err) {
            // keep draft
          } finally {
            setIsSaving(false);
          }
        }
        autosaveTimer.current = null;
      }, 3000);
    } else if (autosaveTimer.current) {
      clearTimeout(autosaveTimer.current);
      autosaveTimer.current = null;
    }

    return () => {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [composerTitle, composerContent, autoSave]);

  // Toggles
  const handleToggleNotifications = () => {
    const newValue = !notifications;
    setNotifications(newValue);
    localStorage.setItem("notifications", newValue);
    pushToast(`Notifications ${newValue ? "enabled" : "disabled"}`, "info");
  };

  const handleToggleLayout = () => {
    const newValue = !compactLayout;
    setCompactLayout(newValue);
    localStorage.setItem("layoutMode", newValue ? "compact" : "spacious");
    pushToast(`Layout set to ${newValue ? "compact" : "spacious"}`, "info");
  };

  const handleToggleAutoSave = () => {
    const newValue = !autoSave;
    setAutoSave(newValue);
    localStorage.setItem("autoSave", newValue);
    pushToast(`Auto Save ${newValue ? "enabled" : "disabled"}`, "info");
  };

  // Edit helpers
  const openEditModal = (note) => {
    setEditNote(note ? { ...note } : null);
    setEditModalOpen(true);
  };

  const saveEditNote = async () => {
    if (!editNote) {
      pushToast("No note to save", "info");
      return;
    }
    try {
      await updateNote(editNote._id, {
        title: editNote.title,
        content: editNote.content,
      });
      // ensure favorite flag persists
      setNotes((prev) =>
        prev.map((n) =>
          n._id === editNote._id
            ? { ...n, title: editNote.title, content: editNote.content }
            : n
        )
      );
      setEditModalOpen(false);
      setEditNote(null);
    } catch (err) {
      // handled in updateNote
    }
  };

  const handleLogout = () => {
    logout();
    router.replace("/login");
  };

  /* -----------------------
     Render
     ----------------------- */

  return (
    <div
      className={`flex min-h-screen transition-colors duration-300 ${
        darkMode
          ? "bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white"
          : "bg-gradient-to-br from-blue-100 via-indigo-100 to-purple-100 text-gray-900"
      }`}
    >
      {/* Sidebar */}
      <aside
        className={`flex flex-col transition-all duration-300 ${
          sidebarOpen ? "w-64" : "w-20"
        } border-r border-white/10 backdrop-blur-lg`}
      >
        <div className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-indigo-500 to-pink-500 flex items-center justify-center text-white font-bold shadow-lg">
              SV
            </div>
            {sidebarOpen && <div className="font-bold text-lg">SkyVault</div>}
          </div>

          <button
            className="p-2 rounded-md hover:bg-white/10"
            onClick={() => setSidebarOpen((s) => !s)}
            aria-label="Toggle sidebar"
          >
            ☰
          </button>
        </div>

        <nav className="flex-1 px-2 space-y-1">
          <SidebarItem
            icon={<FiHome />}
            label="Overview"
            active={activeTab === "dashboard"}
            onClick={() => setActiveTab("dashboard")}
            sidebarOpen={sidebarOpen}
          />
          <SidebarItem
            icon={<FiFileText />}
            label="Notes"
            active={activeTab === "notes"}
            onClick={() => setActiveTab("notes")}
            sidebarOpen={sidebarOpen}
          />
          <SidebarItem
            icon={<FiStar />}
            label="Favorites"
            active={activeTab === "favorites"}
            onClick={() => setActiveTab("favorites")}
            sidebarOpen={sidebarOpen}
          />
          <SidebarItem
            icon={<FiSettings />}
            label="Settings"
            active={activeTab === "settings"}
            onClick={() => setActiveTab("settings")}
            sidebarOpen={sidebarOpen}
          />
        </nav>

        <div className="p-3">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-red-500 hover:bg-red-100/10"
          >
            <FiLogOut /> {sidebarOpen && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Content area */}
      <div className="flex-1 flex flex-col">
        {/* Topbar */}
        <div className="flex items-center justify-between p-4 border-b border-white/10">
          <div className="flex items-center gap-4">
            <div className="relative">
              <input
                value={searchQuery}
                onChange={handleSearch}
                placeholder="Search notes..."
                className="px-4 py-2 rounded-lg w-72 bg-white/30 dark:bg-gray-800/40 placeholder-gray-500 outline-none"
              />
              <FiSearch className="absolute right-3 top-2.5 text-gray-500" />
            </div>
            <div className="flex items-center gap-2">
              <div className="text-sm text-gray-500">Welcome,</div>
              <div className="font-semibold">{user?.name || "User"}</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setActiveTab("notes");
                pushToast("Quick composer opened", "info");
              }}
              className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-pink-500 px-3 py-2 rounded-lg text-white shadow"
            >
              <FiPlus /> New
            </button>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setDarkMode((d) => !d)}
                title="Toggle theme"
                className="p-2 rounded-md hover:bg-white/10"
              >
                {darkMode ? <FiSun /> : <FiMoon />}
              </button>

              <div className="w-10 h-10 bg-white/20 dark:bg-gray-700 rounded-full flex items-center justify-center">
                {user?.name
                  ?.split(" ")
                  .map((i) => i[0])
                  .slice(0, 2)
                  .join("") || "U"}
              </div>
            </div>
          </div>
        </div>

        {/* Main content */}
        <main
          className={`flex-1 p-6 ${
            compactLayout ? "pb-6" : "pb-12"
          } overflow-auto`}
        >
          <div className="max-w-7xl mx-auto">
            {/* Page header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-extrabold">
                  {activeTab === "dashboard"
                    ? "Dashboard Overview"
                    : activeTab === "notes"
                    ? "Your Notes"
                    : activeTab === "settings"
                    ? "Settings"
                    : "Favorites"}
                </h2>
                <p className="text-sm text-gray-500">
                  Manage your notes, settings, and preferences from one place.
                </p>
              </div>

              {/* small analytics for dashboard */}
              {activeTab === "dashboard" && (
                <div className="flex items-center gap-4">
                  <MiniStat label="Notes" value={notes.length} />
                  <MiniStat label="Favorites" value={favoriteNotes.length} />
                </div>
              )}
            </div>

            {/* Dashboard content */}
            {activeTab === "dashboard" && (
              <>
                <div
                  className={`grid gap-6 mb-6 ${
                    compactLayout
                      ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                      : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
                  }`}
                >
                  <StatCard
                    title="Total Notes"
                    value={notes.length}
                    icon={<FiFileText />}
                  />
                  <StatCard
                    title="Favorites"
                    value={favoriteNotes.length}
                    icon={<FiStar />}
                    actionLabel="Open"
                    onAction={() => setActiveTab("favorites")}
                  />
                  <StatCard
                    title="Recent"
                    value={notes[0]?.title || "N/A"}
                    icon={<FiPlus />}
                    actionLabel="Edit"
                    onAction={() => {
                      if (notes[0]) openEditModal(notes[0]);
                      else pushToast("No recent note to edit", "info");
                    }}
                  />
                  <StatCard
                    title="Last Login"
                    value={new Date(
                      user?.lastLogin || Date.now()
                    ).toLocaleDateString()}
                    icon={<FiLayout />}
                  />
                </div>

                {/* Composer + Notes grid */}
                <div
                  className={`grid gap-6 ${
                    compactLayout
                      ? "grid-cols-1 lg:grid-cols-2"
                      : "grid-cols-1 lg:grid-cols-2"
                  }`}
                >
                  {/* Composer (left) */}
                  <div className="bg-white/30 dark:bg-gray-800/60 p-4 rounded-2xl backdrop-blur-md border border-white/10 shadow">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold">Quick Composer</h3>
                      <div className="flex items-center gap-2 text-sm">
                        <span className="text-gray-500">Auto Save</span>
                        <label className="inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            className="sr-only peer"
                            checked={autoSave}
                            onChange={handleToggleAutoSave}
                          />
                          <div className="w-11 h-6 bg-gray-300 rounded-full peer-checked:bg-indigo-500 transition-all" />
                        </label>
                      </div>
                    </div>

                    <input
                      value={composerTitle}
                      onChange={(e) => setComposerTitle(e.target.value)}
                      placeholder="Title"
                      className="w-full px-3 py-2 rounded-md mb-3 bg-white/20 dark:bg-gray-700/40 outline-none"
                    />
                    <textarea
                      value={composerContent}
                      onChange={(e) => setComposerContent(e.target.value)}
                      placeholder="Write your note here..."
                      rows={6}
                      className="w-full px-3 py-2 rounded-md mb-3 bg-white/20 dark:bg-gray-700/40 outline-none resize-none"
                    />

                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleComposerSave}
                        disabled={isSaving}
                        className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-pink-500 text-white px-3 py-2 rounded-md hover:opacity-95"
                      >
                        {isSaving ? (
                          "Saving..."
                        ) : (
                          <>
                            <FiCheck /> Save
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => {
                          setComposerTitle("");
                          setComposerContent("");
                          localStorage.removeItem("noteDraft");
                          pushToast("Draft cleared", "info");
                        }}
                        className="px-3 py-2 border rounded-md"
                      >
                        Clear Draft
                      </button>

                      <div className="text-sm text-gray-500 ml-auto">
                        {isSaving
                          ? "Saving..."
                          : autoSave
                          ? "Auto Save ON"
                          : "Auto Save OFF"}
                      </div>
                    </div>
                  </div>

                  {/* Notes list (right) */}
                  <div>
                    {loading ? (
                      <SkeletonGrid count={4} />
                    ) : (
                      <div
                        className={`grid gap-4 ${
                          compactLayout
                            ? "grid-cols-1 sm:grid-cols-2"
                            : "grid-cols-1 sm:grid-cols-2"
                        }`}
                      >
                        {notes.map((n) => (
                          <NoteCard
                            key={n._id}
                            note={n}
                            onUpdate={updateNote}
                            onDelete={deleteNote}
                            compact={compactLayout}
                            onEdit={() => openEditModal(n)}
                            onToggleFavorite={() => toggleFavorite(n._id)}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* Notes tab */}
            {activeTab === "notes" && (
              <>
                <div className="mb-4">
                  <NoteForm onSave={createNote} />
                </div>

                <div>
                  {loading ? (
                    <SkeletonGrid count={6} />
                  ) : (
                    <NoteList
                      notes={notes}
                      onUpdate={updateNote}
                      onDelete={deleteNote}
                    />
                  )}
                </div>
              </>
            )}

            {/* Favorites tab */}
            {activeTab === "favorites" && (
              <div>
                <h3 className="mb-4 text-lg font-semibold">Your Favorites</h3>
                {favoriteNotes.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-white/30 dark:bg-gray-800/60 border border-white/10">
                    No favorite notes yet — click the star on any note to
                    favorite it.
                  </div>
                ) : (
                  <div
                    className={`grid gap-4 ${
                      compactLayout
                        ? "grid-cols-1 sm:grid-cols-2"
                        : "grid-cols-1 sm:grid-cols-2"
                    }`}
                  >
                    {favoriteNotes.map((n) => (
                      <NoteCard
                        key={n._id}
                        note={n}
                        onUpdate={updateNote}
                        onDelete={deleteNote}
                        compact={compactLayout}
                        onEdit={() => openEditModal(n)}
                        onToggleFavorite={() => toggleFavorite(n._id)}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Settings tab */}
            {activeTab === "settings" && (
              <div className="bg-white/30 dark:bg-gray-800/60 p-6 rounded-2xl backdrop-blur-md border border-white/10 max-w-2xl shadow">
                <h3 className="text-xl font-semibold mb-4">App Settings</h3>

                {/* Theme section */}
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-4 p-4 rounded-lg bg-white/20 dark:bg-gray-700/30 border border-white/10"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <div className="font-medium">Appearance</div>
                      <div className="text-xs text-gray-500">
                        Theme, layout and display options
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setDarkMode(false)}
                        className={`px-3 py-1 rounded ${
                          !darkMode
                            ? "bg-white/80 text-black"
                            : "bg-transparent"
                        }`}
                      >
                        Light
                      </button>
                      <button
                        onClick={() => setDarkMode(true)}
                        className={`px-3 py-1 rounded ${
                          darkMode
                            ? "bg-indigo-600 text-white"
                            : "bg-transparent"
                        }`}
                      >
                        Dark
                      </button>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <SettingRowCompact
                      label="Compact Layout"
                      enabled={compactLayout}
                      onToggle={handleToggleLayout}
                      icon={<FiLayout />}
                    />
                    <SettingRowCompact
                      label="Auto Save"
                      enabled={autoSave}
                      onToggle={handleToggleAutoSave}
                      icon={<FiPlus />}
                    />
                  </div>
                </motion.div>

                {/* Notifications & Features */}
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 }}
                  className="p-4 rounded-lg bg-white/20 dark:bg-gray-700/30 border border-white/10"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <div className="font-medium">Features</div>
                      <div className="text-xs text-gray-500">
                        Enable/disable app features
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <SettingRow
                      label="Notifications"
                      desc="In-app notifications"
                      enabled={notifications}
                      onToggle={handleToggleNotifications}
                      icon={<FiBell />}
                    />
                    <SettingRow
                      label="Auto Save Notes"
                      desc="Automatically save drafts to server"
                      enabled={autoSave}
                      onToggle={handleToggleAutoSave}
                      icon={<FiPlus />}
                    />
                  </div>
                </motion.div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Edit Modal */}
      <AnimatePresence>
        {editModalOpen && editNote && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          >
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              className="w-full max-w-2xl bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Edit Note</h3>
                <button
                  onClick={() => {
                    setEditModalOpen(false);
                    setEditNote(null);
                  }}
                  className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  <FiX />
                </button>
              </div>

              <input
                className="w-full px-3 py-2 rounded mb-3 bg-gray-100 dark:bg-gray-700 outline-none"
                value={editNote.title}
                onChange={(e) =>
                  setEditNote((p) => ({ ...p, title: e.target.value }))
                }
                placeholder="Title"
              />
              <textarea
                className="w-full px-3 py-2 rounded mb-3 bg-gray-100 dark:bg-gray-700 outline-none resize-y"
                rows={8}
                value={editNote.content}
                onChange={(e) =>
                  setEditNote((p) => ({ ...p, content: e.target.value }))
                }
                placeholder="Content"
              />

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => toggleFavorite(editNote._id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded ${
                      favoritesMap[editNote._id]
                        ? "bg-yellow-400 text-black"
                        : "bg-white/10"
                    }`}
                  >
                    <FiStar />{" "}
                    {favoritesMap[editNote._id] ? "Favorited" : "Favorite"}
                  </button>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setEditModalOpen(false);
                      setEditNote(null);
                    }}
                    className="px-3 py-2 border rounded"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={saveEditNote}
                    className="px-3 py-2 bg-gradient-to-r from-indigo-600 to-pink-500 text-white rounded"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toasts */}
      <div className="fixed right-6 bottom-6 flex flex-col gap-3 z-50">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className={`px-4 py-2 rounded-lg shadow-md ${
                t.type === "error"
                  ? "bg-red-500 text-white"
                  : t.type === "success"
                  ? "bg-green-500 text-white"
                  : "bg-white/90 dark:bg-gray-800/80"
              }`}
            >
              {t.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* -----------------------
   UI Subcomponents below
   ----------------------- */

const SidebarItem = ({ icon, label, active, onClick, sidebarOpen }) => (
  <button
    onClick={onClick}
    className={`group w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
      active ? "bg-white/10" : "hover:bg-white/5"
    }`}
  >
    <div className="text-lg">{icon}</div>
    <div className={`text-sm font-medium ${!sidebarOpen && "hidden"}`}>
      {label}
    </div>
  </button>
);

const StatCard = ({ title, value, icon, actionLabel, onAction }) => (
  <motion.div
    whileHover={{ y: -6 }}
    className="p-4 rounded-2xl bg-white/30 dark:bg-gray-800/60 border border-white/10 shadow-soft flex flex-col justify-between"
  >
    <div className="flex items-start justify-between gap-3">
      <div>
        <div className="text-xs text-gray-500">{title}</div>
        <div className="text-xl font-bold mt-1">{value}</div>
      </div>
      <div className="text-2xl text-primary/90">{icon}</div>
    </div>
    {actionLabel && onAction && (
      <div className="mt-4 flex justify-end">
        <button
          onClick={onAction}
          className="text-xs px-2 py-1 rounded bg-indigo-600 text-white hover:opacity-90 flex items-center gap-2"
        >
          <FiEdit3 /> {actionLabel}
        </button>
      </div>
    )}
  </motion.div>
);

const MiniStat = ({ label, value }) => (
  <div className="px-3 py-2 bg-white/20 dark:bg-gray-700 rounded-md text-sm">
    <div className="text-xs text-gray-500">{label}</div>
    <div className="font-semibold">{value}</div>
  </div>
);

const NoteCard = ({
  note,
  onUpdate,
  onDelete,
  compact,
  onEdit,
  onToggleFavorite,
}) => (
  <motion.div
    whileHover={{ scale: 1.02 }}
    className={`p-4 rounded-2xl bg-white/30 dark:bg-gray-800/60 border border-white/10`}
  >
    <div className="flex items-start justify-between gap-3">
      <div>
        <h4 className={`font-semibold ${compact ? "text-sm" : "text-lg"}`}>
          {note.title}
        </h4>
        <p
          className={`mt-2 ${
            compact ? "text-xs" : "text-sm"
          } text-gray-600 dark:text-gray-300`}
        >
          {note.content?.slice(0, compact ? 60 : 140)}
          {note.content?.length > (compact ? 60 : 140) ? "..." : ""}
        </p>
      </div>

      <div className="flex flex-col items-end gap-2">
        <button
          onClick={() => onToggleFavorite && onToggleFavorite(note._id)}
          className={`p-2 rounded ${
            note.favorite ? "bg-yellow-400 text-black" : "bg-white/5"
          }`}
          title={note.favorite ? "Unfavorite" : "Favorite"}
        >
          <FiStar />
        </button>
      </div>
    </div>

    <div className="flex items-center justify-between mt-4">
      <div className="flex items-center gap-2 text-sm">
        <button
          onClick={() => (onEdit ? onEdit() : onUpdate(note._id, note))}
          className="text-blue-600 dark:text-blue-300 hover:underline flex items-center gap-2"
        >
          <FiEdit3 /> Edit
        </button>
        <button
          onClick={() => onDelete(note._id)}
          className="text-red-500 hover:underline"
        >
          Delete
        </button>
      </div>
      <div className="text-xs text-gray-400">
        {new Date(note.updatedAt || note.createdAt).toLocaleDateString()}
      </div>
    </div>
  </motion.div>
);

const SkeletonGrid = ({ count = 6 }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
    {Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        className="h-28 rounded-2xl bg-white/30 dark:bg-gray-800/50 animate-pulse"
      />
    ))}
  </div>
);

const SettingRow = ({ label, desc, enabled, onToggle, icon }) => (
  <div className="flex items-center justify-between p-3 bg-white/20 dark:bg-gray-700/30 rounded-lg border border-white/10">
    <div className="flex items-start gap-3">
      <div className="text-lg mt-0.5">{icon}</div>
      <div>
        <div className="font-medium">{label}</div>
        {desc && <div className="text-xs text-gray-500 mt-1">{desc}</div>}
      </div>
    </div>
    <label className="inline-flex items-center cursor-pointer">
      <input
        type="checkbox"
        className="sr-only peer"
        checked={enabled}
        onChange={onToggle}
      />
      <div className="w-12 h-7 bg-gray-300 dark:bg-gray-600 rounded-full peer-checked:bg-indigo-500 transition-all flex items-center p-1">
        <div
          className={`w-5 h-5 bg-white rounded-full shadow transform transition-transform ${
            enabled ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </div>
    </label>
  </div>
);

const SettingRowCompact = ({ label, enabled, onToggle, icon }) => (
  <div className="flex items-center gap-3 p-3 rounded-md bg-white/10 dark:bg-gray-700/30 w-full">
    <div className="text-lg">{icon}</div>
    <div className="flex-1">
      <div className="font-medium text-sm">{label}</div>
    </div>
    <label className="inline-flex items-center cursor-pointer">
      <input
        type="checkbox"
        className="sr-only peer"
        checked={enabled}
        onChange={onToggle}
      />
      <div className="w-11 h-6 bg-gray-300 rounded-full peer-checked:bg-indigo-500 transition-all" />
    </label>
  </div>
);
