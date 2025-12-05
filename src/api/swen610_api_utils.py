from fastapi import HTTPException
from pydantic import BaseModel
import argon2
import datetime
from src.db import task

ph = argon2.PasswordHasher() # Default settings

invalid = HTTPException(status_code=401,detail="Invalid credentials")

class User(BaseModel):
    """Base model of a user"""
    username : str
    password : str
    email : str = None
    created_at : datetime.date = None
    role : str = None
    suspended : bool = False
    suspend_expire : datetime.datetime = None

    def create_user(self):
        """Create a new user from User object"""
        password_hash = ph.hash(self.password)
        task.create_user(
            username = self.username,
            password_hash = password_hash,
            email = self.email,
            created_at = self.created_at,
            role = self.role,
            suspended = self.suspended,
            suspend_expire = self.suspend_expire
        )


class Task(BaseModel):
    """Base model of a task"""
    id : int = None
    title : str
    list_id : int
    created_by : str
    description : str = None
    status : str = None
    assigned_to : str = None
    created_at : datetime.datetime = None
    priority : str = None
    due_date : datetime.datetime = None
    tags : list = None

    def create_task(self):
        """Create a new task from Task object"""
        task.create_task(
            created_by = self.created_by,
            title = self.title,
            list_id = self.list_id,
            description = self.description,
            priority = self.priority,
            status = self.status,
            created_at = self.created_at,
            due_date = self.due_date,
            assigned_to = self.assigned_to,
            id = self.id,
            tags = self.tags
        )


class TaskList(BaseModel):
    """Base model of a task list"""
    id : int = None
    created_by : str
    name : str
    group_id : int = None

    def create_tasklist(self):
        """Create a new task list from TaskList object"""
        task.create_tasklist(
            created_by = self.created_by,
            name = self.name,
            group_id = self.group_id,
            id = self.id
        )


class Group(BaseModel):
    """Base model of a user group"""
    id : int = None
    name : str
    members : list = []

    def create_group(self):
        """Create a new user group from Group object"""
        task.create_group(
            name = self.name,
            id = self.id,
            members = self.members
        )


class Tag(BaseModel):
    """Base model of a tag"""
    id : int = None
    name : str
    color : str = None

    def create_tag(self):
        """Create a new tag from Tag object"""
        task.create_tag(
            name = self.name,
            color = self.color,
            id = self.id
        )