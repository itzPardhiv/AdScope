from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.integrations.google_ads import GoogleAdsNotConfiguredError, GoogleAdsProvider
from app.models.operations import SyncHistory

router = APIRouter(prefix="/integrations", tags=["Integrations"])
_google_provider = GoogleAdsProvider()


@router.get("")
def list_integrations(db: Session = Depends(get_db)) -> dict:
    gads = _google_provider.get_status()
    history_rows = (
        db.execute(select(SyncHistory).order_by(SyncHistory.started_at.desc()).limit(25))
        .scalars()
        .all()
    )
    return {
        "integrations": [
            {
                "id": "google-ads",
                "name": "Google Ads",
                "provider": "google_ads_api",
                "configured": gads.configured,
                "connected": gads.connected,
                "status": gads.status,
                "message": gads.message,
                "missing_requirements": gads.missing_requirements,
                "last_sync_at": None,
            }
        ],
        "sync_history": [
            {
                "id": h.id,
                "integration_id": h.integration_id,
                "started_at": h.started_at.isoformat(),
                "duration_sec": h.duration_sec,
                "records_processed": h.records_processed,
                "status": h.status,
                "message": h.message,
            }
            for h in history_rows
        ],
    }


@router.post("/google-ads/oauth/start")
def start_google_ads_oauth(
    redirect_uri: str = Query(default="http://localhost:8000/api/v1/integrations/google-ads/callback"),
) -> dict:
    state = _google_provider.generate_oauth_state()
    try:
        auth_url = _google_provider.build_oauth_authorization_url(state=state, redirect_uri=redirect_uri)
    except GoogleAdsNotConfiguredError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    return {"authorization_url": auth_url, "state": state}


@router.post("/google-ads/sync")
def sync_google_ads() -> dict:
    gads = _google_provider.get_status()
    if not gads.connected:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Cannot sync: Google Ads is not connected. Missing: {', '.join(gads.missing_requirements)}",
        )
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="Live GAQL sync requires approved Google Ads developer token and `google-ads` package.",
    )
