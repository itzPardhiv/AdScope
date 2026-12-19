"""Hardened CSV parsing and sanitization utilities."""

from dataclasses import dataclass
import csv
import io
import os
import re
from pathlib import PurePath
import pandas as pd

MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB hard cap
MAX_ROWS = 50_000
ALLOWED_DELIMITERS = [",", ";", "\t", "|"]
FORMULA_PREFIXES = ("=", "+", "-", "@", "\t", "\r")


class CSVParseError(ValueError):
    """Raised when an uploaded CSV file fails safety or syntax checks."""


def sanitize_filename(raw_filename: str | None) -> str:
    """Strip directory traversal components and dangerous characters."""
    name = PurePath(raw_filename or "upload.csv").name
    cleaned = re.sub(r"[^A-Za-z0-9._-]", "_", name).strip("._")
    if not cleaned:
        cleaned = "upload.csv"
    if not cleaned.lower().endswith(".csv"):
        cleaned = f"{cleaned}.csv"
    return cleaned[:200]


def neutralize_csv_cell(value: object) -> str:
    """Neutralize spreadsheet formula injection on exported CSV cells."""
    if value is None:
        return ""
    text = str(value)
    if text and text[0] in FORMULA_PREFIXES:
        return f"'{text}"
    return text


def decode_csv_bytes(raw: bytes) -> str:
    """Decode raw bytes safely, rejecting binary files and invalid encodings."""
    if not raw or not raw.strip():
        raise CSVParseError("Uploaded file is empty.")
    if len(raw) > MAX_UPLOAD_BYTES:
        raise CSVParseError(f"File exceeds maximum allowed size of {MAX_UPLOAD_BYTES // (1024 * 1024)} MB.")
    if b"\x00" in raw[:4096]:
        raise CSVParseError("Binary file detected. Please upload a plain-text UTF-8 CSV file.")

    for encoding in ("utf-8-sig", "utf-8"):
        try:
            return raw.decode(encoding)
        except UnicodeDecodeError:
            continue
    raise CSVParseError("File encoding is not valid UTF-8. Please re-save the CSV as UTF-8 and retry.")


def detect_delimiter(sample_text: str) -> str:
    """Sniff CSV delimiter safely across standard separators."""
    try:
        dialect = csv.Sniffer().sniff(sample_text[:4096], delimiters="".join(ALLOWED_DELIMITERS))
        if dialect.delimiter in ALLOWED_DELIMITERS:
            return dialect.delimiter
    except csv.Error:
        pass
    # Fallback: pick delimiter with highest count in header line
    first_line = sample_text.splitlines()[0] if sample_text.splitlines() else ""
    best = max(ALLOWED_DELIMITERS, key=lambda d: first_line.count(d))
    return best if first_line.count(best) > 0 else ","


@dataclass
class ParsedCSV:
    headers: list[str]
    rows: list[dict[str, str]]
    delimiter: str
    total_rows: int


def parse_csv_bytes(raw: bytes) -> ParsedCSV:
    """Parse raw CSV bytes into clean string headers and row dicts using Pandas."""
    text = decode_csv_bytes(raw)
    delimiter = detect_delimiter(text)

    try:
        df = pd.read_csv(
            io.StringIO(text),
            sep=delimiter,
            dtype=str,
            keep_default_na=False,
            skip_blank_lines=True,
        )
    except Exception as exc:
        raise CSVParseError(f"Malformed CSV structure: {exc}") from exc

    headers = [str(c).strip() for c in df.columns]
    if not headers or all(not h or h.startswith("Unnamed:") for h in headers):
        raise CSVParseError("CSV file is missing a valid header row.")
    if len(headers) != len(set(headers)):
        raise CSVParseError("CSV file contains duplicate column header names.")

    df.columns = headers
    if len(df) == 0:
        raise CSVParseError("CSV file contains a header row but no data records.")
    if len(df) > MAX_ROWS:
        raise CSVParseError(f"CSV file exceeds maximum allowed row count ({MAX_ROWS:,} rows).")

    rows: list[dict[str, str]] = []
    for record in df.to_dict(orient="records"):
        rows.append({str(k): str(v).strip() for k, v in record.items()})

    return ParsedCSV(
        headers=headers,
        rows=rows,
        delimiter=delimiter,
        total_rows=len(rows),
    )


def read_stored_file(file_path: str) -> bytes:
    if not file_path or not os.path.exists(file_path):
        raise CSVParseError("Stored CSV file is missing. Please upload the file again.")
    with open(file_path, "rb") as f:
        return f.read()
