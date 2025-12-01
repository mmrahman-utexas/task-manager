from src.db.swen610_db_utils import *
from src.api.swen610_api_utils import ph # Password hasher
import os
import datetime
import secrets

SESSION_DURATION = 86400 # 24 hours (in seconds)
DEFAULT_SUSPEND_DURATION = datetime.timedelta(weeks=1)

###########################################################################
#region tables
###########################################################################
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
    rel_path = 'src/db/schema.sql'
    full_path = os.path.join(os.path.dirname(__file__), f'../../{rel_path}')
    with open(full_path, 'r') as file:
        cur.execute(file.read())
    
    conn.commit()
    conn.close()
    
    # Seed with a default user and list for testing
    create_user('admin', ph.hash('admin123'), email='admin@example.com', role='admin')
    create_tasklist(created_by='admin', name='Default List', id=1)

###########################################################################
#endregion
###########################################################################

###########################################################################
#region users
###########################################################################
def create_user(username : str, password_hash : str, 
                email : str, 
                created_at : datetime.datetime = None, 
                role : str = None, 
                suspended : bool = False, 
                suspend_expire : datetime.datetime = None) -> None:
    """
    Create a new user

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


def get_all_users() -> list:
    """
    Get all users
    
    <i>Restricted Access</i>: Client must be admin

    Returns:
        list: [(username,email,created_at,role,suspended,suspend_expire),...]
    """
    sql = 'SELECT username,email,created_at,role,suspended,'\
          'suspend_expire,banned FROM users\n'\
          'ORDER BY username ASC'
    result = exec_get_all(sql)
    return result


def get_user(username : str) -> tuple:
    """
    Get a specific user

    Args:
        username(str): the username
    
    Returns:
        tuple: (username,email,created_at,role,suspended,suspend_expire,banned)
    """
    sql = 'SELECT username,email,created_at,role,suspended,suspend_expire,banned FROM users \n'\
          'WHERE username = %(username)s'
    result = exec_get_one(sql,{'username' : username})
    return result


def is_admin(username : str) -> bool:
    """
    Returns whether the current user is an admin

    Args:
        username (str): the username

    Returns:
        bool: whether the current user is an admin
    """
    sql = \
        'SELECT COUNT(*) FROM users '\
        'WHERE username = %(username)s '\
        'AND role = \'admin\''
    count, = exec_get_one(sql,{'username' : username})
    return count > 0


def login(username : str, password : str) -> bool:
    """
    Returns True if the username and password match the database, False otherwise

    Args:
        username (str): the username
        password (str): the password

    Returns:
        bool: whether the login is successful
    """
    try:
        sql = 'SELECT password_hash FROM users WHERE username = %(username)s'
        pass_hash, = exec_get_one(sql, {'username' : username})
        return ph.verify(pass_hash, password)
    except:
        return False


def update_user(username : str,
                email : str = None, 
                created_at : datetime.datetime = None, 
                role : str = None, 
                suspended : bool = None, 
                suspend_expire : datetime.datetime = None) -> None:
    """
    Update a user
    
    <i>Restricted Access</i>: Client must be admin
    """
    dct = {
        'username' : username,
        'email' : email,
        'created_at' : created_at,
        'role' : role,
        'suspended' : suspended,
        'suspend_expire' : suspend_expire,
    }

    sql = make_update_sql(dct,'users','username')

    exec_commit(sql,dct)


def suspend_user(username : str, until : datetime.datetime = datetime.datetime.now() + DEFAULT_SUSPEND_DURATION) -> None:
    """
    Suspends the user until `until`

    Args:
        username (str): the user to suspend
    """
    sql = 'UPDATE users SET \n'\
        'suspended = TRUE, \n'\
        'suspend_expire = %(until)s \n'\
        'WHERE username = %(username)s'
    exec_commit(sql, {"username":username,"until":until})


def unsuspend_user(username : str) -> None:
    """
    Unsuspends the user

    Args:
        username (str): the user to unsuspend
    """
    sql = 'UPDATE users SET \n'\
        'suspended = FALSE, \n'\
        'suspend_expire = NULL \n'\
        'WHERE username = %(username)s'
    exec_commit(sql, {"username":username})


def ban_user(username : str) -> None:
    """
    Bans the user

    Args:
        username (str): the user to ban
    """
    sql = 'UPDATE users SET \n'\
        'banned = TRUE \n'\
        'WHERE username = %(username)s'
    exec_commit(sql, {"username":username})


def unban_user(username : str) -> None:
    """
    Unbans the user

    Args:
        username (str): the user to unban
    """
    sql = 'UPDATE users SET \n'\
        'banned = FALSE \n'\
        'WHERE username = %(username)s'
    exec_commit(sql, {"username":username})


def delete_user(username : str) -> None:
    """
    Delete a user
    
    <i>Restricted Access</i>: Client must be admin
    """
    sql = 'DELETE FROM users WHERE username = %(username)s'
    exec_commit(sql,{'username' : username})

###########################################################################
#endregion
###########################################################################

###########################################################################
#region tasks
###########################################################################
def create_task(created_by : str, title : str, list_id : int,
                description : str = None, 
                priority : str = None,
                status : str = None, 
                created_at : datetime.datetime = None, 
                due_date : datetime.datetime = None,
                assigned_to : str = None,
                id : int = None, 
                tags : list = []) -> int:
    """
    Create a new task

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
        tags (list, optional): the list of tag ids to add to the new task. Defaults to []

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
    
    # add tags
    add_tags(tid,tags)

    return tid


def get_all_tasks() -> list: 
    """
    Get all tasks
    
    <i>Restricted Access</i>: Client must be admin

    Returns:
        list: [(id,title,description,list_id,status,assigned_to,
                created_by,created_at,priority,due_date,[tag1,tag2,...]),...]
    """
    sql = 'SELECT * FROM tasks'
    result = exec_get_all(sql)
    add_tags_to_tasks(result)
    return result


def get_task(task_id : int) -> tuple:
    """
    Get a specific task

    Args:
        task_id (int): the task id

    Returns:
        list: (id,title,description,list_id,status,assigned_to,
               created_by,created_at,priority,due_date,[tag1,tag2,...])
    """
    sql = 'SELECT * FROM tasks WHERE id = %(task_id)s'
    result = exec_get_one(sql, {'task_id' : task_id})
    result = add_tags_to_task(result)
    return result


def get_tasks_in_list(list_id : int) -> list:
    """
    Gets all tasks in a task list

    Args:
        list_id (int): the task list id

    Returns:
        list: [(id,title,description,list_id,status,assigned_to,
                created_by,created_at,priority,due_date),...]
    """
    sql = 'SELECT * FROM tasks WHERE list_id = %(list_id)s'
    result = exec_get_all(sql, {'list_id' : list_id})
    add_tags_to_tasks(result)
    return result


def update_task(task_id : int, 
                title : str = None, 
                list_id : int = None,
                description : str = None, 
                priority : str = None,
                status : str = None, 
                created_at : datetime.datetime = None, 
                due_date : datetime.datetime = None, 
                assigned_to : str = None,
                created_by : str = None, 
                tags : list = None) -> int:
    """Update a task"""
    dct = {
        'id' : task_id,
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

    sql = make_update_sql(dct,'tasks','id')

    exec_commit(sql,dct)

    if tags is not None:
        # Delete all other tags
        exec_commit('DELETE FROM tagging WHERE task_id = %(id)s',{'id':task_id})
        add_tags(task_id,tags)


def delete_task(task_id : int) -> None:
    """Delete a task form the database"""
    sql = 'DELETE FROM tasks WHERE id = %(task_id)s'
    exec_commit(sql,{'task_id' : task_id})

###########################################################################
#endregion
###########################################################################

###########################################################################
#region lists
###########################################################################
def create_tasklist(created_by : str, name : str, 
                    group_id : int = None,
                    id : int = None) -> int:
    """
    Create a new task list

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


def get_all_tasklists() -> list: 
    """
    Get all task lists
    
    <i>Restricted Access</i>: Client must be admin
    
    Returns:
        list: [(id,created_by,name,group_id),...]
    """
    sql = 'SELECT * FROM lists'
    result = exec_get_all(sql)
    return result


def get_tasklist(list_id : int) -> tuple:
    """
    Get a specific task list
    
    Returns:
        tuple: (id,created_by,name,group_id)
    """
    sql = 'SELECT * FROM lists WHERE id = %(list_id)s'
    result = exec_get_one(sql, {'list_id' : list_id})
    return result


def update_tasklist(list_id : int,
                    created_by : str = None,
                    name : str = None,
                    group_id : int = None):
    """Update a task list"""
    dct = {
        'id' : list_id,
        'created_by' : created_by,
        'name' : name,
        'group_id' : group_id
    }

    sql = make_update_sql(dct,'lists','id')

    exec_commit(sql,dct)


def delete_tasklist(list_id : int) -> None:
    """Delete a task list form the database"""
    sql = 'DELETE FROM lists WHERE id = %(list_id)s'
    exec_commit(sql,{'list_id' : list_id})

###########################################################################
#endregion
###########################################################################

###########################################################################
#region tags
###########################################################################
def create_tag(name : str, color : str = None, id : int = None) -> int:
    """
    Create a new tag

    Args:
        name (str): the name of the tag
        color (str, optional): the hex code for the color of the tag. Defaults to None.
        id (int, optional): the id for the tag

    Returns:
        int: the new tag id
    """
    sql = \
        'INSERT INTO tags(id,name,color) \n'\
       f'VALUES({maybe(id,'id')},%(name)s,{maybe(color,'color')}) \n'\
        'RETURNING id'
    
    dct = {
        'id' : id,
        'name' : name,
        'color' : color
    }
    
    conn = connect()
    cur = conn.cursor()
    
    cur.execute(sql,dct)
    tagid, = cur.fetchone()

    conn.commit()
    conn.close()

    return tagid


def add_tag(task_id : int, tag_id : int) -> None:
    """
    Adds a tag to a task

    Args:
        task_id (int): the task to add a tag to
        tag_id (int): the tag to add to a task
    """
    sql = 'INSERT INTO tagging(task_id,tag_id) VALUES(%(task_id)s,%(tag_id)s)'
    exec_commit(sql,{'task_id' : task_id, 'tag_id' : tag_id})


def add_tags(task_id : int, tag_ids : list) -> None:
    """
    Adds tags to a task

    Args:
        task_id (int): the task to add the tags to
        tag_ids (list): the list of tag ids to add
    """
    for tag_id in tag_ids:
        add_tag(task_id,tag_id)


def get_all_tags() -> list:
    """
    Get all tags

    Returns:
        list: [(id,name,color),...]
    """
    sql = 'SELECT * FROM tags'
    result = exec_get_all(sql)
    return result


def get_tag(tag_id : int) -> tuple:
    """
    Get a specific tag

    Args:
        tag_id (int): the tag id

    Returns:
        tuple: (id,name,color)
    """
    sql = 'SELECT * FROM tags WHERE id = %(tag_id)s'
    result = exec_get_one(sql,{'tag_id' : tag_id})
    return result


def get_tags_on_task(task_id : int) -> list:
    """
    Get all tags on a task

    Args:
        task_id (int): the task id

    Returns:
        list: [(id,name,color),...]
    """
    sql = \
        'SELECT tags.* FROM tags \n'\
        'RIGHT JOIN tagging ON tagging.tag_id = tags.id \n'\
        'WHERE tagging.task_id = %(task_id)s'
    result = exec_get_all(sql,{'task_id' : task_id})
    return result


def update_tag(tag_id : int,
               name : str = None,
               color : str = None):
    """Update a tag"""
    
    dct = {
        'id' : tag_id,
        'name' : name,
        'color' : color
    }

    sql = make_update_sql(dct,'tags','id')

    exec_commit(sql,dct)


def delete_tag(tag_id : int) -> None:
    """Delete a tag"""
    sql = 'DELETE FROM tags WHERE id = %(tag_id)s'
    exec_commit(sql,{'tag_id' : tag_id})

###########################################################################
#endregion
###########################################################################

###########################################################################
#region groups
###########################################################################
def create_group(name : str, id : int = None, members : list = []) -> int:
    """
    Create a new user group
    
    <i>Restricted Access</i>: Client must be admin

    Args:
        name (str): the group name
        id (int, optional): the id for the user group. Defaults to None.
        members (list, optional): list of members to add to the group. Defaults to [].

    Returns:
        int: the id of the new user group
    """
    sql = \
        f'INSERT INTO groups(id,name) VALUES({maybe(id,'id')},%(name)s) RETURNING id'
    
    dct = {
        'name' : name, 
        'id' : id
    }

    conn = connect()
    cur = conn.cursor()

    cur.execute(sql, dct)
    gid, = cur.fetchone()

    conn.commit()
    conn.close()

    if len(members) > 0:
        add_members(gid,members)

    return gid


def add_members(group_id : int, members : list) -> None:
    """
    Add members to the user group
    
    <i>Restricted Access</i>: Client must be admin

    Args:
        group_id (int): the group id
        members (list): list of usernames to add to the group
    """
    conn = connect()
    cur = conn.cursor()

    for member in members:
        sql = 'INSERT INTO rosters(username,group_id) VALUES(%(member)s,%(group_id)s)'
        cur.execute(sql,{'member' : member, 'group_id' : group_id})
    
    conn.commit()
    conn.close()


def get_all_groups() -> list:
    """
    Get all user groups
    
    <i>Restricted Access</i>: Client must be admin

    Returns:
        list: [(id,name),...]
    """
    sql = 'SELECT * FROM groups'
    result = exec_get_all(sql)
    return result


def get_group(group_id : int) -> tuple:
    """
    Get a specific user group
    
    <i>Restricted Access</i>: Client must be admin or a member

    Args:
        group_id (int): the group id

    Returns:
        tuple: (id,name)
    """
    sql = 'SELECT * FROM groups WHERE id = %(group_id)s'
    result = exec_get_one(sql,{'group_id' : group_id})
    return result


def update_group(group_id : int, name : str = None) -> None:
    """
    Update a user group
    
    <i>Restricted Access</i>: Client must be admin
    """
    dct = {
        'id' : group_id,
        'name' : name,
    }

    sql = make_update_sql(dct,'groups','id')

    exec_commit(sql,dct)


def delete_group(group_id : int) -> None:
    """
    Delete a user group from the database
    
    <i>Restricted Access</i>: Client must be admin
    """
    sql = 'DELETE FROM groups WHERE id = %(group_id)s'
    exec_commit(sql,{'group_id' : group_id})

###########################################################################
#endregion
###########################################################################

###########################################################################
#region sessions
###########################################################################
def create_session(username : str, timestamp : datetime.datetime = datetime.datetime.now()) -> str:
    """
    Creates a new session key

    Args:
        username (str): the username

    Returns:
        str: the generated session key
    """
    token = secrets.token_urlsafe(32)
    expires_at = timestamp + datetime.timedelta(seconds=SESSION_DURATION)
    exec_commit(
        'INSERT INTO sessions(session_id,username,created_at,last_used_at,expires_at) '\
        'VALUES(%(token)s,%(username)s,%(timestamp)s,%(timestamp)s,%(expires_at)s)',
        {'token' : token, 'username' : username,
         'timestamp' : timestamp, 'expires_at' : expires_at}
    )
    return token


def verify_session(session : str, timestamp : datetime.datetime = datetime.datetime.now()) -> bool:
    """
    Returns whether the session key is still valid (and the user is not banned)

    Args:
        session (str): the session key
        timestamp (datetime.datetime): the timestamp at which to check the session key

    Returns:
        bool: whether the session key is still valid
    """
    sql = \
        'SELECT username FROM sessions \n' \
        'WHERE session_id = %(session)s \n' \
        'AND expires_at > %(timestamp)s \n' \
        'AND (revoked_at IS NULL OR revoked_at < %(timestamp)s)'
    username = exec_get_one(sql, {"session" : session, "timestamp" : timestamp})
    if (username is None):
        return False
    else:
        username = username[0]
    
    check_banned_sql ='SELECT COUNT(*) FROM users WHERE username = %(username)s AND NOT banned'
    count, = exec_get_one(check_banned_sql, {"username" : username})
    return count > 0


def revoke_session(session : str, timestamp : datetime.datetime = datetime.datetime.now()) -> bool:
    """
    Revokes a session

    Args:
        session (str): the session key
    """
    if (exec_get_one('SELECT 1 FROM sessions WHERE session_id = %(session)s', 
                     {"session" : session}) is None):
        return False
    sql = 'UPDATE sessions SET revoked_at = %(timestamp)s WHERE session_id = %(session)s'
    exec_commit(sql, {"timestamp" : timestamp, "session" : session})
    return True


def get_user_from_session(session : str, timestamp : datetime.datetime = datetime.datetime.now()) -> str:
    """
    Returns the username from the session key (if still valid)

    Args:
        session (str): the session key
        timestamp (datetime.datetime, optional): The time to verify the session key. Defaults to datetime.datetime.now().

    Returns:
        str: the username if the session is still valid, None otherwise
    """
    if (not verify_session(session, timestamp)):
        return None
    
    sql = 'SELECT username FROM sessions WHERE session_id = %(session)s'
    username, = exec_get_one(sql, {"session" : session})
    return username

###########################################################################
#endregion
###########################################################################

###########################################################################
#region functions
###########################################################################
def get_all_visible_tasks(username : str) -> list:
    """
    Gets all tasks visible to a user (i.e. created by or in a shared list)

    Args:
        username (str): the username

    Returns:
        list: [(id,title,description,list_id,status,assigned_to,
                created_by,created_at,priority,due_date,[tag1,tag2,...]),...]
    """
    gids = exec_get_all('SELECT group_id FROM rosters WHERE username = %(username)s',
                        {'username' : username})
    if (gids != []):
        gids, = [list(row) for row in zip(*gids)]

    sql = \
    'SELECT t.* FROM tasks AS t \n'\
    'JOIN lists AS l ON l.id = t.list_id \n'\
    'LEFT JOIN groups AS g ON g.id = l.group_id \n'\
    'LEFT JOIN (\n'\
        '\tSELECT * FROM rosters AS ros \n'\
        '\tWHERE ros.username = %(username)s \n'\
    ') AS r ON r.group_id = g.id \n'\
    'WHERE r.username = %(username)s '\
        'OR l.created_by = %(username)s '\
        'OR t.created_by = %(username)s \n'\
    'ORDER BY t.id'
    result = exec_get_all(sql, {'username' : username})
    add_tags_to_tasks(result)  # <- ADD THIS LINE
    return result

###########################################################################
#endregion
###########################################################################

###########################################################################
#region util functions
###########################################################################
def add_tags_to_tasks(lst : list) -> None:
    """
    Adds tag information to each task in the list
    Modifies the list in place by converting tuples to lists and appending tag data
    
    Args:
        lst (list): list of task tuples
    """
    for i in range(len(lst)):
        lst[i] = add_tags_to_task(lst[i])


def add_tags_to_task(tup : tuple) -> tuple:
    """
    Adds tag information to a task tuple
    
    Args:
        tup (tuple): task tuple (id,title,description,list_id,status,assigned_to,
                                  created_by,created_at,priority,due_date)
    
    Returns:
        tuple: task tuple with tags appended as a list of dicts
    """
    if tup is None:
        return None
    
    task_id = tup[0]
    tags = get_tags_on_task(task_id)
    
    # Convert tags to list of dicts
    tags_list = [
        {
            "id": tag[0],
            "name": tag[1],
            "color": tag[2]
        }
        for tag in tags
    ]
    
    # Convert tuple to list, append tags, convert back to tuple
    task_list = list(tup)
    task_list.append(tags_list)
    return tuple(task_list)

###########################################################################
#endregion
###########################################################################