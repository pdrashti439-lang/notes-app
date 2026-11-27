function NoteCard({ note, onEdit, onDelete }) {
  return (
    <div className="note-card">
      <div className="note-card-top">
        <h3>{note.title}</h3>

        <div className="note-actions">
          <button
            className="edit-btn"
            onClick={() => onEdit(note)}
            title="Edit note"
          >
            ✏️
          </button>

          <button
            className="delete-btn"
            onClick={() => onDelete(note.id)}
            title="Delete note"
          >
            🗑️
          </button>
        </div>
      </div>

      <p className="note-content">
        {note.content || "No content"}
      </p>

      <div className="note-tags">
        {note.tags?.map((tag) => (
          <span className="tag" key={tag.id}>
            #{tag.name}
          </span>
        ))}
      </div>

      <div className="note-date">
        Updated: {new Date(note.updated_at).toLocaleDateString()}
      </div>
    </div>
  );
}

export default NoteCard;