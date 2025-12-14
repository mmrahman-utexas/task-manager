from fastapi import APIRouter, Cookie, HTTPException
from typing import Optional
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


# --- IMPORTANT: Specific routes MUST come BEFORE parameterized routes ---

# GET /tasks/assignable-users (MOVED UP - must be before /tasks/{task_id})
@router.get("/assignable-users")
def get_assignable_users(session: Optional[str] = Cookie(None)):
    """Get list of users that the current user can assign tasks to"""
    try:
        if session is None:
            raise invalid
            
        user = task.get_user_from_session(session)
        if user is None:
            raise invalid
        
        users = task.get_users_assignable_by(user)
        return [
            {
                "username": u[0],
                "email": u[1]
            }
            for u in users
        ]
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# GET /tasks/bylist/{tasklist_id} (Keep this before /tasks/{task_id} too)
@router.get("/bylist/{tasklist_id}")
def get_task_by_list(tasklist_id: int, session: str = Cookie()):
    try:
        user = task.get_user_from_session(session)
        if user is None:
            raise invalid
        
        tasks = task.get_tasks_in_list(tasklist_id)

        return [
            {   
                "id": row[0],
                "title": row[1],
                "description": row[2],
                "list_id": row[3],
                "status": row[4],
                "assigned_to": row[5],
                "created_by": row[6],
                "created_at": row[7],
                "priority": row[8],
                "due_date": row[9]
            }
            for row in tasks
        ]
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# --- Now the general/parameterized routes ---

# GET /tasks (Get all tasks)
@router.get("")
def get_tasks(session: str = Cookie()):
    try:
        user = task.get_user_from_session(session)
        if user is None:
            raise invalid
        rows = task.get_all_visible_tasks(user)
        
        def task_to_dict(t):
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


# GET /tasks/{task_id} (Get single task - MOVED DOWN)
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


# POST /tasks (Create task)
@router.post("")
def create_task_endpoint(task_data: TaskCreate, session: str = Cookie()):
    try:
        user = task.get_user_from_session(session)
        if user is None:
            raise invalid
        
        if task_data.assigned_to and task_data.assigned_to != user:
            if not task.can_assign_to(user, task_data.assigned_to):
                raise HTTPException(
                    status_code=403, 
                    detail=f"You don't have permission to assign tasks to {task_data.assigned_to}. "
                           "Only group managers can assign tasks to their group members."
                )
        
        due_date = None
        if task_data.due_date:
            try:
                due_date = datetime.fromisoformat(task_data.due_date.replace('Z', '+00:00'))
            except:
                raise HTTPException(status_code=400, detail="Invalid due_date format")
        
        task_id = task.create_task(
            created_by=task_data.created_by,
            title=task_data.title,
            list_id=task_data.list_id,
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


# PUT /tasks/{task_id} (Update task)
@router.put("/{task_id}")
def update_task_endpoint(task_id: int, task_data: TaskUpdate, session: str = Cookie()):
    try:
        user = task.get_user_from_session(session)
        if user is None:
            raise invalid
        
        if not task.can_manage_task(user, task_id):
            raise HTTPException(
                status_code=403,
                detail="You don't have permission to edit this task. "
                       "Only the task creator, group managers, or admins can edit tasks."
            )
        
        if task_data.assigned_to:
            if not task.can_assign_to(user, task_data.assigned_to):
                raise HTTPException(
                    status_code=403,
                    detail=f"You don't have permission to assign tasks to {task_data.assigned_to}. "
                           "Only group managers can assign tasks to their group members."
                )
        
        due_date = None
        if task_data.due_date:
            try:
                due_date = datetime.fromisoformat(task_data.due_date.replace('Z', '+00:00'))
            except:
                raise HTTPException(status_code=400, detail="Invalid due_date format")
        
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
