"""Professional CSV and PDF report generator backed by live analytics queries."""

import csv
import io
from datetime import date, datetime, timezone
from decimal import Decimal
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.imports.parser import neutralize_csv_cell
from app.schemas.analytics import AnalyticsOverviewResponse, CampaignAnalyticsRow


def generate_report_csv(
    *,
    title: str,
    overview: AnalyticsOverviewResponse,
    campaigns: list[CampaignAnalyticsRow],
) -> str:
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["AdScope Report", neutralize_csv_cell(title)])
    writer.writerow(["Date Range", f"{overview.start_date} to {overview.end_date}"])
    writer.writerow(["Currency", overview.currency])
    writer.writerow(["Generated At (UTC)", datetime.now(timezone.utc).isoformat()])
    writer.writerow([])
    writer.writerow(
        [
            "Campaign ID",
            "Campaign Name",
            "Platform",
            "Type",
            "Status",
            "Objective",
            "Data Source",
            "Impressions",
            "Clicks",
            "Cost",
            "CTR (%)",
            "CPC",
            "CPM",
            "Conversions",
            "Conv. Rate (%)",
            "CPA",
            "Conversion Value",
            "ROAS",
        ]
    )
    for c in campaigns:
        m = c.metrics
        writer.writerow(
            [
                neutralize_csv_cell(c.campaign_id),
                neutralize_csv_cell(c.name),
                neutralize_csv_cell(c.platform),
                neutralize_csv_cell(c.campaign_type),
                neutralize_csv_cell(c.status),
                neutralize_csv_cell(c.objective),
                neutralize_csv_cell(c.data_source),
                m.impressions,
                m.clicks,
                str(m.cost),
                str(m.ctr),
                str(m.cpc),
                str(m.cpm),
                str(m.conversions),
                str(m.conversion_rate),
                str(m.cpa),
                str(m.conversion_value),
                str(m.roas),
            ]
        )
    return buf.getvalue()


def generate_report_pdf(
    *,
    title: str,
    overview: AnalyticsOverviewResponse,
    campaigns: list[CampaignAnalyticsRow],
    insights_count: int = 0,
) -> bytes:
    """Render a clean executive PDF report using ReportLab."""
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=letter,
        leftMargin=0.6 * inch,
        rightMargin=0.6 * inch,
        topMargin=0.6 * inch,
        bottomMargin=0.6 * inch,
    )
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "AdScopeTitle",
        parent=styles["Heading1"],
        fontSize=16,
        textColor=colors.HexColor("#101319"),
        spaceAfter=4,
    )
    sub_style = ParagraphStyle(
        "AdScopeSub",
        parent=styles["Normal"],
        fontSize=9,
        textColor=colors.HexColor("#556274"),
        spaceAfter=14,
    )
    section_style = ParagraphStyle(
        "AdScopeSection",
        parent=styles["Heading2"],
        fontSize=11,
        textColor=colors.HexColor("#191F28"),
        spaceBefore=12,
        spaceAfter=6,
    )

    t = overview.totals
    elements = [
        Paragraph(f"AdScope — {title}", title_style),
        Paragraph(
            f"Period: {overview.start_date} to {overview.end_date} · Currency: {overview.currency} · "
            f"Generated {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}",
            sub_style,
        ),
        Paragraph("Executive KPI Summary", section_style),
    ]

    kpi_table = Table(
        [
            ["Spend", "Impressions", "Clicks", "CTR", "Conversions", "CPA", "ROAS"],
            [
                f"{t.cost:,.2f} {overview.currency}",
                f"{t.impressions:,}",
                f"{t.clicks:,}",
                f"{t.ctr}%",
                f"{t.conversions}",
                f"{t.cpa} {overview.currency}",
                f"{t.roas}x",
            ],
        ],
        colWidths=[1.15 * inch, 1.0 * inch, 0.85 * inch, 0.7 * inch, 0.95 * inch, 1.05 * inch, 0.8 * inch],
    )
    kpi_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#191F28")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#E6EDF5")),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("ALIGN", (0, 0), (-1, -1), "RIGHT"),
                ("ALIGN", (0, 0), (0, -1), "LEFT"),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    elements.append(kpi_table)
    elements.append(Spacer(1, 10))
    elements.append(Paragraph("Campaign Performance Overview", section_style))

    rows = [["Campaign", "Platform", "Source", "Spend", "Conv.", "CPA", "ROAS"]]
    for c in campaigns[:20]:
        rows.append(
            [
                c.name[:34],
                c.platform,
                c.data_source,
                f"{c.metrics.cost:,.2f}",
                f"{c.metrics.conversions}",
                f"{c.metrics.cpa}",
                f"{c.metrics.roas}x",
            ]
        )

    camp_table = Table(
        rows,
        colWidths=[2.35 * inch, 0.95 * inch, 0.7 * inch, 0.9 * inch, 0.6 * inch, 0.75 * inch, 0.65 * inch],
    )
    camp_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#202733")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#E6EDF5")),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 7.5),
                ("ALIGN", (3, 0), (-1, -1), "RIGHT"),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#CBD5E1")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    elements.append(camp_table)
    elements.append(Spacer(1, 12))
    elements.append(Paragraph("Methodology & Provenance", section_style))
    elements.append(
        Paragraph(
            f"All derived KPIs (CTR, CPC, CPM, CVR, CPA, ROAS) are computed using Decimal precision from atomic daily records. "
            f"Active open insights in workspace: {insights_count}. DEMO records are explicitly tagged in the Source column.",
            sub_style,
        )
    )

    doc.build(elements)
    return buf.getvalue()
