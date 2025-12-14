from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from src.db import swen610_db_utils as db_utils
from src.db import task
from contextlib import asynccontextmanager


from src.api.users import router as users_router
from src.api.tasks import router as tasks_router
from src.api.tasklists import router as tasklists_router
from src.api.tags import router as tags_router
from src.api.groups import router as groups_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    if task.build_tables():   # seed before serving
        task.populate_sample_tables() # Uncomment to populate the database with sample data
    yield                       # app runs

app = FastAPI(lifespan=lifespan)

# Add CORS middleware to allow frontend requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],  # React dev server
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- Hello World ---
@app.get("/")
def root_index():
    return {"message": "Task Manager API"}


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

# Register API routers BEFORE mounting static files
# This ensures API routes take precedence over static file serving
app.include_router(users_router)
app.include_router(tasks_router)
app.include_router(tasklists_router)
app.include_router(tags_router)
app.include_router(groups_router)