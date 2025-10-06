import unittest
from tests.test_utils import *
from src.db.task import * 
import argon2
import datetime

ph = argon2.PasswordHasher()

class TestTask(unittest.TestCase):

    def setUp(self):
        rebuild_tables()

    
    def tearDown(self):
        drop_sql = \
        'DROP TABLE IF EXISTS groups,lists,profiles,rosters,stats,tags,'\
        'tasks,tagging,users,sessions CASCADE;'\
        'DROP TYPE IF EXISTS status,role,priority;'
        exec_commit(drop_sql)
    
    
    def test_create_user(self):
        """Create new users"""
        create_user('John Doe','password1')
        result = exec_get_all('SELECT username,password_hash,email,role,suspended,'\
                              'suspend_expire FROM users') # omitting created_at from results
        self.assertEqual([('John Doe','password1',None,'user',False,None)],result,"Create a new user")


        create_user(
            username = 'Jane Doe',
            password_hash = 'password2',
            email = 'jad1111@rit.edu',
            created_at = datetime.date(2025,1,1),
            role = 'admin',
            suspended = True,
            suspend_expire = datetime.datetime(2026,6,15,12,0,0)
        )
        result = exec_get_all('SELECT * FROM users WHERE username = \'Jane Doe\'')
        self.assertEqual([('Jane Doe','password2','jad1111@rit.edu',
                           datetime.date(2025,1,1),'admin',True,
                           datetime.datetime(2026,6,15,12,0,0))],result,
                            "Create a new user with additional arguments")


