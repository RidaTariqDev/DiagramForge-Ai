# DiagramForge AI

React + Vite + Tailwind + Mermaid frontend, FastAPI backend, Supabase Auth/PostgreSQL, and Gemini diagram generation.

## 1. Security first
The ZIP you supplied contained local `.env` files. This repaired ZIP excludes all secrets. Rotate the Gemini API key from the uploaded archive before using this project. If the Supabase key was a service-role/secret key, rotate it too. Only use a Supabase publishable/anon key in the frontend and backend auth configuration.

## 2. Supabase
1. Open your Supabase project.
2. Open SQL Editor.
3. Run the complete `supabase/schema.sql` file.
4. In Authentication > Providers, enable Email.
5. In Authentication URL configuration, allow `http://localhost:5173` while developing.

## 3. Environment files
Copy `backend/.env.example` to `backend/.env` and fill in your values:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `GEMINI_API_KEY`
- `GEMINI_MODEL=gemini-2.5-flash`

Copy `frontend/.env.example` to `frontend/.env` and fill in:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_API_URL=http://localhost:8000`

Do not paste API keys into source code or commit `.env` files.

## 4. Run backend
```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```
Backend health: http://127.0.0.1:8000/api/health

## 5. Run frontend
Open a second terminal:
```powershell
cd frontend
npm install
npm run dev
```
Open http://localhost:5173.

## Implemented in this revision
- Gemini-only generation. No generic fallback diagram is silently returned.
- Diagram-type-specific instructions for Flowchart, UML Class, Sequence, ER, Architecture and Use Case.
- Clear API errors when Gemini fails or returns the wrong diagram declaration.
- Supabase sign-up/sign-in, dashboard, create, editor, saved projects, version history, OS execution monitor, profile/settings view.
- Save to Supabase as an editable diagram and create a version snapshot.
- Download PNG, SVG and Mermaid source from the create preview and editor.
- Worker execution trace saved with diagrams.

## Important limitations
- AI-generated content can still contain semantic mistakes. Review the preview and Mermaid source, then edit and save. The prompt is constrained by diagram type, but it cannot guarantee perfect modelling.
- The profile/settings screen currently displays account details; password reset and profile editing are not implemented.
- OS execution screen displays the worker traces saved with generated diagrams. It is not a live operating-system process monitor.
- This is a course-project MVP, not a production release.


## Visual diagram editing

Open **My Diagrams**, select a saved flowchart, and use the **Visual editor**.
You can drag nodes, select a node to edit its label and shape, add nodes,
connect nodes, and delete selected nodes. Use **Save changes** to persist the
updated Mermaid source and create a version snapshot. The **Edit Mermaid source**
toggle remains available for precise text editing.

The visual node canvas currently supports Mermaid flowcharts. UML class,
sequence, ER, architecture, and use-case diagrams remain editable through the
Mermaid source editor; their specialized visual editing controls are not yet
implemented. The canvas parser targets ordinary Mermaid flowchart node and
arrow syntax, so inspect the source after editing more advanced flowchart
features such as subgraphs, styling directives, or complex edge syntax.
