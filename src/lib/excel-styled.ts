import XLSX from "xlsx-js-style";

type CellStyle = Record<string, unknown>;

const BORDER_PINK = {
  top: { style: "thin", color: { rgb: "FBCFE8" } },
  bottom: { style: "thin", color: { rgb: "FBCFE8" } },
  left: { style: "thin", color: { rgb: "FBCFE8" } },
  right: { style: "thin", color: { rgb: "FBCFE8" } },
};

const TITLE_STYLE: CellStyle = {
  fill: { fgColor: { rgb: "EC4899" } },
  font: { name: "Calibri", sz: 14, bold: true, color: { rgb: "FFFFFF" } },
  alignment: { horizontal: "center", vertical: "center" },
};

const SUBTITLE_STYLE: CellStyle = {
  fill: { fgColor: { rgb: "E0F2FE" } },
  font: { name: "Calibri", sz: 10, italic: true, color: { rgb: "0369A1" } },
  alignment: { horizontal: "center", vertical: "center" },
};

const HEADER_STYLE: CellStyle = {
  fill: { fgColor: { rgb: "F43F5E" } },
  font: { name: "Calibri", sz: 11, bold: true, color: { rgb: "FFFFFF" } },
  alignment: { horizontal: "center", vertical: "center" },
  border: {
    top: { style: "thin", color: { rgb: "FDA4AF" } },
    bottom: { style: "medium", color: { rgb: "BE123C" } },
    left: { style: "thin", color: { rgb: "FDA4AF" } },
    right: { style: "thin", color: { rgb: "FDA4AF" } },
  },
};

function rowFillRgb(rank: number, idx: number): { bg: string; text?: string; bold?: boolean } {
  if (rank === 1) return { bg: "FEF3C7", text: "B45309", bold: true }; // Gold
  if (rank === 2) return { bg: "E0F2FE", text: "0369A1", bold: true }; // Sky Blue
  if (rank === 3) return { bg: "FCE7F3", text: "BE185D", bold: true }; // Lotus Pink
  return { bg: idx % 2 === 0 ? "FFFFFF" : "FFF1F2" };
}

function setCell(
  ws: XLSX.WorkSheet,
  r: number,
  c: number,
  v: string | number,
  s: CellStyle
) {
  const addr = XLSX.utils.encode_cell({ r, c });
  ws[addr] = { v, t: typeof v === "number" ? "n" : "s", s };
}

export type RankedStudentExport = {
  fullName: string;
  teamName: string;
  points: number;
  praises: number;
  reminders: number;
};

export type RankedTeamExport = {
  name: string;
  count: number;
  points: number;
  praises: number;
  reminders: number;
};

/**
 * Exports a colorful, Lotus-Pastel styled 2-sheet Excel workbook for Class Ranking.
 */
export function exportStyledRankingWorkbook({
  className,
  periodLabel,
  students,
  teams,
}: {
  className: string;
  periodLabel: string;
  students: RankedStudentExport[];
  teams: RankedTeamExport[];
}) {
  const wb = XLSX.utils.book_new();
  const dateStr = new Date().toLocaleDateString("vi-VN");

  // --- Sheet 1: Xếp hạng Cá nhân ---
  const ws1: XLSX.WorkSheet = {};
  const headers1 = ["Hạng", "Họ và tên", "Tổ", "Điểm", "Lượt khen", "Nhắc nhở"];

  setCell(ws1, 0, 0, `BẢNG XẾP HẠNG THI ĐUA LỚP ${className.toUpperCase()} · ${periodLabel.toUpperCase()}`, TITLE_STYLE);
  for (let c = 1; c < 6; c++) setCell(ws1, 0, c, "", TITLE_STYLE);

  setCell(
    ws1,
    1,
    0,
    `Trường THPT Lộc Ninh  •  Xuất ngày ${dateStr}  •  Tổng số học sinh: ${students.length}`,
    SUBTITLE_STYLE
  );
  for (let c = 1; c < 6; c++) setCell(ws1, 1, c, "", SUBTITLE_STYLE);

  headers1.forEach((h, c) => setCell(ws1, 3, c, h, HEADER_STYLE));

  students.forEach((s, i) => {
    const r = 4 + i;
    const rank = i + 1;
    const theme = rowFillRgb(rank, i);
    const baseStyle = (align: "left" | "center" | "right", extraColor?: string, forceBold = false): CellStyle => ({
      fill: { fgColor: { rgb: theme.bg } },
      font: {
        name: "Calibri",
        sz: 11,
        bold: forceBold || Boolean(theme.bold),
        color: { rgb: extraColor ?? theme.text ?? "1E293B" },
      },
      alignment: { horizontal: align, vertical: "center" },
      border: BORDER_PINK,
    });

    setCell(ws1, r, 0, rank, baseStyle("center"));
    setCell(ws1, r, 1, s.fullName, baseStyle("left"));
    setCell(ws1, r, 2, s.teamName, baseStyle("center"));
    setCell(
      ws1,
      r,
      3,
      s.points,
      baseStyle("right", s.points > 0 ? "047857" : s.points < 0 ? "BE123C" : undefined, true)
    );
    setCell(ws1, r, 4, s.praises, baseStyle("center", s.praises > 0 ? "0369A1" : undefined));
    setCell(ws1, r, 5, s.reminders, baseStyle("center", s.reminders > 0 ? "BE123C" : undefined));
  });

  const lastRow1 = Math.max(4, 3 + students.length);
  ws1["!ref"] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: lastRow1, c: 5 } });
  ws1["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 5 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 5 } },
  ];
  ws1["!cols"] = [
    { wch: 8 },
    { wch: 28 },
    { wch: 14 },
    { wch: 12 },
    { wch: 13 },
    { wch: 13 },
  ];
  ws1["!rows"] = [
    { hpt: 32 },
    { hpt: 22 },
    { hpt: 8 },
    { hpt: 26 },
    ...students.map(() => ({ hpt: 22 })),
  ];
  XLSX.utils.book_append_sheet(wb, ws1, "XepHang_CaNhan");

  // --- Sheet 2: Xếp hạng Tổ ---
  const ws2: XLSX.WorkSheet = {};
  const headers2 = ["Hạng", "Tên tổ", "Sĩ số", "Tổng điểm", "Lượt khen", "Nhắc nhở"];

  setCell(ws2, 0, 0, `XẾP HẠNG CÁC TỔ LỚP ${className.toUpperCase()} · ${periodLabel.toUpperCase()}`, TITLE_STYLE);
  for (let c = 1; c < 6; c++) setCell(ws2, 0, c, "", TITLE_STYLE);

  setCell(ws2, 1, 0, `Trường THPT Lộc Ninh  •  Xuất ngày ${dateStr}`, SUBTITLE_STYLE);
  for (let c = 1; c < 6; c++) setCell(ws2, 1, c, "", SUBTITLE_STYLE);

  headers2.forEach((h, c) => setCell(ws2, 3, c, h, HEADER_STYLE));

  teams.forEach((t, i) => {
    const r = 4 + i;
    const rank = i + 1;
    const theme = rowFillRgb(rank, i);
    const baseStyle = (align: "left" | "center" | "right", extraColor?: string, forceBold = false): CellStyle => ({
      fill: { fgColor: { rgb: theme.bg } },
      font: {
        name: "Calibri",
        sz: 11,
        bold: forceBold || Boolean(theme.bold),
        color: { rgb: extraColor ?? theme.text ?? "1E293B" },
      },
      alignment: { horizontal: align, vertical: "center" },
      border: BORDER_PINK,
    });

    setCell(ws2, r, 0, rank, baseStyle("center"));
    setCell(ws2, r, 1, t.name, baseStyle("left"));
    setCell(ws2, r, 2, t.count, baseStyle("center"));
    setCell(
      ws2,
      r,
      3,
      t.points,
      baseStyle("right", t.points > 0 ? "047857" : t.points < 0 ? "BE123C" : undefined, true)
    );
    setCell(ws2, r, 4, t.praises, baseStyle("center", t.praises > 0 ? "0369A1" : undefined));
    setCell(ws2, r, 5, t.reminders, baseStyle("center", t.reminders > 0 ? "BE123C" : undefined));
  });

  const lastRow2 = Math.max(4, 3 + teams.length);
  ws2["!ref"] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: lastRow2, c: 5 } });
  ws2["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 5 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 5 } },
  ];
  ws2["!cols"] = [
    { wch: 8 },
    { wch: 22 },
    { wch: 10 },
    { wch: 14 },
    { wch: 13 },
    { wch: 13 },
  ];
  ws2["!rows"] = [
    { hpt: 32 },
    { hpt: 22 },
    { hpt: 8 },
    { hpt: 26 },
    ...teams.map(() => ({ hpt: 24 })),
  ];
  XLSX.utils.book_append_sheet(wb, ws2, "XepHang_To");

  const safePeriod = periodLabel.replace(/\s+/g, "_");
  XLSX.writeFile(wb, `XepHang_${className}_${safePeriod}.xlsx`);
}

/**
 * Exports a clean, colorful Lotus-Pastel Roster Template (.xlsx) compatible with re-import.
 */
export function exportStyledRosterTemplate({
  className,
  rows,
}: {
  className: string;
  rows: Array<[string, string, string, string]>;
}) {
  const wb = XLSX.utils.book_new();
  const ws: XLSX.WorkSheet = {};
  const headers = ["Họ tên", "Email", "Tổ", "Chức vụ"];

  headers.forEach((h, c) => setCell(ws, 0, c, h, HEADER_STYLE));

  const padded = [...rows];
  while (padded.length < 10) padded.push(["", "", "", ""]);

  padded.forEach((row, i) => {
    const r = 1 + i;
    const bg = i % 2 === 0 ? "FFFFFF" : "FFF1F2";
    const isLeader = row[3]?.toLowerCase().includes("trưởng");
    row.forEach((val, c) => {
      setCell(ws, r, c, val, {
        fill: { fgColor: { rgb: isLeader && c === 3 ? "E0F2FE" : bg } },
        font: {
          name: "Calibri",
          sz: 11,
          bold: isLeader && (c === 0 || c === 3),
          color: { rgb: isLeader && c === 3 ? "0369A1" : "1E293B" },
        },
        alignment: { horizontal: c >= 2 ? "center" : "left", vertical: "center" },
        border: BORDER_PINK,
      });
    });
  });

  ws["!ref"] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: padded.length, c: 3 } });
  ws["!cols"] = [{ wch: 26 }, { wch: 30 }, { wch: 12 }, { wch: 16 }];
  ws["!rows"] = [{ hpt: 28 }, ...padded.map(() => ({ hpt: 22 }))];

  XLSX.utils.book_append_sheet(wb, ws, "Danh sach");
  const safe = (className || "lop").replace(/[\\/:*?"<>|]/g, "").trim() || "lop";
  XLSX.writeFile(wb, `danh-sach-${safe}.xlsx`);
}
