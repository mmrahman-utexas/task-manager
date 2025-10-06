from src.db.swen610_db_utils import *
import os

def rebuild_tables():
    """Rebuild the SQL tables"""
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