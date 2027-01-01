from concurrent.futures import ThreadPoolExecutor
from threading import Lock
import re
_state_lock=Lock()
def run_workers(prompt:str,diagram_type:str):
    shared={"requirements":[],"entities":[],"relationships":[],"validation":None}
    events=[]
    def record(worker,action,status="Completed"):
        with _state_lock: events.append({"worker":worker,"action":action,"status":status})
    def requirements():
        words=[w.strip(".,!?") for w in prompt.split() if len(w.strip(".,!?"))>3][:12]
        with _state_lock: shared["requirements"]=words
        record("Worker 1 · Requirement extraction",f"Extracted {len(words)} requirement keywords")
    def entities():
        found=[x.title() for x in ["user","admin","student","system","database","payment","course","order"] if x in prompt.lower()]
        if not found: found=["User","System","Database"]
        with _state_lock: shared["entities"]=found
        record("Worker 2 · Entity identification",f"Identified {len(found)} candidate entities")
    def relationships():
        parts=[x.strip() for x in re.split(r",| and ",prompt) if x.strip()][:8]
        with _state_lock: shared["relationships"]=parts
        record("Worker 3 · Relationship generation",f"Prepared {len(parts)} relationship hints")
    def validate():
        valid=diagram_type in {"flowchart","class","sequence","er","architecture","usecase"}
        with _state_lock: shared["validation"]={"valid":valid,"diagram_type":diagram_type}
        record("Worker 4 · Syntax validation","Diagram request validated")
    with ThreadPoolExecutor(max_workers=4,thread_name_prefix="diagramforge") as pool:
        futures=[pool.submit(fn) for fn in [requirements,entities,relationships,validate]]
        for f in futures:f.result()
    with _state_lock:return dict(shared),list(events)
