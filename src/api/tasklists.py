from fastapi import APIRouter, HTTPException
from src.db import task

router = APIRouter(prefix="/tasklists", tags=["tasklists"])


# --- Lists ---
@router.get("")
def get_lists():
    try:
        rows = task.get_all_tasklists()
        # lists: (id,created_by,name,group_id)
        return [
            {
                "id": l[0],
                "created_by": l[1],
                "name": l[2],
                "group_id": l[3],
            }
            for l in rows
        ]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{list_id}")
def get_list(list_id: int):
    try:
        l = task.get_tasklist(list_id)
        if not l:
            raise HTTPException(status_code=404, detail="List not found")
        return {
            "id": l[0],
            "created_by": l[1],
            "name": l[2],
            "group_id": l[3],
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))