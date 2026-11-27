
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_

from ..database import get_db
from ..models import Note, Tag, User
from ..schemas import NoteCreate, NoteUpdate, NoteResponse
from ..auth import get_current_user

from ..embedding_service import save_note_embedding

router = APIRouter(
    prefix="/notes",
    tags=["Notes"]
)


# Find an existing tag or create a new one
def get_or_create_tag(name: str, user_id: int, db: Session):
    name = name.strip()

    if not name:
        return None

    tag = db.query(Tag).filter(
        Tag.user_id == user_id,
        Tag.name.ilike(name)
    ).first()

    if not tag:
        tag = Tag(name=name, user_id=user_id)
        db.add(tag)
        db.flush()

    return tag


# CREATE NOTE
@router.post("/", response_model=NoteResponse)
def create_note(
    note_data: NoteCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    new_note = Note(
        title=note_data.title,
        content=note_data.content,
        user_id=current_user.id
    )

    db.add(new_note)

    for name in set(note_data.tags):
        tag = get_or_create_tag(name, current_user.id, db)
        if tag and tag not in new_note.tags:
            new_note.tags.append(tag)

    db.commit()
    db.refresh(new_note)

    # Automatically create AI embedding
    try:
        save_note_embedding(db, new_note)
    except Exception as e:
        print("Embedding creation failed:", e)
        db.rollback()

    return new_note


# VIEW ALL OWN NOTES, SEARCH AND FILTER
@router.get("/", response_model=list[NoteResponse])
def get_notes(
    search: str | None = Query(default=None),
    tag: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Note).filter(
        Note.user_id == current_user.id
    )

    if search:
        search_text = f"%{search}%"
        query = query.filter(
            or_(
                Note.title.ilike(search_text),
                Note.content.ilike(search_text)
            )
        )

    if tag:
        query = query.join(Note.tags).filter(
            Tag.user_id == current_user.id,
            Tag.name.ilike(tag)
        )

    return query.distinct().order_by(
        Note.updated_at.desc()
    ).all()


# VIEW ONE NOTE
@router.get("/{note_id}", response_model=NoteResponse)
def get_note(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    note = db.query(Note).filter(
        Note.id == note_id,
        Note.user_id == current_user.id
    ).first()

    if not note:
        raise HTTPException(
            status_code=404,
            detail="Note not found"
        )

    return note


# UPDATE NOTE
@router.put("/{note_id}", response_model=NoteResponse)
def update_note(
    note_id: int,
    note_data: NoteUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    note = db.query(Note).filter(
        Note.id == note_id,
        Note.user_id == current_user.id
    ).first()

    if not note:
        raise HTTPException(
            status_code=404,
            detail="Note not found"
        )

    if note_data.title is not None:
        note.title = note_data.title

    if note_data.content is not None:
        note.content = note_data.content

    if note_data.tags is not None:
        note.tags = []

        for name in set(note_data.tags):
            tag = get_or_create_tag(name, current_user.id, db)
            if tag:
                note.tags.append(tag)

    db.commit()
    db.refresh(note)

    # Automatically update AI embedding
    try:
        save_note_embedding(db, note)
    except Exception as e:
        print("Embedding update failed:", e)
        db.rollback()

    return note


# DELETE NOTE
@router.delete("/{note_id}")
def delete_note(
    note_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    note = db.query(Note).filter(
        Note.id == note_id,
        Note.user_id == current_user.id
    ).first()

    if not note:
        raise HTTPException(
            status_code=404,
            detail="Note not found"
        )

    db.delete(note)
    db.commit()

    return {"message": "Note deleted successfully"}
