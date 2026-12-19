from fastapi import APIRouter

from app.api.v1 import (
    analytics,
    campaigns,
    compare,
    dashboard,
    health,
    imports,
    insights,
    integrations,
    reports,
)

api_v1_router = APIRouter()
api_v1_router.include_router(health.router)
api_v1_router.include_router(dashboard.router)
api_v1_router.include_router(campaigns.router)
api_v1_router.include_router(analytics.router)
api_v1_router.include_router(compare.router)
api_v1_router.include_router(imports.router)
api_v1_router.include_router(insights.router)
api_v1_router.include_router(reports.router)
api_v1_router.include_router(integrations.router)
