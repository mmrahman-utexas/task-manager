import unittest
from tests.test_utils import *
from src.db.task import * 
import datetime

class TestTask(unittest.TestCase):

    ###########################################################################
    #region unittest bookends
    ###########################################################################
    def setUp(self):
        """Rebuild tables and populate sample data"""
        rebuild_tables()
        delete_user('admin') # Removing admin
        delete_tasklist(1)
        # This lets us use 'John Doe' and 'Jane Doe' as users for any test
        # We can populate with sample data later
        create_user('John Doe','password1', 'johndoe@rit.edu')
        create_user('Jane Doe','password2', 'janedoe@rit.edu')

    
    def tearDown(self):
        """Drop tables and types"""
        drop_sql = \
        'DROP TABLE IF EXISTS groups,lists,profiles,rosters,stats,tags,'\
        'tasks,tagging,users,sessions CASCADE;\n'\
        'DROP TYPE IF EXISTS status,role,priority;'
        exec_commit(drop_sql)

    ###########################################################################
    #endregion
    ###########################################################################

    ###########################################################################
    #region testing users
    ###########################################################################
    def test_create_user(self):
        """Create new users"""
        rebuild_tables()
        delete_user('admin') # Removing admin
        delete_tasklist(1)

        create_user('John Doe','password1', 'johndoe@rit.edu')
        result = exec_get_all('SELECT username,password_hash,email,role,suspended,'\
                              'suspend_expire FROM users') # omitting created_at from results
        self.assertEqual([('John Doe','password1', 'johndoe@rit.edu','user',False,None)],result,"create a new user")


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
                           datetime.datetime(2026,6,15,12,0,0),False)],result,
                            "create a new user with additional arguments")
        

    def test_get_users(self):
        """Get users"""
        result = get_all_users()
        self.assertEqual(2,len(result),"get all users")

        create_user('Jack','password3','jack@rit.edu',created_at=datetime.date(2025,1,1))
        result = get_user('Jack')
        self.assertEqual(('Jack','jack@rit.edu',datetime.date(2025,1,1),'user',False,None,False),result,
                         "get a single user")
        

    def test_update_user(self):
        """Update a user"""
        update_user(
            username = 'Jane Doe',
            email = 'jad1111@rit.edu',
            created_at = datetime.date(2025,1,1),
            role = 'admin',
            suspended = True,
            suspend_expire = datetime.datetime(2026,6,15,12,0,0)
        )
        result = exec_get_all('SELECT * FROM users WHERE username = \'Jane Doe\'')
        self.assertEqual([('Jane Doe','password2','jad1111@rit.edu',
                           datetime.date(2025,1,1),'admin',True,
                           datetime.datetime(2026,6,15,12,0,0),False)],result,
                            "update a user with arguments")
        
        update_user(
            username = 'Jane Doe',
            email = 'daj2222@rit.edu'
        )
        result = exec_get_all('SELECT * FROM users WHERE username = \'Jane Doe\'')
        self.assertEqual([('Jane Doe','password2','daj2222@rit.edu',
                           datetime.date(2025,1,1),'admin',True,
                           datetime.datetime(2026,6,15,12,0,0),False)],result,
                            "update a user with a subset of arguments")
        

    def test_suspend_and_ban(self):
        """(Un)suspend and (un)ban users"""
        result_suspend,result_time = exec_get_one('SELECT suspended,suspend_expire FROM users WHERE username = \'John Doe\'')
        self.assertFalse(result_suspend)
        self.assertIsNone(result_time)

        suspend_user('John Doe')
        result_suspend,result_time = exec_get_one('SELECT suspended,suspend_expire FROM users WHERE username = \'John Doe\'')
        self.assertTrue(result_suspend)
        self.assertIsNotNone(result_time)
        
        unsuspend_user('John Doe')
        result_suspend,result_time = exec_get_one('SELECT suspended,suspend_expire FROM users WHERE username = \'John Doe\'')
        self.assertFalse(result_suspend)
        self.assertIsNone(result_time)


        result, = exec_get_one('SELECT banned FROM users WHERE username = \'John Doe\'')
        self.assertFalse(result)

        ban_user('John Doe')
        result, = exec_get_one('SELECT banned FROM users WHERE username = \'John Doe\'')
        self.assertTrue(result)
        
        unban_user('John Doe')
        result, = exec_get_one('SELECT banned FROM users WHERE username = \'John Doe\'')
        self.assertFalse(result)
        

    def test_delete_user(self):
        """Delete a user"""
        delete_user('John Doe')
        result, = exec_get_one('SELECT COUNT(*) FROM users')
        self.assertEqual(1,result,"delete a user from the database")

        # Delete user when there is associated data
        lid = create_tasklist('Jane Doe','Jane\'s task list')
        gid = create_group('Jane\'s group')
        tid = create_task('Jane Doe', 'Jane\'s task', lid)
        tagid = create_tag('Jane\'s tag')
        add_members(gid, ['Jane Doe'])
        add_tag(tid,tagid)
        delete_user('Jane Doe')

        result, = exec_get_one('SELECT COUNT(*) FROM users')
        self.assertEqual(0,result,"delete last user from the database")

        result = exec_get_all('SELECT id,created_by FROM lists')
        self.assertEqual([(lid,None)], result, "remove user from lists")

        result = exec_get_all('SELECT id,created_by FROM tasks')
        self.assertEqual([(tid,None)], result, "remove user from tasks")

        result = exec_get_all('SELECT * FROM rosters')
        self.assertEqual([], result, "remove user from rosters")
        
        result, = exec_get_one('SELECT COUNT(*) FROM tags')
        self.assertEqual(1,result,"don\'t delete from tags")

        result, = exec_get_one('SELECT COUNT(*) FROM tagging')
        self.assertEqual(1,result,"don\t delete from tagging")

    ###########################################################################
    #endregion
    ###########################################################################

    ###########################################################################
    #region testing tasks
    ###########################################################################
    def test_create_task(self):
        """Create new tasks"""
        lid = create_tasklist('John Doe','List A')
        tid = create_task('John Doe','Task1',lid)
        self.assertEqual(type(tid),int,"returning task id")

        result = exec_get_all('SELECT id,title,description,list_id,status,'\
                              'assigned_to,created_by,priority,due_date FROM tasks'
                             ) # omitting created_at from results
        self.assertEqual([(
            tid,'Task1',None,lid,'pending',None,'John Doe',None,None
        )], result, "create a new task")


        tid = create_task('Jane Doe','Task2',lid,'This is a task description','med',
                          'in progress',datetime.datetime(2025,1,1,12,0,0),
                          datetime.datetime(2025,7,1,12,30,0),'John Doe',5)
        result = exec_get_all('SELECT * FROM tasks WHERE id = 5')
        self.assertEqual([(5,'Task2','This is a task description',lid,
                           'in progress','John Doe','Jane Doe',
                           datetime.datetime(2025,1,1,12,0,0),'med',
                           datetime.datetime(2025,7,1,12,30,0))], result,
                           "create a new task with additional arguments")
        

        tags = [
            create_tag('homework'),
            create_tag('projects'),
            create_tag('personal')
        ]
        tid = create_task('John Doe','Task3',lid,tags = tags)
        result = exec_get_all('SELECT * FROM tagging')
        self.assertEqual([(tid,tags[0]),(tid,tags[1]),(tid,tags[2])], result, "adding tags to task")


    def test_get_tasks(self):
        """Get tasks"""
        lid = create_tasklist('John Doe', 'List A')
        tids = [
            create_task('Jane Doe', 'Task 1', lid),
            create_task('Jane Doe', 'Task 2', lid),
            create_task('Jane Doe', 'Task 3', lid)
        ]

        result = get_all_tasks()
        self.assertEqual(len(result),3,"get all tasks")

        result = list(get_task(tids[0])) # Casting to a list so I don't have to write out 10 different columns
        self.assertEqual([tids[0],'Task 1'],result[:2],"get a specific task")

        lid2 = create_tasklist('Jane Doe', 'List B')
        tid = create_task('John Doe','Task 4', lid2)
        result = get_tasks_in_list(lid)
        self.assertEqual(len(result),3,"get multiple tasks in a list")
        result = get_tasks_in_list(lid2)
        self.assertEqual(len(result),1,"get tasks in a different list")

        tags = [
            create_tag('homework'),
            create_tag('projects'),
            create_tag('personal')
        ]
        tid = create_task('John Doe','Task 4',lid,tags = tags)
        result = get_task(tid)
        self.assertEqual((tid,tags),(result[0],result[10]),"get a task with tags")


    def test_update_tasks(self):
        """Update tasks"""
        lid = create_tasklist('John Doe','List A')
        tid = create_task('John Doe','Task 1',lid)
        lid = create_tasklist('Jane Doe','List B')
        update_task(
            task_id = tid,
            title = 'Task 2',
            list_id = lid,
            description = 'This is a task description',
            priority = 'med',
            status = 'in progress',
            created_at = datetime.datetime(2025,1,1,12,0,0),
            due_date = datetime.datetime(2025,7,1,12,30,0),
            assigned_to = 'John Doe',
            created_by = 'Jane Doe'
        )
        result = get_task(tid)
        self.assertEqual((tid,'Task 2','This is a task description',lid,
                          'in progress','John Doe','Jane Doe',
                          datetime.datetime(2025,1,1,12,0,0),'med',
                          datetime.datetime(2025,7,1,12,30,0),[]), result,
                          "update a task with arguments")
        
        tid = create_task('Jane Doe','Task 3',lid,tags=[create_tag('inbox')])
        tags = [
            create_tag('homework'),
            create_tag('projects'),
            create_tag('personal')
        ]
        update_task(tid,tags = tags)
        result, = exec_get_one(f'SELECT COUNT(*) FROM tagging WHERE task_id = {tid}')
        self.assertEqual(result,3,"update tags via update")


    def test_delete_tasks(self):
        """Delete tasks"""
        lid = create_tasklist('John Doe','List A')
        tags = [
            create_tag('homework'),
            create_tag('projects'),
            create_tag('personal')
        ]
        tids = [
            create_task('Jane Doe', 'Task 1', lid, tags=tags, assigned_to='John Doe'),
            create_task('Jane Doe', 'Task 2', lid),
            create_task('Jane Doe', 'Task 3', lid)
        ]
        delete_task(tids[0])

        result, = exec_get_one('SELECT COUNT(*) FROM tasks')
        self.assertEqual(result,2,"delete a task from tasks")

        result, = exec_get_one('SELECT COUNT(*) FROM users')
        self.assertEqual(result,2,"don\'t delete from users")

        result, = exec_get_one('SELECT COUNT(*) FROM lists')
        self.assertEqual(result,1,"don\'t delete from lists")

        result, = exec_get_one('SELECT COUNT(*) FROM tagging')
        self.assertEqual(result,0,"delete a task from tagging")

        result, = exec_get_one('SELECT COUNT(*) FROM tags')
        self.assertEqual(result,3,"don\'t delete from tags")
        
    ###########################################################################
    #endregion
    ###########################################################################

    ###########################################################################
    #region testing tasklists
    ###########################################################################
    def test_create_tasklist(self):
        """Create task lists"""
        lid = create_tasklist('John Doe','List A')
        self.assertEqual(type(lid), int, "returning list id")

        result = exec_get_all('SELECT * FROM lists')
        self.assertEqual([(lid,'John Doe','List A',None)],result,"create a new task list")


    def test_get_tasklists(self):
        """Get task lists"""
        lids = [
            create_tasklist('John Doe','List A'),
            create_tasklist('Jane Doe','List B'),
            create_tasklist('Jane Doe','List C')
        ]
        result = get_all_tasklists()
        self.assertEqual(3,len(result),"get all task lists")

        result = get_tasklist(lids[0])
        self.assertEqual((lids[0],'John Doe','List A',None),result,"get a specific task list")


    def test_update_tasklists(self):
        """Update task lists"""
        lid = create_tasklist('John Doe','List A')
        gid = create_group('SWEN-610')
        update_tasklist(
            list_id = lid,
            created_by = 'Jane Doe',
            name = 'List B',
            group_id = gid
        )
        result = exec_get_one('SELECT * FROM lists')
        self.assertEqual((lid,'Jane Doe','List B',gid),result,"update a task list")


    def test_delete_tasklists(self):
        """Delete task lists"""
        gid = create_group('SWEN-610')
        lid1 = create_tasklist('John Doe','List A',group_id = gid)
        lid2 = create_tasklist('Jane Doe','List B')
        tags = [
            create_tag('homework'),
            create_tag('projects'),
            create_tag('personal')
        ]
        tids = [
            create_task('Jane Doe', 'Task 1', lid1, tags=tags, assigned_to='John Doe'),
            create_task('Jane Doe', 'Task 2', lid1),
            create_task('Jane Doe', 'Task 3', lid2, tags=tags)
        ]
        delete_tasklist(lid1)

        result, = exec_get_one('SELECT COUNT(*) FROM lists')
        self.assertEqual(result,1,"delete from lists")

        result, = exec_get_one('SELECT COUNT(*) FROM users')
        self.assertEqual(result,2,"don\'t delete from users")

        result, = exec_get_one('SELECT COUNT(*) FROM tasks')
        self.assertEqual(result,1,"delete from lists")

        result, = exec_get_one('SELECT COUNT(*) FROM tagging')
        self.assertEqual(result,3,"delete from tagging")

        result, = exec_get_one('SELECT COUNT(*) FROM tags')
        self.assertEqual(result,3,"don\'t delete from tags")

        result, = exec_get_one('SELECT COUNT(*) FROM groups')
        self.assertEqual(result,1,"don\'t delete from groups")

    ###########################################################################
    #endregion
    ###########################################################################

    ###########################################################################
    #region testing groups
    ###########################################################################
    def test_create_group(self):
        """Create user groups"""
        gid = create_group('SWEN-610')
        result = exec_get_all('SELECT * FROM groups')
        self.assertEqual([(gid,'SWEN-610')],result,"create a new user group")

    
    def test_add_members(self):
        """Add users to user group"""
        gid = create_group('SWEN-610')
        add_members(gid, ['John Doe'])
        result = exec_get_all('SELECT * FROM rosters')
        self.assertEqual([('John Doe',gid,False)],result,"add a member to a user group")

    
    def test_get_groups(self):
        """Get user groups"""
        gids = [
            create_group('SWEN-610'),
            create_group('SWEN-601'),
            create_group('SWEN-746')
        ]
        result = get_all_groups()
        self.assertEqual(3,len(result),"get all user groups")

        result = get_group(gids[0])
        self.assertEqual((gids[0],'SWEN-610'),result,"get a specific user group")


    def test_update_groups(self):
        """Update user groups"""
        gid = create_group('SWEN-610')
        update_group(
            group_id = gid,
            name = 'SWEN-601'
        )
        result = exec_get_all('SELECT * FROM groups')
        self.assertEqual([(gid,'SWEN-601')],result,"update user group (name)")


    def test_delete_groups(self):
        """Delete user groups"""
        gid = create_group('SWEN-610',members = ['John Doe'])
        lid = create_tasklist('John Doe','List A',group_id = gid)
        delete_group(gid)

        result, = exec_get_one('SELECT COUNT(*) FROM groups')
        self.assertEqual(result,0,"delete from groups")

        result, = exec_get_one('SELECT COUNT(*) FROM rosters')
        self.assertEqual(result,0,"delete from rosters")
        
        result, = exec_get_one('SELECT COUNT(*) FROM lists')
        self.assertEqual(result,0,"delete from lists")

        result, = exec_get_one('SELECT COUNT(*) FROM users')
        self.assertEqual(result,2,"don\'t delete from users")

    ###########################################################################
    #endregion
    ###########################################################################

    ###########################################################################
    #region testing tags
    ###########################################################################
    def test_create_tags(self):
        """Create new tags"""
        tagid = create_tag('homework','#00FF00')
        result = exec_get_all('SELECT * FROM tags')
        self.assertEqual([(tagid,'homework','#00FF00')], result, "create a new tag")


    def test_add_tag(self):
        """Add tags to task"""
        tags = [
            create_tag('homework'),
            create_tag('projects'),
            create_tag('personal')
        ]
        lid = create_tasklist('John Doe','List A')
        tid = create_task('Jane Doe','Task1',lid)
        add_tag(tid,tags[0])
        result = exec_get_all('SELECT * FROM tagging')
        self.assertEqual([(tid,tags[0])],result,"add a tag to a task")

        add_tags(tid,tags[1:])
        result = exec_get_all('SELECT * FROM tagging')
        self.assertEqual([(tid,tags[0]),(tid,tags[1]),(tid,tags[2])], result, "add multiple tags to a task")


    def test_get_tags(self):
        """Get tags"""
        tags = [
            create_tag('homework'),
            create_tag('projects'),
            create_tag('personal')
        ]
        result = get_all_tags()
        self.assertEqual(len(result),3,"get all tags")

        result = get_tag(tags[0])
        self.assertEqual((tags[0],'homework','#888888'),result,"get a specific tag")


    def test_update_tags(self):
        """Update tags"""
        tagid = create_tag('homework')
        update_tag(
            tag_id = tagid,
            name = 'projects',
            color = '#FF0000'
        )
        result = get_tag(tagid)
        self.assertEqual((tagid,'projects','#FF0000'),result,"update a tag")


    def test_delete_tags(self):
        """Delete tags"""
        lid = create_tasklist('John Doe','List A')
        tags = [
            create_tag('homework'),
            create_tag('projects'),
            create_tag('personal')
        ]
        tids = [
            create_task('Jane Doe', 'Task 1', lid, tags=tags, assigned_to='John Doe'),
            create_task('Jane Doe', 'Task 2', lid),
            create_task('Jane Doe', 'Task 3', lid, tags=tags)
        ]
        delete_tag(tags[0])

        result, = exec_get_one('SELECT COUNT(*) FROM tags')
        self.assertEqual(2,result,"delete from tags")

        result, = exec_get_one('SELECT COUNT(*) FROM tagging')
        self.assertEqual(4,result,"delete from tagging")

        result, = exec_get_one('SELECT COUNT(*) FROM tasks')
        self.assertEqual(3,result,"don\'t delete from tasks")

    ###########################################################################
    #endregion
    ###########################################################################

    ###########################################################################
    #region testing functions
    ###########################################################################
    def test_get_all_visible_tasks(self):
        """Get all tasks visible to a user"""
        gids = [
            create_group('SWEN-610',members=['John Doe','Jane Doe']),
            create_group('SWEN-601',members=['Jane Doe'])
        ]
        lids = [
            create_tasklist('John Doe','List A'),
            create_tasklist('Jane Doe','List B', group_id = gids[0]),
            create_tasklist(None,'List C', group_id = gids[1])
        ]
        tids = [
            create_task('John Doe','Task 1',lids[0]),
            create_task('Jane Doe','Task 2',lids[1]),
            create_task(None,'Task 3',lids[2]),
        ]
        
        result = get_all_visible_tasks('John Doe')
        result = [list(row) for row in zip(*result)][0] # just pulling out the ids
        self.assertEqual([tids[0],tids[1]],result,"can see tasks in own list and shared list")

        result = get_all_visible_tasks('Jane Doe')
        result = [list(row) for row in zip(*result)][0]
        self.assertEqual([tids[1],tids[2]],result,"can\'t see tasks in another person\'s list")


    def test_get_all_visible_groups(self):
        """Get all groups visible to a user"""
        gids = [
            create_group('SWEN-610',members=['John Doe','Jane Doe']),
            create_group('SWEN-601',members=['Jane Doe']),
            create_group('SWEN-746')
        ]
        lids = [
            create_tasklist('John Doe','List A'),
            create_tasklist('Jane Doe','List B', group_id = gids[0]),
            create_tasklist(None,'List C', group_id = gids[1])
        ]
        tids = [
            create_task('John Doe','Task 1',lids[0]),
            create_task('Jane Doe','Task 2',lids[1]),
            create_task('Jane Doe','Task 4',lids[1],status='complete'),
            create_task('John Doe','Task 5',lids[1],status='complete'),
            create_task(None,'Task 3',lids[2]),
        ]
        
        result = get_all_visible_groups('Jane Doe')
        self.assertEqual(
            [(1,'SWEN-610',2,1,[],['John Doe','Jane Doe']),
             (2,'SWEN-601',0,1,[],['Jane Doe'])], 
             result, "group data")

    ###########################################################################
    #endregion
    ###########################################################################


