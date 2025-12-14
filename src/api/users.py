from fastapi import APIRouter, HTTPException, Query, Cookie
from src.db import task
from src.api.swen610_api_utils import *
from fastapi.responses import JSONResponse

router = APIRouter(prefix="/users", tags=["users"])

# --- Users ---
@router.get("")
def get_users(session : str = Cookie()):
    try:
        # Only admins/moderators should be allowed access to all users
        user = task.get_user_from_session(session)
        if (not task.is_mod(user)):
            raise invalid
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
                "banned" : u[6]
            }
            for u in rows
        ]
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# --- Users ---
@router.put("/suspend/{user}")
def suspend_user(user : str, session : str = Cookie(), 
              until : datetime.datetime = Query(None), 
              unsuspend : bool = Query(False)):
    try:
        # Only admins should be allowed to suspend
        admin = task.get_user_from_session(session)
        if (not task.is_admin(admin)):
            raise invalid
        
        user = user.replace("%20"," ")
        if (unsuspend):
            task.unsuspend_user(user)
        else:
            if (until is None):
                task.suspend_user(user)
            else:
                task.suspend_user(user, until)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


class Role(BaseModel):
    role : str


# --- Users ---
@router.put("/promote/{user}")
def promote_user(user : str, payload : Role, session : str = Cookie()):
    try:
        # Only admins should be allowed to pro/demote
        admin = task.get_user_from_session(session)
        if (not task.is_admin(admin)):
            raise invalid
        
        user = user.replace("%20"," ")
        user_dat = task.get_user(user)
        if user_dat is None:
            raise HTTPException(status_code=404, detail=f"User {user} not found")
        role = payload.role
        if (role == 'admin') and (user_dat[4] or user_dat[6]): 
            # suspended or banned users shouldn't be admins
            raise HTTPException(status_code=400, detail=f"User {user} is currently suspended or banned.")
        task.update_user(user, role=role)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# --- Users ---
@router.put("/ban/{user}")
def ban_user(user : str, session : str = Cookie(), 
              unban : bool = Query(False)):
    try:
        # Only admins should be allowed to suspend
        admin = task.get_user_from_session(session)
        if (not task.is_admin(admin)):
            raise invalid
        
        user = user.replace("%20"," ")
        if (unban):
            task.unban_user(user)
        else:
            task.ban_user(user)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("")
def new_user(user : User):
    try:
        user.create_user()
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    

@router.get("/admin")
def is_admin(session : str = Cookie(alias="session")):
    user = task.get_user_from_session(session)
    if user is None:
        raise invalid
    role = task.get_user(user)[3]
    return {"role" : role}


@router.get("/login")
def login(
    username : str = Query(None),
    password : str = Query(None)
):
    try:
        if (not task.login(username, password)):
            # Error handling
            user = task.get_user(username)
            if user is None:
                # Not technically true but I assume this is slightly more secure
                raise HTTPException(status_code=401, detail="Invalid username or password")
            if user[6]: # banned
                raise HTTPException(status_code=401, detail=f"User {username} has been banned")
            if user[4]: # suspended
                raise HTTPException(status_code=401, detail=f"User {username} has been suspended until {user[5]}")
            raise HTTPException(status_code=401, detail="Invalid username or password")
        else:
            token = task.create_session(username)
            response = JSONResponse(content={"message" : "session created successfully"})
            response.set_cookie(key="session", value=token)
            return response
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    

@router.put("/logoff")
def logoff(session : str = Cookie()):
    try:
        if (not task.revoke_session(session)):
            raise HTTPException(status_code=401, detail="invalid session token")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stats")
def get_stats(session : str = Cookie()):
    try:
        user = task.get_user_from_session(session)
        if user is None:
            raise invalid
        
        return {"stats" : task.get_stats(user)}
    except HTTPException:
        raise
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
    