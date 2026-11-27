
import json
import numpy as np

from sqlalchemy.orm import Session

from .models import Note, NoteEmbedding
from .ai_service import generate_embedding


# Create or update embedding for one note
def save_note_embedding(db: Session, note: Note):
    text = f"Title: {note.title}\nContent: {note.content}"

    vector = generate_embedding(text)

    existing = db.query(NoteEmbedding).filter(
        NoteEmbedding.note_id == note.id
    ).first()

    if existing:
        existing.embedding = json.dumps(vector)
        existing.user_id = note.user_id
    else:
        new_embedding = NoteEmbedding(
            note_id=note.id,
            user_id=note.user_id,
            embedding=json.dumps(vector)
        )

        db.add(new_embedding)

    db.commit()


# Find relevant notes using cosine similarity
def search_similar_notes(
    db: Session,
    user_id: int,
    question: str,
    limit: int = 5
):
    question_vector = generate_embedding(question)

    note_embeddings = db.query(NoteEmbedding).filter(
        NoteEmbedding.user_id == user_id
    ).all()

    results = []

    for item in note_embeddings:
        saved_vector = json.loads(item.embedding)

        similarity = np.dot(question_vector, saved_vector) / (
            np.linalg.norm(question_vector)
            * np.linalg.norm(saved_vector)
            + 1e-10
        )

        note = db.query(Note).filter(
            Note.id == item.note_id,
            Note.user_id == user_id
        ).first()

        if note:
            results.append({
                "note": note,
                "similarity": float(similarity)
            })

    results.sort(
        key=lambda item: item["similarity"],
        reverse=True
    )

    return results[:limit]
