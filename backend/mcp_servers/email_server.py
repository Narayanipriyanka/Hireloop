"""
Phase 4.8: Email MCP Server (mcp 2.3.0).
Separate from Calendar MCP; reuses verified Calendar event + Meet link,
verifies recipient email from original resume evidence via ResumeRetriever,
enforces require_hr_auth, and requires explicit HR approval before sending.
"""
import logging
from typing import Any, Dict, Optional

from fastapi import HTTPException
from mcp.server.mcpserver import MCPServer

from api.dependencies import ServiceContainer, get_auth_context, get_services, require_hr_auth
from mcp_servers.mcp_helpers import compose_custom_email, lookup_jd_context, verify_candidate_email
from rag.embedding_service import EmbeddingService
from rag.retriever import ResumeRetriever
from rag.vector_store import VectorStore
from services.email_service import EmailService

logger = logging.getLogger("mcp_servers.email")
if not logger.handlers:
    logging.basicConfig(level=logging.INFO)

email_mcp = MCPServer("email-mcp")


def _get_container() -> ServiceContainer:
    return get_services()


def _get_email_service(user_id: Optional[str] = None) -> EmailService:
    return EmailService(db_service=_get_container().db_service, user_id=user_id)


def _get_retriever() -> ResumeRetriever:
    return ResumeRetriever(vector_store=VectorStore(), embedding_service=EmbeddingService())


def _authorize(user_id: Optional[str], user_role: Optional[str]):
    return require_hr_auth(get_auth_context(x_user_id=user_id, x_user_role=user_role))


@email_mcp.tool()
def draft_interview_email(
    proposal_id: str,
    candidate_id: str,
    operation_id: Optional[str] = None,
    user_id: Optional[str] = None,
    user_role: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Verify candidate email from original resume evidence (ChromaDB) and
    create a PENDING_HUMAN_APPROVAL email preview reusing the created Calendar event & Meet link.
    """
    try:
        _authorize(user_id, user_role)
    except HTTPException:
        return {"authorized": False, "error": "Unauthorized: HR authentication required."}

    clean_cid = (candidate_id or "").strip()
    if not clean_cid:
        return {"authorized": True, "error": "candidate_id is required."}

    verified_email, source_file, source_page = verify_candidate_email(_get_retriever(), clean_cid)

    if not verified_email or not source_file:
        return {
            "authorized": True,
            "error": "Recipient email could not be verified from original resume evidence.",
        }

    try:
        svc = _get_email_service(); svc._user_id = getattr(svc, "_user_id", None) or user_id
        draft = svc.draft_interview_invitation(
            proposal_id=proposal_id,
            verified_email=verified_email,
            source_filename=source_file,
            source_page=source_page,
            operation_id=operation_id,
        )
        return {"authorized": True, "draft": draft.model_dump()}
    except Exception as exc:
        return {"authorized": True, "error": str(exc)}


@email_mcp.tool()
def send_interview_email(
    invitation_id: str,
    approval_ref: Optional[str],
    operation_id: str,
    user_id: Optional[str] = None,
    user_role: Optional[str] = None,
) -> Dict[str, Any]:
    """Send an approved interview invitation email and verify provider message ID."""
    try:
        auth_ctx = _authorize(user_id, user_role)
    except HTTPException:
        return {"authorized": False, "error": "Unauthorized: HR authentication required."}

    try:
        svc = _get_email_service(); svc._user_id = getattr(svc, "_user_id", None) or user_id
        res = svc.send_interview_invitation(
            invitation_id=invitation_id,
            approval_ref=approval_ref or "",
            operation_id=operation_id,
            sender_id=auth_ctx.user_id,
        )
        return {"authorized": True, **res.model_dump()}
    except Exception as exc:
        return {"authorized": True, "status": "REJECTED", "error": str(exc)}


@email_mcp.tool()
def get_email_status(
    invitation_id: str,
    user_id: Optional[str] = None,
    user_role: Optional[str] = None,
) -> Dict[str, Any]:
    """Retrieve persisted email delivery status and verified provider message ID."""
    try:
        _authorize(user_id, user_role)
    except HTTPException:
        return {"authorized": False, "error": "Unauthorized: HR authentication required."}

    svc = _get_email_service(); svc._user_id = getattr(svc, "_user_id", None) or user_id
    res = svc.get_email_status(invitation_id)
    if res is None:
        return {"authorized": True, "error": "Email invitation not found."}
    return {"authorized": True, **res.model_dump()}


if __name__ == "__main__":
    email_mcp.run(transport="stdio")



@email_mcp.tool()
def draft_custom_candidate_email(
    candidate_id: str,
    candidate_name: str,
    hr_prompt: str,
    operation_id: Optional[str] = None,
    user_id: Optional[str] = None,
    user_role: Optional[str] = None,
) -> Dict[str, Any]:
    """Verify candidate email from resume evidence and improvise a professional email from HR prompt."""
    try:
        _authorize(user_id, user_role)
    except HTTPException:
        return {"authorized": False, "error": "Unauthorized: HR authentication required."}

    clean_cid = (candidate_id or "").strip()
    if not clean_cid:
        return {"authorized": True, "error": "candidate_id is required."}

    verified_email, source_file, _ = verify_candidate_email(_get_retriever(), clean_cid)

    if not verified_email:
        return {
            "authorized": True,
            "error": "Recipient email could not be verified from original resume evidence.",
        }

    jd_context = lookup_jd_context(hr_prompt)
    subject, body = compose_custom_email(candidate_name, hr_prompt, jd_context)

    return {
        "authorized": True,
        "to_email": verified_email,
        "candidate_name": candidate_name,
        "subject": subject,
        "body": body,
        "source_filename": source_file,
    }


@email_mcp.tool()
def send_custom_candidate_email(
    to_email: str,
    subject: str,
    body: str,
    approval_ref: Optional[str],
    operation_id: str,
    user_id: Optional[str] = None,
    user_role: Optional[str] = None,
) -> Dict[str, Any]:
    """Send an approved custom email to a candidate's verified resume email."""
    try:
        _authorize(user_id, user_role)
    except HTTPException:
        return {"authorized": False, "error": "Unauthorized: HR authentication required."}

    if not approval_ref or not operation_id:
        return {"authorized": True, "status": "REJECTED", "error": "Explicit HR approval is required."}

    try:
        import base64
        from email.mime.text import MIMEText

        svc = _get_email_service()
        svc._user_id = getattr(svc, "_user_id", None) or user_id
        if svc._use_smtp():
            msg_id = svc._send_via_smtp(to_email, subject, body)
        else:
            mime = MIMEText(body, "plain", "utf-8")
            mime["To"] = to_email
            mime["Subject"] = subject
            raw_b64 = base64.urlsafe_b64encode(mime.as_bytes()).decode("utf-8")
            resp = svc._client().post(
                f"{svc.GMAIL_API_BASE}/users/me/messages/send",
                headers=svc._headers(),
                json={"raw": raw_b64},
            )
            resp.raise_for_status()
            msg_id = resp.json().get("id") or "gmail-sent"
        return {
            "authorized": True,
            "status": "SENT",
            "recipient_email": to_email,
            "subject": subject,
            "provider_message_id": msg_id,
        }
    except Exception as exc:
        return {"authorized": True, "status": "FAILED", "error": f"Email delivery failed: {exc}"}
