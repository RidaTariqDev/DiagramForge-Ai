import re
import httpx
from .config import GEMINI_API_KEY, GEMINI_MODEL

VALID_TYPES = {"flowchart", "class", "sequence", "er", "architecture", "usecase"}

def make_title(prompt: str) -> str:
    clean = re.sub(r"\\s+", " ", prompt).strip()
    return (clean[:48].rstrip() + "...") if len(clean) > 48 else clean.title()

def _system_instruction(kind: str) -> str:
    instructions = {
        "flowchart": """Create a FLOWCHART showing the actual end-to-end process. Include concrete actions from the prompt, decision diamonds for conditional branches, and success/failure paths when relevant. Use flowchart TD. Do not use generic nodes such as 'Process information' unless that exact action is in the prompt.""",
        "class": """Create a UML CLASS DIAGRAM. Identify domain classes explicitly mentioned or clearly required by the described system. Add meaningful attributes and methods, and show relationships with multiplicities where justified. Use classDiagram, not a flowchart.""",
        "sequence": """Create a UML SEQUENCE DIAGRAM. Identify the actual actors, UI/client, services, and data stores involved. Show ordered messages that follow the described scenario, including alternative/optional paths when relevant. Use sequenceDiagram.""",
        "er": """Create an ENTITY-RELATIONSHIP DIAGRAM. Identify data entities, primary keys, useful attributes, and relationships with correct cardinalities. Use erDiagram. Do not output a process flowchart.""",
        "architecture": """Create a SOFTWARE ARCHITECTURE DIAGRAM. Show concrete frontend, backend services, external services, databases, and the direction of communication that the prompt supports. Use flowchart LR and group related components when useful.""",
        "usecase": """Create a UML USE-CASE DIAGRAM. Identify actors and user goals/use cases from the prompt. Use flowchart LR with actors and use-case-shaped nodes (rounded stadiums), and connect actors to the use cases they perform. Do not output a process flowchart."""
    }
    return instructions[kind]

async def generate_gemini(prompt: str, kind: str) -> str:
    if kind not in VALID_TYPES:
        raise ValueError("Unsupported diagram type")
    if not GEMINI_API_KEY:
        raise RuntimeError("Gemini API key is missing. Add GEMINI_API_KEY to backend/.env and restart the backend.")
    system = _system_instruction(kind)
    full_prompt = f"""You are DiagramForge, a precise software-diagram generator.
Return ONLY Mermaid source code. No markdown fences, commentary, title, or explanation.
The first line MUST be the correct Mermaid diagram declaration for the requested type.
Use valid Mermaid syntax supported by Mermaid 11. Keep labels concise and quote labels containing punctuation.
Use only facts in the description or minimal obvious components needed to represent it. Never replace the user's domain with a generic example.
Include enough detail to faithfully represent the described system, but do not invent unrelated features.

Requested diagram type: {kind}
Diagram-specific requirements: {system}

User's system description:
{prompt}

Before returning, check that every node, participant, entity, class, and relationship is relevant to the user's description and that the Mermaid syntax is valid."""
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent"
    async with httpx.AsyncClient(timeout=60) as client:
        response = await client.post(
            url,
            params={"key": GEMINI_API_KEY},
            json={
                "systemInstruction": {"parts": [{"text": "You generate accurate Mermaid diagrams. Output Mermaid source only."}]},
                "contents": [{"role": "user", "parts": [{"text": full_prompt}]}],
                "generationConfig": {"temperature": 0.15, "maxOutputTokens": 3500}
            }
        )
        if response.is_error:
            try:
                detail = response.json().get("error", {}).get("message", response.text[:500])
            except Exception:
                detail = response.text[:500]
            raise RuntimeError(f"Gemini API returned HTTP {response.status_code}: {detail}")
        data = response.json()
    try:
        raw = data["candidates"][0]["content"]["parts"][0]["text"].strip()
    except (KeyError, IndexError, TypeError):
        raise RuntimeError("Gemini returned an empty or unexpected response. Try a more detailed prompt.")
    raw = re.sub(r"^```(?:mermaid)?\\s*", "", raw, flags=re.I)
    raw = re.sub(r"\\s*```$", "", raw).strip()
    first = raw.splitlines()[0].strip().lower() if raw else ""
    expected = {
        "flowchart": ("flowchart", "graph "),
        "class": ("classdiagram",),
        "sequence": ("sequencediagram",),
        "er": ("erdiagram",),
        "architecture": ("flowchart", "graph "),
        "usecase": ("flowchart", "graph ")
    }[kind]
    if not raw or not any(first.startswith(x) for x in expected):
        raise RuntimeError(f"Gemini returned the wrong diagram format for {kind}. Please regenerate.")
    return raw
