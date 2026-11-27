
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Tag, User
from ..schemas import TagResponse
from ..auth import get_current_user

router = APIRouter(
    prefix="/tags",
    tags=["Tags"]
)


@router.get("/", response_model=list[TagResponse])
def get_tags(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    tags = db.query(Tag).filter(
        Tag.user_id == current_user.id
    ).order_by(Tag.name.asc()).all()

    return tags
