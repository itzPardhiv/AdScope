from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.imports.importer import ImportNotFoundError, ImportService, ImportStateError
from app.imports.parser import CSVParseError, MAX_UPLOAD_BYTES
from app.imports.schemas import (
    ImportConfirmRequest,
    ImportConfirmResponse,
    ImportErrorsResponse,
    ImportJobRead,
    ImportListResponse,
    ImportPreviewResponse,
    ImportUploadResponse,
    ImportValidateRequest,
)

router = APIRouter(prefix="/imports", tags=["Imports"])


def get_import_service(db: Session = Depends(get_db)) -> ImportService:
    return ImportService(db)


@router.get("/template")
def download_template() -> Response:
    csv_text = ImportService.build_template_csv()
    return Response(
        content=csv_text,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="adscope_import_template.csv"'},
    )


@router.post("/upload", response_model=ImportUploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_csv(
    file: UploadFile = File(...),
    service: ImportService = Depends(get_import_service),
) -> ImportUploadResponse:
    content = await file.read(MAX_UPLOAD_BYTES + 1)
    try:
        return service.upload_csv(file.filename, content)
    except CSVParseError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.post("/{import_id}/validate", response_model=ImportPreviewResponse)
def validate_import(
    import_id: str,
    payload: ImportValidateRequest,
    service: ImportService = Depends(get_import_service),
) -> ImportPreviewResponse:
    try:
        return service.validate_import(
            import_id=import_id,
            mapping=payload.mapping,
            duplicate_strategy=payload.duplicate_strategy,
        )
    except ImportNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except CSVParseError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.get("/{import_id}/preview", response_model=ImportPreviewResponse)
def preview_import(
    import_id: str,
    service: ImportService = Depends(get_import_service),
) -> ImportPreviewResponse:
    try:
        return service.get_preview(import_id)
    except ImportNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except CSVParseError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.post("/{import_id}/confirm", response_model=ImportConfirmResponse)
def confirm_import(
    import_id: str,
    payload: ImportConfirmRequest,
    service: ImportService = Depends(get_import_service),
) -> ImportConfirmResponse:
    if not payload.confirmed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Explicit confirmation (confirmed=true) is required before importing records.",
        )
    try:
        return service.confirm_import(
            import_id=import_id,
            mapping=payload.mapping,
            duplicate_strategy=payload.duplicate_strategy,
        )
    except ImportNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except (CSVParseError, ImportStateError) as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.get("", response_model=ImportListResponse)
def list_imports(service: ImportService = Depends(get_import_service)) -> ImportListResponse:
    items = service.list_imports()
    return ImportListResponse(items=items, total=len(items))


@router.get("/{import_id}", response_model=ImportJobRead)
def get_import(
    import_id: str,
    service: ImportService = Depends(get_import_service),
) -> ImportJobRead:
    try:
        return service.get_import(import_id)
    except ImportNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.get("/{import_id}/errors", response_model=ImportErrorsResponse)
def get_import_errors(
    import_id: str,
    service: ImportService = Depends(get_import_service),
) -> ImportErrorsResponse:
    try:
        return service.get_errors(import_id)
    except ImportNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc


@router.get("/{import_id}/errors/download")
def download_import_errors(
    import_id: str,
    service: ImportService = Depends(get_import_service),
) -> Response:
    try:
        filename, csv_content = service.build_errors_csv(import_id)
    except ImportNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return Response(
        content=csv_content,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
