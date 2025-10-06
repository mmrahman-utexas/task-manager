from fastapi import FastAPI, HTTPException
from src.db import swen610_db_utils as db_utils
from src.db import task
from contextlib import asynccontextmanager

@asynccontextmanager
async def lifespan(app: FastAPI):
    task.rebuild_tables()   # seed before serving
    yield                       # app runs

app = FastAPI(lifespan=lifespan)

# --- Hello World ---
@app.get("/")
def hello_world():
    return {'hello' : 'world'}


# --- Management endpoints ---
@app.post("/manage/init")
def init_db():
    try:
        task.rebuild_tables()
        return {"status": "ok"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/manage/version")
def version():
    try:
        row = db_utils.exec_get_one("SELECT VERSION()")
        return {"version": row}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))