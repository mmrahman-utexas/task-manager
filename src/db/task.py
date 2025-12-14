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
    

def build_tables():
    """Build the DB tables if needed"""
    tables = ('groups','lists','profiles','rosters','stats','tags',
              'tasks','tagging','users','sessions')
    exists_sql = \
        'SELECT COUNT(*) \n'\
        'FROM information_schema.tables \n'\
        'WHERE table_schema = \'public\' \n'\
        'AND table_name IN %(tables)s'
    count, = exec_get_one(exists_sql, {"tables" : tables})
    if count < len(tables):
        print("Tables are missing, rebuilding database...")
        rebuild_tables()
        return True
    else:
        print("Tables are loaded")
        return False    


def populate_sample_tables():
    conn = connect()
    cur = conn.cursor()

    base = "src/db/data/"

    tables = {
        'users' : "users.csv",
        'groups' : "groups.csv",
        'lists' : "lists.csv",
        'tasks' : "tasks.csv",
        'rosters' : "rosters.csv",
        'tags' : "tags.csv",
        'tagging' : "tagging.csv"
    }
    # The sample data tables were generated with assistance from chatGPT
    for table, path in tables.items():
        with open(base + path, encoding='utf-8-sig') as f:
            next(f) # Skip first row (headers)
            cur.copy_from(f, table, sep = ',', null = '')
        # Restarting id sequences
        if table not in ['users','rosters','tagging']:
            cur.execute(f'SELECT setval(pg_get_serial_sequence(\'{table}\', \'id\'), COALESCE((SELECT MAX(id) FROM {table}), 1), TRUE)'
)

    conn.commit()
    conn.close()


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


def is_mod(username : str) -> bool:
    """
    Returns whether the current user is a moderator (or admin)

    Args:
        username (str): the username

    Returns:
        bool: whether the current user is a moderator (or admin)
    """
    sql = \
        'SELECT COUNT(*) FROM users '\
        'WHERE username = %(username)s '\
        'AND (role = \'admin\' OR role = \'moderator\')'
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
        sql = 'SELECT password_hash FROM users WHERE username = %(username)s \n' \
            'AND NOT banned AND (suspend_expire IS NULL OR suspend_expire < CURRENT_TIMESTAMP)'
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
    """
    Delete a tag and remove it from all tasks
    
    Args:
        tag_id (int): the tag id to delete
    """
    # First delete all tagging relationships
    sql_tagging = 'DELETE FROM tagging WHERE tag_id = %(tag_id)s'
    exec_commit(sql_tagging, {'tag_id': tag_id})
    
    # Then delete the tag itself
    sql_tag = 'DELETE FROM tags WHERE id = %(tag_id)s'
    exec_commit(sql_tag, {'tag_id': tag_id})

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


def remove_members(group_id : int, members : list) -> None:
    """
    Removes members from a group

    Args:
        group_id (int): the group id
        members (list): list of usernames to remove
    """

    conn = connect()
    cur = conn.cursor()

    for member in members:
        sql = 'DELETE FROM rosters WHERE group_id = %(group_id)s AND username=%(username)s'
        cur.execute(sql,{"username":member,"group_id":group_id})

    conn.commit()
    conn.close()


def add_manager(group_id : int, user : str) -> None:
    """
    Adds or updates the user to manager status

    Args:
        group_id (int): the group id
        user (str): the username
    """
    sql = 'INSERT INTO rosters(username, group_id, is_manager) \n'\
        'VALUES(%(user)s,%(group_id)s,TRUE) \n' \
        'ON CONFLICT(username, group_id) DO UPDATE SET is_manager = TRUE'
    exec_commit(sql, {"group_id" : group_id, "user" : user})


def is_manager(user : str, group_id : int) -> bool:
    """
    Returns true if the user is a manager of the group

    Args:
        user (str): the username
        group_id (int): the group id

    Returns:
        bool: whether the user is a manager of the group
    """
    sql = 'SELECT COUNT(*) FROM rosters WHERE \n'\
        'username = %(username)s AND ' \
        'group_id = %(group_id)s AND ' \
        'is_manager'
    count, = exec_get_one(sql, {"username" : user, "group_id" : group_id})
    return count > 0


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
        'AND (revoked_at IS NULL OR revoked_at > %(timestamp)s)'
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


def get_all_visible_tasklists(username : str) -> list:
    """
    Gets all tasklists visible to a user (i.e. created by or a shared list)

    Args:
        username (str): the username

    Returns:
        list: [(id,created_by,name,group_id),...]
    """
    gids = exec_get_all('SELECT group_id FROM rosters WHERE username = %(username)s',
                        {'username' : username})
    if (gids != []):
        gids, = [list(row) for row in zip(*gids)]

    sql = \
        'SELECT DISTINCT l.* FROM lists AS l \n' \
        'LEFT JOIN rosters AS r ON l.group_id = r.group_id \n' \
        'WHERE l.created_by = %(username)s OR r.username = %(username)s'
    result = exec_get_all(sql, {'username' : username}) 
    return result


def get_all_visible_groups(username : str) -> list:
    """
    Gets all groups the user is a part of (or all if the user is an admin)

    Args:
        username (str): the username

    Returns:
        list: [(group_id,group_name,# of completed tasks,# of incomplete tasks,[manager1,manager2,...],[member1,member2,...]),...]
    """
    groupid_sql = ''
    # Allow admins to view all groups while restricting non-admins
    if not is_mod(username):
        groupid_sql = 'SELECT group_id FROM rosters WHERE username = %(username)s'
    else:
        groupid_sql = 'SELECT id FROM groups'
    gids = exec_get_all(groupid_sql,{'username' : username})
    if (gids != []):
        gids, = [tuple(row) for row in zip(*gids)]
    else: 
        return []

    group_sql = 'SELECT id, name FROM groups WHERE id IN %(gids)s ORDER BY id'
    group_names = exec_get_all(group_sql,{"gids":gids})
        
    # First get the count of all the complete and incomplete tasks by list
    # Then take those counts grouped by list id and join them with the groups table
    # Then sum up all the values by group
    # Finally order them by group
    # The final step of LEFT joining with the groups table is to ensure that all groups 
    # have a row in the final table. This is to make "joining" these results in Python a *lot*
    # easier and quicker
    task_sql = \
        'WITH counts AS ( \n'\
        '\tSELECT l.group_id, COALESCE(complete.count,0) AS complete, '\
            'COALESCE(incomplete.count,0) AS incomplete FROM lists AS l \n'\
        '\t\tLEFT JOIN ( \n' \
        '\t\t\tSELECT COUNT(*),list_id FROM tasks WHERE status = \'complete\' GROUP BY list_id \n' \
        '\t\t) AS complete ON complete.list_id = l.id \n' \
        '\t\tLEFT JOIN ( \n' \
        '\t\t\tSELECT COUNT(*),list_id FROM tasks WHERE status != \'complete\' GROUP BY list_id \n' \
        '\t\t) AS incomplete ON incomplete.list_id = l.id \n' \
        ') \n' \
        'SELECT id, COALESCE(SUM(c.complete),0) AS complete, ' \
            'COALESCE(SUM(c.incomplete),0) AS incomplete FROM groups \n' \
        'LEFT JOIN counts AS c ON c.group_id = id \n' \
        'WHERE id IN %(gids)s \n'\
        'GROUP BY id ORDER BY id' 
    task_stats = exec_get_all(task_sql, {"gids":gids})

    roster_sql = 'WITH members AS (\n'\
        '\tSELECT group_id, username, is_manager FROM rosters \n'\
        ') \n'\
        'SELECT id, m.username, m.is_manager FROM groups \n'\
        'LEFT JOIN members AS m ON m.group_id = id \n'\
        'WHERE id IN %(gids)s \n'\
        'ORDER BY id'
    all_members = exec_get_all(roster_sql,{"gids":gids})

    managers = []
    users = []
    last_index = 0 # for optimization purposes (queries are sorted by id)
    for i in gids:
        managers_row = (i,[])
        users_row = (i,[])
        for j in range(last_index,len(all_members)):
            if (all_members[j][1] is None): continue # Skip any filled in values from the LEFT JOIN
            if (all_members[j][0] == i):
                if (all_members[j][2]):
                    managers_row[1].append(all_members[j][1])
                else:
                    users_row[1].append(all_members[j][1])
            else:
                last_index = j
                break # If the member we're looking at isn't in the current group, then
                      # we go to the next group, keeping track of where we were
                      # (so as to not loop over the previous rows)
        managers.append(managers_row)
        users.append(users_row)

    # Casting Decimal('1'), etc. into ints in task_stats
    for i in range(len(task_stats)):
        temp = list(task_stats[i])
        temp[1] = int(temp[1])
        temp[2] = int(temp[2])
        task_stats[i] = tuple(temp)

    # The following util function was written using ChatGPT (see function body)
    result = my_join(group_names, task_stats, managers, users)

    return result


def get_stats(user : str) -> dict:
    """
    Gets the stats for the user

    Args:
        user (str): the username

    Returns:
        dict: {member_since, member_days, tasks_completed, lists_owned, 
               groups_maintained, groups_joined, incomplete_tasks, overdue_tasks}
    """
    member_since : datetime.date = None
    member_days : int = 0
    tasks_completed : int = 0
    lists_owned : int = 0
    groups_maintained : int = 0
    groups_joined : int = 0
    incomplete_tasks : int = 0
    overdue_tasks : int = 0

    member_since, = exec_get_one('SELECT created_at FROM users WHERE username = %(user)s', {"user":user})
    member_days = (datetime.date.today() - member_since).days
    
    now = datetime.datetime.now();
    tasks = get_all_visible_tasks(user)
    for task in tasks:
        if task[4] == 'complete':
            tasks_completed += 1
        else:
            incomplete_tasks += 1
            if (task[9] < now):
                overdue_tasks += 1
    
    lists_owned, = exec_get_one('SELECT COUNT(*) FROM lists WHERE created_by = %(user)s', {"user" : user})

    groups = get_all_visible_groups(user)
    for group in groups:
        if user in group[4]:
            groups_maintained += 1
        groups_joined += 1

    


    return {
        "member_since" : member_since,
        "member_days" : member_days, 
        "tasks_completed" : tasks_completed, 
        "lists_owned" : lists_owned, 
        "groups_maintained" : groups_maintained, 
        "groups_joined" : groups_joined,
        "incomplete_tasks" : incomplete_tasks,
        "overdue_tasks" : overdue_tasks
    }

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


def my_join(*args) -> list:
    """
    Joins the passed arguments together using the first entry in each.

    <strong>Written using ChatGPT</strong>

    Arguments must be a list of iterables.

    e.g. my_join([(1,'abc'),(2,'123')],[(1,'hello'),(2,'world')])
    returns [(1,'abc','hello'),(2,'123','world')]

    Returns:
        list: the joined list
    """
    # The following was the prompt used for chatGPT. Normally I would prefer to write this
    # myself, however this was very complicated and I was running out of time. However I will
    # still try to learn how this works (I'm curious about it anyway)
    # 
    # Using Python, I have a list of data pulled from a data table that is currently segmented 
    # like the following: [[(col1, col2),(col1,col2)], [(col1,col3,col4),(col1,col3,col4)], 
    # [(col1,col5,col6),(col1,col5,col6)]] Where each tuple represents a different row in the 
    # data table I want to find a way to join (on col1) and format the data such that it is 
    # formatted in the following way: [(col1,col2,col3,col4,col5,col6),
    # (col1,col2,col3,col4,col5,col6)]
    result = []

    # Transpose the list of lists so rows align across groups
    for row_group in zip(*args):
        # row_group contains e.g. ((col1, col2), (col1, col3, col4), (col1, col5, col6))

        col1 = row_group[0][0]  # the shared key
        merged = [col1]  # start with col1
        
        for row in row_group:
            merged.extend(row[1:])   # append all columns except col1 (avoids repetition)
        
        result.append(tuple(merged))

    return result
def get_users_assignable_by(username: str) -> list:
    """
    Get all users that the given user can assign tasks to.
    
    - Admins can assign to anyone
    - Group managers can assign to members of their groups
    - Regular users can only assign to themselves
    
    Args:
        username (str): the username checking permissions
        
    Returns:
        list: [(username, email), ...] of assignable users
    """
    # Check if admin
    if is_admin(username):
        sql = 'SELECT username, email FROM users ORDER BY username'
        return exec_get_all(sql)
    
    # Get groups where user is a manager, plus the user themselves
    sql = '''
        SELECT DISTINCT u.username, u.email
        FROM users u
        WHERE u.username = %(username)s
        OR u.username IN (
            SELECT r.username
            FROM rosters r
            WHERE r.group_id IN (
                SELECT group_id
                FROM rosters
                WHERE username = %(username)s
                AND is_manager = TRUE
            )
        )
        ORDER BY u.username
    '''
    return exec_get_all(sql, {'username': username})


def can_assign_to(assigner: str, assignee: str) -> bool:
    """
    Check if assigner can assign tasks to assignee
    
    Args:
        assigner (str): username of person assigning
        assignee (str): username of person being assigned to
        
    Returns:
        bool: True if assigner can assign to assignee
    """
    # Admin can assign to anyone
    if is_admin(assigner):
        return True
    
    # Can always assign to self
    if assigner == assignee:
        return True
    
    # Check if assigner is a manager of any group that assignee is in
    sql = '''
        SELECT COUNT(*) FROM rosters r1
        JOIN rosters r2 ON r1.group_id = r2.group_id
        WHERE r1.username = %(assigner)s
        AND r1.is_manager = TRUE
        AND r2.username = %(assignee)s
    '''
    count, = exec_get_one(sql, {'assigner': assigner, 'assignee': assignee})
    return count > 0


def can_manage_task(username: str, task_id: int) -> bool:
    """
    Check if user can manage (edit/assign) a task
    
    Args:
        username (str): the username
        task_id (int): the task id
        
    Returns:
        bool: True if user can manage the task
    """
    # Admin can manage all tasks
    if is_admin(username):
        return True
    
    # Get task details
    task = get_task(task_id)
    if not task:
        return False
    
    # Task creator can manage their own tasks
    if task[6] == username:  # created_by field (index 6)
        return True
    
    # Check if user is manager of group that owns the task's list
    sql = '''
        SELECT COUNT(*) FROM lists l
        JOIN rosters r ON l.group_id = r.group_id
        WHERE l.id = %(list_id)s
        AND r.username = %(username)s
        AND r.is_manager = TRUE
    '''
    count, = exec_get_one(sql, {'list_id': task[3], 'username': username})
    return count > 0