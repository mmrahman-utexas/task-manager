from fastapi import APIRouter, HTTPException, Cookie
from src.db import task
from pydantic import BaseModel
from typing import Optional
from src.api.swen610_api_utils import invalid

router = APIRouter(prefix="/tags", tags=["tags"])


class TagCreate(BaseModel):
    name: str
    color: Optional[str] = None


# --- Tags ---
@router.get("")
def get_tags(session: str = Cookie()):
    try:
        user = task.get_user_from_session(session)
        if user is None:
            raise invalid
        rows = task.get_all_tags()
        # tags: (id,name,color)
        return [
            {
                "id": r[0],
                "name": r[1],
                "color": r[2]
            }
            for r in rows
        ]
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{tag_id}")
def get_tag(tag_id: int, session: str = Cookie()):
    try:
        user = task.get_user_from_session(session)
        if user is None:
            raise invalid
        r = task.get_tag(tag_id)
        if r is None:
            raise HTTPException(status_code=404, detail="Tag not found")
        return {
            "id": r[0],
            "name": r[1],
            "color": r[2]
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("")
def create_tag(tag_data: TagCreate, session: str = Cookie()):
    try:
        user = task.get_user_from_session(session)
        if user is None:
            raise invalid
        
        tag_id = task.create_tag(
            name=tag_data.name,
            color=tag_data.color
        )
        return {"id": tag_id, "status": "created"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{tag_id}")
def delete_tag(tag_id: int, session: str = Cookie()):
    """Delete a tag and remove it from all tasks"""
    try:
        user = task.get_user_from_session(session)
        if user is None:
            raise invalid
        
        # Check if tag exists
        existing_tag = task.get_tag(tag_id)
        if existing_tag is None:
            raise HTTPException(status_code=404, detail="Tag not found")
        
        # Delete the tag (this also removes it from all tasks)
        task.delete_tag(tag_id)
        
        return {"id": tag_id, "status": "deleted"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))