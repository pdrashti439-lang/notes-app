
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../api";
import { useAuth } from "../context/AuthContext";
import NoteCard from "../components/NoteCard";
import NoteForm from "../components/NoteForm";

function Dashboard() {
  const { logout, user, setUser } = useAuth();
  const navigate = useNavigate();

  const [notes, setNotes] = useState([]);
  const [allTags, setAllTags] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedTag, setSelectedTag] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // AI Summary
  const [summary, setSummary] = useState("");
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState("");

  // AI Tag Suggestions
  const [suggestedTags, setSuggestedTags] = useState([]);
  const [tagsLoading, setTagsLoading] = useState(false);
  const [tagsError, setTagsError] = useState("");

  // Ask My Notes AI
  const [aiQuestion, setAiQuestion] = useState("");
  const [aiAnswer, setAiAnswer] = useState("");
  const [aiSources, setAiSources] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  const fetchNotes = async () => {
    const response = await API.get("/notes/", {
      params: {
        search: search || undefined,
        tag: selectedTag || undefined,
      },
    });

    setNotes(response.data);
  };

  const fetchTags = async () => {
    const response = await API.get("/tags/");
    setAllTags(response.data);
  };

  const loadDashboard = async () => {
    try {
      setError("");

      const userResponse = await API.get("/auth/me");
      setUser(userResponse.data);

      await Promise.all([fetchNotes(), fetchTags()]);
    } catch (err) {
      console.error(err);

      if (err.response?.status === 401) {
        logout();
        navigate("/", { replace: true });
        return;
      }

      setError("Unable to load notes. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  useEffect(() => {
    if (!loading) {
      fetchNotes().catch((err) => {
        console.error(err);
        setError("Unable to search notes.");
      });
    }
  }, [search, selectedTag]);

  // Ask My Notes
  const handleAskAI = async (e) => {
    e.preventDefault();

    if (!aiQuestion.trim()) return;

    setAiLoading(true);
    setAiAnswer("");
    setAiSources([]);
    setAiError("");

    try {
      const response = await API.post("/ai/ask", {
        question: aiQuestion,
      });

      setAiAnswer(response.data.answer || "");
      setAiSources(response.data.sources || []);
    } catch (err) {
      console.error(err);

      setAiError(
        err.response?.data?.detail ||
          "Unable to get an AI answer. Please try again."
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleSave = async (noteData) => {
    try {
      setError("");

      if (editingNote) {
        await API.put(`/notes/${editingNote.id}`, noteData);
      } else {
        await API.post("/notes/", noteData);
      }

      setShowForm(false);
      setEditingNote(null);

      setSummary("");
      setSummaryError("");
      setSuggestedTags([]);
      setTagsError("");

      await fetchNotes();
      await fetchTags();
    } catch (err) {
      console.error(err);

      setError(
        err.response?.data?.detail || "Unable to save note."
      );
    }
  };

  const handleEdit = (note) => {
    setEditingNote(note);
    setShowForm(true);

    setSummary("");
    setSummaryError("");
    setSuggestedTags([]);
    setTagsError("");
  };

  // Generate AI Summary
  const handleGenerateSummary = async () => {
    if (!editingNote) return;

    setSummaryLoading(true);
    setSummary("");
    setSummaryError("");

    try {
      const response = await API.post(
        `/ai/notes/${editingNote.id}/summary`
      );

      setSummary(response.data.summary);
    } catch (err) {
      console.error(err);

      setSummaryError(
        err.response?.data?.detail ||
          "Unable to generate summary. Please try again."
      );
    } finally {
      setSummaryLoading(false);
    }
  };

  // Generate AI Tag Suggestions
  const handleSuggestTags = async () => {
    if (!editingNote) return;

    setTagsLoading(true);
    setSuggestedTags([]);
    setTagsError("");

    try {
      const response = await API.post(
        `/ai/notes/${editingNote.id}/suggest-tags`
      );

      setSuggestedTags(response.data.suggested_tags || []);
    } catch (err) {
      console.error(err);

      setTagsError(
        err.response?.data?.detail ||
          "Unable to suggest tags. Please try again."
      );
    } finally {
      setTagsLoading(false);
    }
  };

  const handleDelete = async (noteId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this note?"
    );

    if (!confirmDelete) return;

    try {
      await API.delete(`/notes/${noteId}`);

      await fetchNotes();
      await fetchTags();
    } catch (err) {
      console.error(err);
      setError("Unable to delete note.");
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/", { replace: true });
  };

  const openCreateForm = () => {
    setEditingNote(null);
    setSummary("");
    setSummaryError("");
    setSuggestedTags([]);
    setTagsError("");
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingNote(null);
    setSummary("");
    setSummaryError("");
    setSuggestedTags([]);
    setTagsError("");
  };

  if (loading) {
    return (
      <div className="dashboard-loading">
        Loading your notes...
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div>
          <h1>My Notes 📝</h1>
          <p>Organize your thoughts in one place.</p>
        </div>

        <div className="header-right">
          <span className="welcome-user">
            Hello, {user?.name || "User"} 👋
          </span>

          <button className="logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      <main className="dashboard-main">

        {/* ASK MY NOTES AI */}
        <section className="ask-ai-section">
          <h2>🤖 Ask My Notes</h2>
          <p>
            Ask questions about your saved notes.
            AI will search your notes and answer using their content.
          </p>

          <div className="ai-suggestions">
  <button type="button" onClick={() => setAiQuestion("Summarize my notes")}>📝 Summarize my notes</button>
  <button type="button" onClick={() => setAiQuestion("What topics am I learning?")}>📚 What am I learning?</button>
  <button type="button" onClick={() => setAiQuestion("Find my important notes")}>🔍 Find important notes</button>
</div>
          <form onSubmit={handleAskAI} className="ask-ai-form">
            <input
              type="text"
              value={aiQuestion}
              onChange={(e) => setAiQuestion(e.target.value)}
              placeholder="Ask something about your notes..."
              disabled={aiLoading}
            />

            <button
              type="submit"
              disabled={aiLoading || !aiQuestion.trim()}
            >
              {aiLoading ? "Thinking..." : "Ask AI"}
            </button>
          </form>

          {aiLoading && (
  <div className="ai-loading">
    Searching your notes and generating an answer
    <span className="loading-dots">...</span>
  </div>
)}

          {aiError && (
            <div className="error-message">
              {aiError}
            </div>
          )}

          {aiAnswer && (
  
  <div className="ai-answer">
  <div className="ai-answer-header">
    <h3>🤖 AI Answer</h3>

    <div className="ai-answer-actions">
      <button
        type="button"
        className="copy-ai-btn"
        onClick={async () => {
  await navigator.clipboard.writeText(aiAnswer);
  alert("Answer copied successfully!");
}}
      >
        📋 Copy
      </button>

      <button
        type="button"
        className="clear-ai-btn"
        onClick={() => {
          setAiAnswer("");
          setAiSources([]);
          setAiQuestion("");
          setAiError("");
        }}
      >
        Clear ✕
      </button>
    </div>
  </div>
              {aiSources.length > 0 && (
                <div className="ai-sources">
                  <h4>📚 Notes used for this answer</h4>

                  {aiSources.map((source) => (
                    <div
                      className="ai-source-item"
                      key={source.note_id}
                    >
                      <strong>{source.title}</strong>
                    
                  
                      
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* NOTES TOOLBAR */}
        <div className="dashboard-toolbar">
          <input
            type="text"
            className="search-input"
            placeholder="Search notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            className="tag-filter"
            value={selectedTag}
            onChange={(e) => setSelectedTag(e.target.value)}
          >
            <option value="">All Tags</option>

            {allTags.map((tag) => (
              <option key={tag.id} value={tag.name}>
                {tag.name}
              </option>
            ))}
          </select>

          <button className="add-note-btn" onClick={openCreateForm}>
            + Add Note
          </button>
        </div>

        {error && <div className="error-message">{error}</div>}

        <div className="notes-count">
          {notes.length} {notes.length === 1 ? "note" : "notes"}
        </div>

        {notes.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📒</div>
            <h2>No notes found</h2>
            <p>Create your first note or try another search.</p>

            <button className="add-note-btn" onClick={openCreateForm}>
              + Create Your First Note
            </button>
          </div>
        ) : (
          <div className="notes-grid">
            {notes.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                onEdit={handleEdit}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </main>

      {showForm && (
        <NoteForm
          note={editingNote}
          onSave={handleSave}
          onCancel={closeForm}
          onGenerateSummary={handleGenerateSummary}
          summary={summary}
          summaryLoading={summaryLoading}
          summaryError={summaryError}
          onSuggestTags={handleSuggestTags}
          suggestedTags={suggestedTags}
          tagsLoading={tagsLoading}
          tagsError={tagsError}
        />
      )}
    </div>
  );
}

export default Dashboard;
