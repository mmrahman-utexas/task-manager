from fastapi import APIRouter, HTTPException
from src.db import task

router = APIRouter(prefix="/users", tags=["users"])


# --- Users ---
@router.get("")
def get_users():
    try:
        rows = task.get_all_users()
        # rows: [(username,email,created_at,role,suspended,suspend_expire), ...]
        return [
            {
                "username": u[0],
                "email": u[1],
                "created_at": u[2].isoformat() if u[2] else None,
                "role": u[3],
                "suspended": u[4],
                "suspend_expire": u[5].isoformat() if u[5] else None,
            }
            for u in rows
        ]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{username}")
def get_user(username: str):
    try:
        u = task.get_user(username)
        if not u:
            raise HTTPException(status_code=404, detail="User not found")
        return {
            "username": u[0],
            "email": u[1],
            "created_at": u[2].isoformat() if u[2] else None,
            "role": u[3],
            "suspended": u[4],
            "suspend_expire": u[5].isoformat() if u[5] else None,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))