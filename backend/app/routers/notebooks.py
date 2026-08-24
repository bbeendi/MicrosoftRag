"""
Notebooks router — CRUD.
"""
from fastapi import APIRouter, HTTPException
from app.db import get_connection
from app.models.schemas import NotebookCreate, NotebookOut

router = APIRouter(prefix="/notebooks", tags=["notebooks"])


@router.post("", response_model=NotebookOut, status_code=201)
def create_notebook(payload: NotebookCreate):
    conn = get_connection()
    cur = conn.execute(
        "INSERT INTO notebooks (name) VALUES (?) RETURNING id, name, created_at",
        (payload.name,),
    )
    row = cur.fetchone()
    conn.commit()
    conn.close()
    return dict(row)


@router.get("", response_model=list[NotebookOut])
def list_notebooks():
    conn = get_connection()
    rows = conn.execute(
        "SELECT id, name, created_at FROM notebooks ORDER BY created_at DESC"
    ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


@router.get("/{notebook_id}", response_model=NotebookOut)
def get_notebook(notebook_id: int):
    conn = get_connection()
    row = conn.execute(
        "SELECT id, name, created_at FROM notebooks WHERE id = ?", (notebook_id,)
    ).fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Notebook bulunamadı")
    return dict(row)


@router.delete("/{notebook_id}", status_code=204)
def delete_notebook(notebook_id: int):
    conn = get_connection()
    conn.execute("DELETE FROM notebooks WHERE id = ?", (notebook_id,))
    conn.commit()
    conn.close()
