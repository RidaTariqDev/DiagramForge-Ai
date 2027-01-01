from pydantic import BaseModel,Field
from typing import Literal
DiagramType=Literal["flowchart","class","sequence","er","architecture","usecase"]
class GenerateRequest(BaseModel):
    prompt:str=Field(min_length=8,max_length=5000)
    diagram_type:DiagramType="flowchart"
class GenerateResponse(BaseModel):
    title:str
    diagram_type:str
    mermaid_code:str
    execution_log:list[dict]
    generated_by:str
