import unittest
from tests.test_utils import *
from src.db import task

BASE = "http://0.0.0.0:5000"

class TestTaskAPI(unittest.TestCase):
    def setUp(self):
        # Ensure DB is in a known state and seed with two users and a list/task example
        task.rebuild_tables()
        task.delete_user('admin') # Removing admin
        task.delete_tasklist(1)
        task.create_user('John Doe','password1','johndoe@rit.edu')
        task.create_user('Jane Doe','password2','janedoe@rit.edu',role='admin')
        # Create a list and a task to query
        lid = task.create_tasklist(created_by='John Doe', name='Inbox')
        self.list_id = lid
        tid = task.create_task(title='Sample', list_id=lid, created_by='John Doe',
                               description='desc', priority='med')
        self.task_id = tid

    def test_get_users(self):
        session = task.create_session('Jane Doe')
        data = get_rest_call(self, f"{BASE}/users", cookies={"session":session})
        usernames = {u['username'] for u in data}
        self.assertIn('John Doe', usernames)
        self.assertIn('Jane Doe', usernames)

    def test_get_user(self):
        user = get_rest_call(self, f"{BASE}/users/John Doe")
        self.assertEqual('John Doe', user['username'])
        # 404 for missing user
        _ = get_rest_call(self, f"{BASE}/users/No Such", expected_code=404)

    def test_get_tasklists(self):
        tasklists = get_rest_call(self, f"{BASE}/tasklists")
        self.assertTrue(any(l['id'] == self.list_id for l in tasklists))

    def test_get_list(self):
        lst = get_rest_call(self, f"{BASE}/tasklists/{self.list_id}")
        self.assertEqual(self.list_id, lst['id'])
        _ = get_rest_call(self, f"{BASE}/tasklists/999999", expected_code=404)

    def test_get_tasks(self):
        session = task.create_session('John Doe')
        tasks = get_rest_call(self, f"{BASE}/tasks", cookies={"session":session})
        self.assertTrue(any(t['id'] == self.task_id for t in tasks))
        # Optionally validate minimal fields
        the = next(t for t in tasks if t['id'] == self.task_id)
        self.assertIn('title', the)

    def test_get_task(self):
        t = get_rest_call(self, f"{BASE}/tasks/{self.task_id}")
        self.assertEqual(self.task_id, t['id'])
        _ = get_rest_call(self, f"{BASE}/tasks/999999", expected_code=404)