from fastapi import APIRouter, Cookie, HTTPException
from src.db import task
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from src.api.swen610_api_utils import invalid

router = APIRouter(prefix="/tasks", tags=["tasks"])

class TaskCreate(BaseModel):
    title: str
    description: Optional[str] = None
    list_id: int
    created_by: str
    assigned_to: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    due_date: Optional[str] = None

class TaskUpdate(BaseModel):
    title: str
    description: Optional[str] = None
    list_id: Optional[int] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    assigned_to: Optional[str] = None
    due_date: Optional[str] = None
    tags: Optional[List[int]] = None


# --- Tasks ---
@router.get("")
def get_tasks(session : str = Cookie()):
    try:
        user = task.get_user_from_session(session)
        if user is None:
            raise invalid
        rows = task.get_all_visible_tasks(user)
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
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{task_id}")
def get_task_by_id(task_id: int, session: str = Cookie()):
    try:
        user = task.get_user_from_session(session)
        if user is None:
            raise invalid
        t = task.get_task(task_id)
        if t is None:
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


@router.post("")
def create_task_endpoint(task_data: TaskCreate, session: str = Cookie()):
    try:
        # Verify user has permission to create
        user = task.get_user_from_session(session)
        if user is None:
            raise invalid
        
        # Parse due_date if provided
        due_date = None
        if task_data.due_date:
            try:
                due_date = datetime.fromisoformat(task_data.due_date.replace('Z', '+00:00'))
            except:
                raise HTTPException(status_code=400, detail="Invalid due_date format")
        
        # Call create_task with correct positional argument order
        # Signature: create_task(created_by, title, list_id, description=None, priority=None, status=None, ...)
        task_id = task.create_task(
            created_by=task_data.created_by,  # 1st positional arg
            title=task_data.title,            # 2nd positional arg
            list_id=task_data.list_id,        # 3rd positional arg
            description=task_data.description,
            priority=task_data.priority,
            status=task_data.status,
            assigned_to=task_data.assigned_to,
            due_date=due_date
        )
        return {"id": task_id, "status": "created"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/{task_id}")
def update_task_endpoint(task_id: int, task_data: TaskUpdate, session: str = Cookie()):
    try:
        # Verify user has permission to edit
        user = task.get_user_from_session(session)
        if user is None:
            raise invalid
        
        # Parse due_date if provided
        due_date = None
        if task_data.due_date:
            try:
                due_date = datetime.fromisoformat(task_data.due_date.replace('Z', '+00:00'))
            except:
                raise HTTPException(status_code=400, detail="Invalid due_date format")
        
        # Update the task
        task.update_task(
            task_id=task_id,
            title=task_data.title,
            description=task_data.description,
            list_id=task_data.list_id,
            priority=task_data.priority,
            status=task_data.status,
            assigned_to=task_data.assigned_to,
            due_date=due_date,
            tags=task_data.tags
        )
        
        return {"id": task_id, "status": "updated"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    

@router.get("/bylist/{tasklist_id}")
def get_task_by_list(tasklist_id : int, session : str = Cookie()):
    try:
        user = task.get_user_from_session(session)
        if user is None:
            raise invalid
        
        tasks = task.get_tasks_in_list(tasklist_id)

        return [
            {   
                "id" : row[0],
                "title" : row[1],
                "description" : row[2],
                "list_id" : row[3],
                "status" : row[4],
                "assigned_to" : row[5],
                "created_by" : row[6],
                "created_at" : row[7],
                "priority" : row[8],
                "due_date" : row[9]
            }
            for row in tasks
        ]


    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
