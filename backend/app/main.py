from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from .config import FRONTEND_ORIGIN
from .auth import get_current_user
from .schemas import GenerateRequest, GenerateResponse
from .workers import run_workers
from .generator import make_title, generate_gemini

app = FastAPI(title="DiagramForge API", version="1.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_ORIGIN, "http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def root():
    return {"name": "DiagramForge API", "status": "running"}

@app.get("/api/health")
def health():
    return {"status": "healthy"}

@app.post("/api/diagrams/generate", response_model=GenerateResponse)
async def generate(body: GenerateRequest, user=Depends(get_current_user)):
    state, log = run_workers(body.prompt, body.diagram_type)
    try:
        code = await generate_gemini(body.prompt, body.diagram_type)
    except Exception as exc:
        log.append({
            "worker": "AI generation",
            "action": str(exc),
            "status": "Failed"
        })
        raise HTTPException(status_code=502, detail=f"AI generation failed: {exc}")
    log.append({
        "worker": "Diagram assembly",
        "action": f"Generated prompt-specific {body.diagram_type} Mermaid source",
        "status": "Completed"
    })
    return GenerateResponse(
        title=make_title(body.prompt),
        diagram_type=body.diagram_type,
        mermaid_code=code,
        execution_log=log,
        generated_by="gemini"
    )
