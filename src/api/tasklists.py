from fastapi import APIRouter, HTTPException
from src.db import task
from pydantic import BaseModel
from typing import Optional

router = APIRouter(prefix="/tasklists", tags=["tasklists"])


class TaskListCreate(BaseModel):
    name: str
    created_by: str
    group_id: Optional[int] = None


# --- Lists ---
@router.get("")
def get_lists():
    try:
        rows = task.get_all_tasklists()
        # lists: (id,created_by,name,group_id)
        return [
            {
                "id": r[0],
                "created_by": r[1],
                "name": r[2],
                "group_id": r[3]
            }
            for r in rows
        ]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{list_id}")
def get_list(list_id: int):
    try:
        r = task.get_tasklist(list_id)
        if r is None:
            raise HTTPException(status_code=404, detail="List not found")
        return {
            "id": r[0],
            "created_by": r[1],
            "name": r[2],
            "group_id": r[3]
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("")
def create_list(list_data: TaskListCreate):
    try:
        list_id = task.create_tasklist(
            name=list_data.name,
            created_by=list_data.created_by,
            group_id=list_data.group_id
        )
        return {"id": list_id, "status": "created"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))