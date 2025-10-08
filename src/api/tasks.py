from fastapi import APIRouter, HTTPException
from src.db import task

router = APIRouter(prefix="/tasks", tags=["tasks"])


# --- Tasks ---
@router.get("")
def get_tasks():
    try:
        rows = task.get_all_tasks()
        # tasks: (id,title,description,list_id,status,assigned_to,created_by,created_at,priority,due_date[,tags])
        def task_to_dict(t):
            # t may include tags as last element if add_tags_to_tasks appended it; handle gracefully
            base = {
                "id": t[0],
                "title": t[1],
                "description": t[2],
                "list_id": t[3],
                "status": t[4],
                "assigned_to": t[5],
                "created_by": t[6],
                "created_at": t[7].isoformat() if t[7] else None,
                "priority": t[8],
                "due_date": t[9].isoformat() if t[9] else None,
            }
            if len(t) > 10:
                base["tags"] = t[10]
            return base
        return [task_to_dict(t) for t in rows]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{task_id}")
def get_task(task_id: int):
    try:
        t = task.get_task(task_id)
        if not t:
            raise HTTPException(status_code=404, detail="Task not found")
        d = {
            "id": t[0],
            "title": t[1],
            "description": t[2],
            "list_id": t[3],
            "status": t[4],
            "assigned_to": t[5],
            "created_by": t[6],
            "created_at": t[7].isoformat() if t[7] else None,
            "priority": t[8],
            "due_date": t[9].isoformat() if t[9] else None,
        }
        if len(t) > 10:
            d["tags"] = t[10]
        return d
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))