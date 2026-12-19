from datetime import date
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session
from typing import Literal

from app.database.session import get_db
from app.models.operations import Insight, Report
from app.reports.generator import generate_report_csv, generate_report_pdf
from app.repositories.campaign_repo import CampaignRepository
from app.repositories.metrics_repo import MetricsRepository
from app.services.analytics_service import AnalyticsService

router = APIRouter(prefix="/reports", tags=["Reports"])


class ReportCreateRequest(BaseModel):
    title: str = Field(min_length=2, max_length=240)
    report_type: str = "executive_summary"
    output_format: Literal["CSV", "PDF"] = "PDF"
    date_range_preset: str = "30d"
    platform: str | None = None


def _serialize(r: Report) -> dict:
    return {
        "id": r.id,
        "title": r.title,
        "report_type": r.report_type,
        "schedule": r.schedule,
        "output_format": r.output_format,
        "date_range_preset": r.date_range_preset,
        "status": r.status,
        "filters_json": r.filters_json,
        "data_source": r.data_source,
        "created_at": r.created_at.isoformat(),
    }


def _preset_to_days(preset: str) -> int:
    return {"7d": 7, "14d": 14, "30d": 30, "90d": 90}.get(preset, 30)


@router.get("")
def list_reports(db: Session = Depends(get_db)) -> dict:
    rows = db.execute(select(Report).order_by(Report.created_at.desc())).scalars().all()
    return {"total": len(rows), "items": [_serialize(r) for r in rows]}


@router.post("", status_code=status.HTTP_201_CREATED)
def create_report(payload: ReportCreateRequest, db: Session = Depends(get_db)) -> dict:
    report = Report(
        id=str(uuid.uuid4()),
        title=payload.title,
        report_type=payload.report_type,
        schedule="one_time",
        output_format=payload.output_format,
        date_range_preset=payload.date_range_preset,
        status="ready",
        filters_json={"platform": payload.platform} if payload.platform else None,
        data_source="LIVE_QUERY",
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return _serialize(report)


@router.get("/{report_id}/export")
def export_report(
    report_id: str,
    fmt: Literal["csv", "pdf"] = Query(default="pdf", alias="format"),
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    db: Session = Depends(get_db),
) -> Response:
    report = db.get(Report, report_id)
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")

    days = _preset_to_days(report.date_range_preset)
    platform = (report.filters_json or {}).get("platform")
    service = AnalyticsService(MetricsRepository(db), CampaignRepository(db))
    overview = service.get_overview(start_date=start_date, end_date=end_date, days=days)
    campaigns_res = service.get_campaign_analytics(
        start_date=start_date,
        end_date=end_date,
        days=days,
        platform=platform,
        page=1,
        page_size=200,
    )
    open_insights = len(
        db.execute(select(Insight.id).where(Insight.status == "open")).scalars().all()
    )

    if fmt == "csv":
        csv_text = generate_report_csv(
            title=report.title,
            overview=overview,
            campaigns=campaigns_res.items,
        )
        return Response(
            content=csv_text,
            media_type="text/csv; charset=utf-8",
            headers={"Content-Disposition": f'attachment; filename="adscope_{report_id[:8]}.csv"'},
        )

    pdf_bytes = generate_report_pdf(
        title=report.title,
        overview=overview,
        campaigns=campaigns_res.items,
        insights_count=open_insights,
    )
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="adscope_{report_id[:8]}.pdf"'},
    )


@router.delete("/{report_id}")
def delete_report(report_id: str, db: Session = Depends(get_db)) -> dict:
    report = db.get(Report, report_id)
    if not report:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report not found")
    db.delete(report)
    db.commit()
    return {"deleted": report_id}
