from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
import requests

from ..database import get_db
from ..models import Note, NoteEmbedding, User
from ..auth import get_current_user
from ..ai_service import generate_summary, suggest_tags
from ..embedding_service import (
    save_note_embedding,
    search_similar_notes
)

router = APIRouter(
    prefix="/ai",
    tags=["AI Features"]
)


class AskNotesRequest(BaseModel):
    question: str


# =========================
# AI NOTE SUMMARY
# =========================
@router.post("/notes/{note_id}/summary")
def summarize_note(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    note = db.query(Note).filter(
        Note.id == note_id,
        Note.user_id == current_user.id
    ).first()

    if not note:
        raise HTTPException(status_code=404, detail="Note not found")

    if not (note.content or "").strip():
        raise HTTPException(status_code=400, detail="This note is empty.")

    try:
        summary = generate_summary(note.content)

        return {
            "note_id": note.id,
            "summary": summary
        }

    except requests.exceptions.RequestException:
        raise HTTPException(
            status_code=503,
            detail="AI service is unavailable. Please make sure Ollama is running."
        )


# =========================
# AI TAG SUGGESTIONS
# =========================
@router.post("/notes/{note_id}/suggest-tags")
def suggest_note_tags(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    note = db.query(Note).filter(
        Note.id == note_id,
        Note.user_id == current_user.id
    ).first()

    if not note:
        raise HTTPException(status_code=404, detail="Note not found")

    if not (note.content or "").strip():
        raise HTTPException(status_code=400, detail="This note is empty.")

    try:
        tags = suggest_tags(note.content)

        return {
            "note_id": note.id,
            "suggested_tags": tags
        }

    except requests.exceptions.RequestException:
        raise HTTPException(
            status_code=503,
            detail="AI service is unavailable. Please make sure Ollama is running."
        )


# =========================
# ASK MY NOTES - AI CHAT
# =========================
@router.post("/ask")
def ask_my_notes(
    request_data: AskNotesRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    question = request_data.question.strip()

    if not question:
        raise HTTPException(
            status_code=400,
            detail="Please enter a question."
        )

    # Get only the current user's notes
    user_notes = db.query(Note).filter(
        Note.user_id == current_user.id
    ).all()

    if not user_notes:
        return {
            "question": question,
            "answer": "You don't have any notes yet. Create some notes first!",
            "sources": []
        }

    try:

        # Generate embeddings for notes that don't have them
        for note in user_notes:

            existing_embedding = db.query(NoteEmbedding).filter(
                NoteEmbedding.note_id == note.id,
                NoteEmbedding.user_id == current_user.id
            ).first()

            if not existing_embedding:
                save_note_embedding(db, note)

        # Find relevant notes
        results = search_similar_notes(
            db=db,
            user_id=current_user.id,
            question=question,
            limit=5
        )

        if not results:
            return {
                "question": question,
                "answer": "I couldn't find relevant information in your notes.",
                "sources": []
            }

        # Build context without similarity scores
        context = ""

        for index, result in enumerate(results, start=1):

            note = result["note"]

            context += f"""
NOTE {index}
Title: {note.title}
Content:
{note.content}

--------------------
"""

        # Improved AI prompt
        prompt = f"""
You are Notes AI, an intelligent assistant that answers questions
using the user's personal notes.

STRICT RULES:

1. Answer using only the information provided in the notes.
2. Never invent facts or add information from your own knowledge.
3. If the notes contain the answer, answer directly.
4. If the notes contain partial information, explain what is available.
5. If the answer is not available, say:
   "I couldn't find that information in your notes."
6. Do not mention relevance scores, similarity scores,
   embeddings, retrieval, or technical processes.
7. Do not repeat the user's question.
8. Use simple English.
9. Use bullet points for lists.
10. Keep answers organized and easy to read.
11. For summaries, give the important points.
12. Do not unnecessarily say "According to your notes"
    in every sentence.

USER QUESTION:
{question}

NOTES:
{context}

Write the final answer now.
"""

        response = requests.post(
            "http://localhost:11434/api/generate",
            json={
                "model": "gemma3:1b",
                "prompt": prompt,
                "stream": False,
                "options": {
                    "temperature": 0.2
                }
            },
            timeout=180
        )

        response.raise_for_status()

        answer = response.json()["response"].strip()

        # Sources for the frontend
        sources = [
            {
                "note_id": result["note"].id,
                "title": result["note"].title,
                "similarity": round(result["similarity"], 3)
            }
            for result in results
        ]

        return {
            "question": question,
            "answer": answer,
            "sources": sources
        }

    except requests.exceptions.RequestException:
        raise HTTPException(
            status_code=503,
            detail="AI service is unavailable. Please make sure Ollama is running."
        )

    except Exception as e:
        print("Ask My Notes error:", str(e))

        raise HTTPException(
            status_code=500,
            detail="Something went wrong while searching your notes."
        )