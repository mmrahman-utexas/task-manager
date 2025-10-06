from pydantic import BaseModel
import argon2
import datetime
from src.db import task

class User(BaseModel):
    """Base model of a user"""
    username : str
    password_hash : str
    email : str = None
    created_at : datetime.date = datetime.date.today()
    role : str = 'user'
    suspended : bool = False
    suspend_expire : datetime.datetime = None

    def create_user(self):
        """Create a new user from User object"""
        task.create_user(
            username = self.username,
            password_hash = self.password_hash,
            email = self.email,
            created_at = self.created_at,
            role = self.role,
            suspended = self.suspended,
            suspend_expire = self.suspend_expire
        )

