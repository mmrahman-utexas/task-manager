from fastapi import APIRouter, HTTPException, Query, Cookie
from src.db import task
from src.api.swen610_api_utils import *
from fastapi.responses import JSONResponse
from typing import Optional

router = APIRouter(prefix="/groups", tags=["groups"])

# --- Users ---
@router.get("")
def get_users(session : str = Cookie()):
    try:
        user = task.get_user_from_session(session)
        if user is None:
            raise invalid   
        rows = task.get_all_visible_groups(user)
        # rows: [(group_id,group_name,# done,# not done,[managers],[users]),...]
        return [
            {
                "id": u[0],
                "name": u[1],
                "complete": u[2],
                "incomplete": u[3],
                "managers": u[4],
                "users": u[5]
            }
            for u in rows
        ]
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


