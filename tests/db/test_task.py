import unittest
from tests.test_utils import *
from src.db.task import * 
import argon2
import datetime

ph = argon2.PasswordHasher()

class TestTask(unittest.TestCase):

    def setUp(self):
        rebuild_tables()
        # This lets us use 'John Doe' and 'Jane Doe' as users for any test
        # We can populate sample data later
        create_user('John Doe','password1')
        create_user('Jane Doe','password2')

    
    def tearDown(self):
        drop_sql = \
        'DROP TABLE IF EXISTS groups,lists,profiles,rosters,stats,tags,'\
        'tasks,tagging,users,sessions CASCADE;'\
        'DROP TYPE IF EXISTS status,role,priority;'
        exec_commit(drop_sql)
    

    #region testing users
    def test_create_user(self):
        """Create new users"""
        rebuild_tables()

        create_user('John Doe','password1')
        result = exec_get_all('SELECT username,password_hash,email,role,suspended,'\
                              'suspend_expire FROM users') # omitting created_at from results
        self.assertEqual([('John Doe','password1',None,'user',False,None)],result,"create a new user")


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
                            "create a new user with additional arguments")
        
    #endregion

    #region testing tasks
    def test_create_task(self):
        """Create new tasks"""
        create_task('John Doe','Task1')
    
    #endregion

    #region testing tasklists
    def test_create_tasklist(self):
        """Create task lists"""
        lid = create_tasklist('John Doe','List A')
        self.assertEqual(type(lid), int, "returning list id")

        result = exec_get_all('SELECT * FROM lists')
        self.assertEqual([(lid,'John Doe','List A',None)],result,"create a new task list")


