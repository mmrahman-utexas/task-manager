from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from src.db import swen610_db_utils as db_utils
from src.db import task
from contextlib import asynccontextmanager
from fastapi.middleware.cors import CORSMiddleware


from src.api.users import router as users_router
from src.api.tasks import router as tasks_router
from src.api.tasklists import router as tasklists_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    task.rebuild_tables()   # seed before serving
    yield                       # app runs

app = FastAPI(lifespan=lifespan)

origins = [
    "http://localhost:5173"
]

# Add CORS middleware to allow frontend requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify exact origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API routers FIRST (before static files)
app.include_router(users_router)
app.include_router(tasks_router)
app.include_router(tasklists_router)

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

# Mount static files LAST (so it doesn't override API routes)
app.mount("/", StaticFiles(directory="public", html=True), name="public")