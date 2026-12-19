from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session
from typing import Literal

from app.database.session import get_db
from app.models.operations import Insight
from app.services.anomaly_service import AnomalyService

router = APIRouter(prefix="/insights", tags=["Insights"])


class InsightStatusUpdate(BaseModel):
    status: Literal["open", "acknowledged", "dismissed", "resolved"]


def _serialize(ins: Insight) -> dict:
    return {
        "id": ins.id,
        "campaign_id": ins.campaign_id,
        "severity": ins.severity,
        "category": ins.category,
        "title": ins.title,
        "summary": ins.summary,
        "evidence": ins.evidence,
        "recommendation": ins.recommendation,
        "status": ins.status,
        "detected_at": ins.detected_at.isoformat(),
        "data_source": ins.data_source,
    }


@router.get("")
def list_insights(
    severity: str | None = Query(default=None),
    campaign_id: str | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
) -> dict:
    stmt = select(Insight)
    if severity and severity != "all":
        stmt = stmt.where(Insight.severity == severity)
    if campaign_id:
        stmt = stmt.where(Insight.campaign_id == campaign_id)
    if status_filter and status_filter != "all":
        stmt = stmt.where(Insight.status == status_filter)
    rows = db.execute(stmt.order_by(Insight.detected_at.desc())).scalars().all()
    return {"total": len(rows), "items": [_serialize(r) for r in rows]}


@router.post("/detect", status_code=status.HTTP_200_OK)
def run_anomaly_detection(db: Session = Depends(get_db)) -> dict:
    service = AnomalyService(db)
    created = service.run_detection()
    return {
        "detected_count": len(created),
        "items": [_serialize(r) for r in created],
    }


@router.patch("/{insight_id}")
def update_insight_status(
    insight_id: str,
    payload: InsightStatusUpdate,
    db: Session = Depends(get_db),
) -> dict:
    ins = db.get(Insight, insight_id)
    if not ins:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Insight not found")
    ins.status = payload.status
    db.add(ins)
    db.commit()
    db.refresh(ins)
    return _serialize(ins)
