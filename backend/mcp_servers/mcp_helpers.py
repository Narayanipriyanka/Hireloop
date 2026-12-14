"""Shared reusable helpers for MCP servers (email verification, JD lookup, email composition)."""
import json as _json
import re
from typing import Optional, Tuple

from rag.retriever import ResumeRetriever

_EMAIL_RE = re.compile(r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+")


def verify_candidate_email(
    retriever: ResumeRetriever, candidate_id: str
) -> Tuple[Optional[str], Optional[str], Optional[int]]:
    """
    Verify candidate email from original resume evidence in ChromaDB.
    Falls back to direct metadata lookup if embedding retrieval fails.
    """
    try:
        chunks = retriever.retrieve(query="email contact", candidate_id=candidate_id, top_k=5)
        for ch in chunks:
            if ch.candidate_id != candidate_id:
                continue
            match = _EMAIL_RE.search(ch.chunk_text)
            if match:
                return match.group(0), ch.source_filename, ch.page_number
    except Exception:
        try:
            res = retriever.vector_store.collection.get(
                where={"candidate_id": candidate_id},
                include=["documents", "metadatas"],
            )
            for doc, meta in zip(res.get("documents") or [], res.get("metadatas") or []):
                match = _EMAIL_RE.search(doc or "")
                if match:
                    m = meta or {}
                    return match.group(0), m.get("source_filename"), m.get("page_number")
        except Exception:
            pass
    return None, None, None


def lookup_jd_context(hr_prompt: str) -> str:
    """Look up matching Job Description details from the operational DB if available."""
    try:
        from services.db_service import DatabaseService

        db = DatabaseService()
        with db.connection() as conn:
            jobs = conn.execute(
                "SELECT title, description_text FROM jobs ORDER BY created_at DESC LIMIT 5"
            ).fetchall()
        q_low = hr_prompt.lower()
        for j_title, j_desc in jobs:
            if j_title and any(w in q_low for w in str(j_title).lower().split() if len(w) >= 3):
                return f"Role: {j_title}\nJob Description Summary: {str(j_desc or '')[:600]}"
        if jobs:
            return f"Role: {jobs[0][0]}\nJob Description Summary: {str(jobs[0][1] or '')[:400]}"
    except Exception:
        pass
    return ""


def compose_custom_email(candidate_name: str, hr_prompt: str, jd_context: str) -> Tuple[str, str]:
    """Build an adaptive fallback email and refine it with Ollama LLM if available."""
    q_low = hr_prompt.lower()
    is_rejection = any(
        k in q_low for k in ("not shortlisted", "rejected", "unsuccessful", "not selected", "regret")
    )
    is_shortlist = (not is_rejection) and any(
        k in q_low for k in ("shortlist", "selected", "congratulat", "next round")
    )

    if is_rejection:
        subject = f"Application Update - {candidate_name}"
        body = (
            f"Dear {candidate_name},\n\n"
            "Thank you for taking the time to apply and share your profile with our recruitment team.\n\n"
            "After careful review of your application against our current role requirements, we regret to inform you "
            "that you have not been shortlisted for further rounds at this stage.\n\n"
            "We truly appreciate your interest in joining us and encourage you to apply for future openings that "
            "match your skills and experience.\n\n"
            "Best regards,\nHR Recruitment Team"
        )
    elif is_shortlist:
        subject = f"Congratulations! Shortlisted for Next Steps - {candidate_name}"
        role_note = f"\n\nRole Details:\n{jd_context}" if jd_context else ""
        body = (
            f"Dear {candidate_name},\n\n"
            "Congratulations! We are pleased to inform you that your profile has been shortlisted for the next stage "
            f"of our selection process.{role_note}\n\n"
            "Our recruitment team was impressed with your background and qualifications. We will be reaching out "
            "shortly with the schedule and details for your upcoming interview round.\n\n"
            "Best regards,\nHR Recruitment Team"
        )
    else:
        subject = f"Application Update - {candidate_name}"
        body = (
            f"Dear {candidate_name},\n\n"
            "We hope you are doing well. We are reaching out with an update regarding your application with our team.\n\n"
            "Our recruitment team will follow up with the next steps shortly.\n\n"
            "Best regards,\nHR Recruitment Team"
        )

    try:
        import ollama
        from services.llm_service import LLMService

        llm = LLMService()
        prompt_text = (
            f"You are an expert HR communications specialist. Write a detailed, warm, professional email to candidate '{candidate_name}'.\n"
            f"HR Instruction: {hr_prompt}\n"
            f"{jd_context}\n\n"
            "Rules:\n"
            "- Do NOT copy or quote the HR instruction verbatim.\n"
            "- If the candidate is shortlisted, congratulate them warmly, mention the role and relevant details from the Job Description if provided, and explain next steps.\n"
            "- If the candidate is NOT shortlisted, politely express regret ('we regret to inform you...'), thank them for applying, and encourage future applications.\n"
            "- Return ONLY valid JSON with keys 'subject' and 'body'."
        )
        resp = ollama.chat(
            model=llm.model,
            messages=[{"role": "user", "content": prompt_text}],
            format="json",
        )
        parsed = _json.loads(LLMService.extract_json_from_text(resp["message"]["content"]))
        if parsed.get("subject") and parsed.get("body"):
            subject = str(parsed["subject"]).strip()
            body = str(parsed["body"]).strip()
    except Exception:
        pass

    return subject, body
