from fastapi import APIRouter, HTTPException, Query, Cookie
from src.db import task
from src.api.swen610_api_utils import *

router = APIRouter(prefix="/groups", tags=["groups"])

# --- Groups ---
@router.get("")
def get_groups(session : str = Cookie()):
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


# --- Check manager/admin status ---
@router.get("/{group_id}")
def check_position(group_id : int, session : str = Cookie()):
    try:
        user = task.get_user_from_session(session)
        if user is None:
            raise invalid
        result = task.is_mod(user) or task.is_manager(user, group_id)
        return {"is_manager" : result}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


class GroupRequest(BaseModel):
    name : str
    members : list


# --- Create group ---
@router.post("")
def create_group(payload : GroupRequest, session : str = Cookie()):
    try:
        name = payload.name
        members = payload.members 
        user = task.get_user_from_session(session)
        if user is None:
            raise invalid   
        
        cleared_members = []
        invalid_members = []
        for member in members:
            if task.get_user(member) != None:
                cleared_members.append(member)
            else:
                invalid_members.append(member)
        group = task.create_group(name, members=cleared_members)
        task.add_manager(group,user)
        return {"id" : group, "invalid_members" : invalid_members}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    

class List(BaseModel):
    list : list


# --- Add list(s) to group ---
@router.put("/{group_id}")
def add_lists(group_id : int, payload : List, session : str = Cookie()):
    try:
        lists = payload.list
        user = task.get_user_from_session(session)
        if user is None:
            raise invalid   
        for payload in lists:
            task.update_tasklist(payload, group_id = group_id)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    

@router.delete("/{group_id}")
def delete_group(group_id : int, session : str = Cookie()):
    try:
        user = task.get_user_from_session(session)
        if user is None:
            raise invalid   
        if (task.is_admin(user) or task.is_manager(user, group_id)):
            task.delete_group(group_id)
        else:
            raise invalid
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    

@router.delete("/leave/{group_id}")
def leave_group(group_id : int, session : str = Cookie()):
    try:
        user = task.get_user_from_session(session)
        if user is None:
            raise invalid   
        if not task.is_manager(user, group_id):
            task.remove_members(group_id, [user])
        else:
            raise HTTPException(status_code=400, detail="Cannot leave a group you manage")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    

@router.post("/{group_id}")
def add_members(group_id : int, payload : List, session : str = Cookie()):
    try:
        members = payload.list
        user = task.get_user_from_session(session)
        if user is None:
            raise invalid   
        
        cleared_members = []
        invalid_members = []
        for member in members:
            if task.get_user(member) != None:
                cleared_members.append(member)
            else:
                invalid_members.append(member)
        if (task.is_admin(user) or task.is_manager(user, group_id)):
            task.add_members(group_id, cleared_members)
        else:
            raise invalid
        return {"invalid_members" : invalid_members}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))