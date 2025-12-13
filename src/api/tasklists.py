from fastapi import APIRouter, HTTPException, Cookie
from src.db import task
from pydantic import BaseModel
from typing import Optional
from src.api.swen610_api_utils import invalid

router = APIRouter(prefix="/tasklists", tags=["tasklists"])


class TaskListCreate(BaseModel):
    name: str
    created_by: str
    group_id: Optional[int] = None


# --- Lists ---
@router.get("")
def get_lists(session: str = Cookie()):
    try:
        user = task.get_user_from_session(session)
        if user is None:
            raise invalid
        rows = task.get_all_visible_tasklists(user)
        # lists: (id,created_by,name,group_id)
        # Get the group name for ease of display
        for i in range(len(rows)):
            row = rows[i]
            gid = row[3]
            if gid is not None:
                row = list(row)
                row.append(task.get_group(gid)[1])
                rows[i] = tuple(row)
            else:
                row = list(row)
                row.append(None)
                rows[i] = tuple(row)
        return [
            {
                "id": r[0],
                "created_by": r[1],
                "name": r[2],
                "group_id": r[3],
                "group_name" : r[4]
            }
            for r in rows
        ]
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{list_id}")
def get_list(list_id: int, session: str = Cookie()):
    try:
        user = task.get_user_from_session(session)
        if user is None:
            raise invalid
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
def create_list(list_data: TaskListCreate, session: str = Cookie()):
    try:
        user = task.get_user_from_session(session)
        if user is None:
            raise invalid
        
        list_id = task.create_tasklist(
            name=list_data.name,
            created_by=list_data.created_by,
            group_id=list_data.group_id
        )
        return {"id": list_id, "status": "created"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))