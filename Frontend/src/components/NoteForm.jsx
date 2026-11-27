import { useEffect, useState } from "react";

function NoteForm({
  note,
  onSave,
  onCancel,
  onGenerateSummary,
  summary,
  summaryLoading,
  summaryError,
  onSuggestTags,
  suggestedTags,
  tagsLoading,
  tagsError,
}) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");

  useEffect(() => {
    if (note) {
      setTitle(note.title);
      setContent(note.content || "");
      setTags(note.tags?.map((tag) => tag.name).join(", ") || "");
    } else {
      setTitle("");
      setContent("");
      setTags("");
    }
  }, [note]);

  const handleSubmit = (e) => {
    e.preventDefault();

    const tagList = tags
      .split(",")
      .map((tag) => tag.trim())
      .filter((tag) => tag !== "");

    onSave({
      title,
      content,
      tags: tagList,
    });
  };

  // Add an AI-suggested tag to the tags input
  const addSuggestedTag = (suggestedTag) => {
    const existingTags = tags
      .split(",")
      .map((tag) => tag.trim().toLowerCase())
      .filter(Boolean);

    if (!existingTags.includes(suggestedTag.toLowerCase())) {
      setTags(
        tags.trim()
          ? `${tags.trim()}, ${suggestedTag}`
          : suggestedTag
      );
    }
  };

  return (
    <div className="modal-overlay">
      <div className="note-form-modal">
        <h2>{note ? "Edit Note" : "Create New Note"}</h2>

        <form onSubmit={handleSubmit}>
          <label>Title</label>

          <input
            type="text"
            placeholder="Enter note title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <label>Content</label>

          <textarea
            placeholder="Write your note here..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows="7"
          />

          <label>Tags</label>

          <input
            type="text"
            placeholder="Example: college, work, personal"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
          />

          <small>Separate multiple tags using commas.</small>

          {/* AI TAG SUGGESTIONS */}
          {note && (
            <div style={{ marginTop: "15px", marginBottom: "15px" }}>
              <button
                type="button"
                onClick={onSuggestTags}
                disabled={tagsLoading || !content.trim()}
                style={{
                  padding: "10px 14px",
                  cursor: tagsLoading ? "wait" : "pointer",
                  borderRadius: "8px",
                  border: "none",
                  background: "#e8eaff",
                  color: "#4053c7",
                  fontWeight: "bold",
                }}
              >
                {tagsLoading
                  ? "🤖 AI is suggesting tags..."
                  : "🏷️ Suggest Tags with AI"}
              </button>

              {tagsError && (
                <p style={{ color: "red", marginTop: "10px" }}>
                  {tagsError}
                </p>
              )}

              {suggestedTags && suggestedTags.length > 0 && (
                <div style={{ marginTop: "12px" }}>
                  <strong>AI Suggested Tags:</strong>

                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "8px",
                      marginTop: "10px",
                    }}
                  >
                    {suggestedTags.map((tag, index) => (
                      <button
                        key={`${tag}-${index}`}
                        type="button"
                        onClick={() => addSuggestedTag(tag)}
                        style={{
                          padding: "7px 12px",
                          borderRadius: "20px",
                          border: "1px solid #d0d5ff",
                          background: "#f4f5ff",
                          color: "#4053c7",
                          cursor: "pointer",
                        }}
                        title="Click to add this tag"
                      >
                        + {tag}
                      </button>
                    ))}
                  </div>

                  <small style={{ display: "block", marginTop: "8px" }}>
                    Click a suggested tag to add it. Save your note to keep it.
                  </small>
                </div>
              )}
            </div>
          )}

          {/* AI SUMMARY */}
          {note && (
            <div className="ai-summary-section">
              <button
                type="button"
                className="ai-summary-btn"
                onClick={onGenerateSummary}
                disabled={summaryLoading || !content.trim()}
              >
                {summaryLoading
                  ? "🤖 AI is thinking..."
                  : "✨ Generate AI Summary"}
              </button>

              {summaryError && (
                <div className="ai-summary-error">
                  {summaryError}
                </div>
              )}

              {summary && (
                <div className="ai-summary-result">
                  <h3>✨ AI Summary</h3>
                  <p>{summary}</p>
                </div>
              )}
            </div>
          )}

          <div className="form-buttons">
            <button type="submit" className="save-btn">
              Save Note
            </button>

            <button
              type="button"
              className="cancel-btn"
              onClick={onCancel}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default NoteForm;