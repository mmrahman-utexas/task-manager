from src.db.swen610_db_utils import *
import os

#region tables
def rebuild_tables():
    """Rebuild the DB tables"""
    conn = connect()
    cur = conn.cursor()

    # Drop tables and enums
    drop_sql = \
        'DROP TABLE IF EXISTS groups,lists,profiles,rosters,stats,tags,'\
        'tasks,tagging,users,sessions CASCADE;\n'\
        'DROP TYPE IF EXISTS status,role,priority;'
    
    cur.execute(drop_sql)

    # Write from src/db/schema.sql
    full_path = os.path.join(os.path.dirname(__file__), f'../../src/db/schema.sql')
    with open(full_path, 'r') as file:
        cur.execute(file.read())
    
    conn.commit()
    conn.close()

#endregion

#region users
def create_user(username, password_hash, 
                email = None, created_at = None, role = 'user', 
                suspended = False, suspend_expire = None):
    """
    Creates a new user

    Args:
        username (str): the unique username
        password_hash (str): the hashed password
        email (str, optional): the users email. Defaults to None.
        created_at (date, optional): the date created. Defaults to None.
        role (str, optional): the users role (\'user\' or \'admin\'). Defaults to \'user\'.
        suspended (bool, optional): whether the user is suspended. Defaults to False.
        suspend_expire (datetime, optional): when the user can be unsuspended. Defaults to None.
    """
    sql = \
        'INSERT INTO users(username,password_hash,email,created_at,role,'\
        'suspended,suspend_expire) \n'\
       f'VALUES(%(username)s,%(password_hash)s,{maybe(email,'email')},'\
       f'{maybe(created_at,'created_at')},{maybe(role,'role')},'\
       f'{maybe(suspended,'suspended')},{maybe(suspend_expire,'suspend_expire')})'
    
    dct = {
        'username' : username,
        'password_hash' : password_hash,
        'email' : email,
        'created_at' : created_at,
        'role' : role,
        'suspended' : suspended,
        'suspend_expire' : suspend_expire,
    }
    exec_commit(sql,dct)

#endregion

#region tasks
def create_task(created_by,title,list_id,
                description = None, priority = None,
                status = None, created_at = None, due_date = None,
                assigned_to = None, id = None, tags = None):
    """
    Creates a new task

    Args:
        created_by (str): the username of the task creator
        title (str): the task title
        list_id (int): the id of the list this task belongs to
        description (str, optional): _description_. Defaults to None.
        priority (str, optional): the task priority: 'low', 'med', or 'high'. Defaults to None.
        status (str, optional): the task status: 'pending', 'in progress', or 'complete'. Defaults to None.
        created_at (datetime, optional): the time the task was created. Defaults to None.
        due_date (datetime, optional): the due date. Defaults to None.
        assigned_to (str, optional): the username of the assignee. Defaults to None.
        id (int, optional): the id of the new task. Defaults to None.
        tags (list, optional): the list of tag ids to add to the new task. Defaults to None

    Returns:
        int: the id of the new task
    """
    sql = \
        'INSERT INTO tasks(id,title,description,list_id,status,assigned_to,'\
        'created_by,created_at,priority,due_date) \n'\
       f'VALUES({maybe(id,'id')},%(title)s,{maybe(description,'description')}'\
       f',{maybe(list_id,'list_id')},{maybe(status,'status')},'\
       f'{maybe(assigned_to,'assigned_to')},%(created_by)s,{maybe(created_at,'created_at')},'\
       f'{maybe(priority,'priority')},{maybe(due_date,'due_date')})\n'\
        'RETURNING id'
    
    # TODO add tags

    dct = {
        'id' : id,
        'title' : title,
        'description' : description,
        'list_id' : list_id,
        'status' : status,
        'assigned_to' : assigned_to,
        'created_by' : created_by,
        'created_at' : created_at,
        'priority' : priority,
        'due_date' : due_date
    }

    conn = connect()
    cur = conn.cursor()

    cur.execute(sql,dct)
    tid, = cur.fetchone() # this gets the id from the insert (the RETURNING clause)

    conn.commit()
    conn.close()

    return tid

#endregion

#region lists
def create_tasklist(created_by, name, group_id = None, id = None):
    """
    Creates a new task list

    Args:
        created_by (str): the username of the creator
        name (str): the name of the task list
        group_id (int, optional): the id of the group this list belongs to. Defaults to None.
        id (int, optional): the id of the new task list. Defaults to None.

    Returns:
        int: the id of the new task list
    """
    sql = \
        'INSERT INTO lists(id,created_by,name,group_id) \n'\
       f'VALUES({maybe(id,'id')},%(created_by)s,%(name)s,{maybe(group_id,'group_id')})\n'\
        'RETURNING id'
    
    dct = {
        'id' : id,
        'created_by' : created_by,
        'name' : name,
        'group_id' : group_id
    }

    conn = connect()
    cur = conn.cursor()

    cur.execute(sql,dct)
    lid, = cur.fetchone() # this gets the id from the insert (the RETURNING clause)

    conn.commit()
    conn.close()

    return lid

#endregion