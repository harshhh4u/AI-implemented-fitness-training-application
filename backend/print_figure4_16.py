import sqlite3
import uuid
import os

def format_cell(val, max_len=26):
    if val is None:
        return "NULL"
    if isinstance(val, bytes):
        if len(val) == 16:
            return str(uuid.UUID(bytes=val))[:8] + "..."
        return f"<bin:{len(val)}>"
    s = str(val).strip()
    # Mask password hashes for report aesthetics/security
    if s.startswith("$2b$") or s.startswith("$2a$"):
        return "$2b$12$...hash"
    # Clean UUID display: keep first 8 and last 4 chars
    if len(s) == 32 and all(c in "0123456789abcdefABCDEF" for c in s):
        return s[:8] + "..." + s[-4:]
    if len(s) == 36 and s.count("-") == 4:
        return s[:8] + "..." + s[-4:]
    if len(s) > max_len:
        return s[:max_len-3] + "..."
    return s

def make_markdown_table(headers, rows, title=""):
    out = []
    if title:
        out.append(f"\n### {title}\n")
    
    str_rows = [[format_cell(cell) for cell in row] for row in rows]
    widths = [len(h) for h in headers]
    for row in str_rows:
        for i, cell in enumerate(row):
            widths[i] = max(widths[i], len(cell))
    
    header_line = "| " + " | ".join(h.ljust(widths[i]) for i, h in enumerate(headers)) + " |"
    separator_line = "|-" + "-|-".join("-" * widths[i] for i in range(len(headers))) + "-|"
    
    out.append(header_line)
    out.append(separator_line)
    for row in str_rows:
        out.append("| " + " | ".join(cell.ljust(widths[i]) for i, cell in enumerate(row)) + " |")
    return "\n".join(out)

def main():
    conn = sqlite3.connect("fitcoach.db")
    cursor = conn.cursor()

    lines = []
    lines.append("=" * 80)
    lines.append("  FITCOACH SQLITE DATABASE INSPECTION -- FIGURE 4.16 DATASET")
    lines.append("=" * 80)

    # 1. Database Overview
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
    tables = [r[0] for r in cursor.fetchall()]
    
    summary_rows = []
    for t in tables:
        count = cursor.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0]
        schema = cursor.execute(f"PRAGMA table_info({t})").fetchall()
        cols = ", ".join([c[1] for c in schema])
        if len(cols) > 42:
            cols = cols[:39] + "..."
        summary_rows.append([t, str(count), cols])
    
    lines.append(make_markdown_table(["Table Name", "Total Records", "Key Columns"], summary_rows, title="1. Database Tables Overview"))

    # 2. Key Tables Focus requested by user: users, food_logs, daily_activity (activity_logs)
    target_tables = [
        ("users", "User Credentials & Roles"),
        ("food_logs", "Food & Nutrition Logs (Calories, Protein, Carbs, Fat)"),
        ("daily_activity", "Daily Activity Tracking (Steps & Hydration)"),
        ("daily_logs", "Workout Set Logs (Exercise, Weight, Reps, RPE)")
    ]

    for table_name, table_desc in target_tables:
        lines.append("\n" + "=" * 80)
        lines.append(f" TABLE: {table_name.upper()} - {table_desc}")
        lines.append("=" * 80)

        # Schema info
        schema_info = cursor.execute(f"PRAGMA table_info({table_name})").fetchall()
        schema_rows = []
        for col in schema_info:
            cid, col_name, col_type, notnull, dflt, pk = col
            constraints = []
            if pk:
                constraints.append("PRIMARY KEY")
            if notnull:
                constraints.append("NOT NULL")
            if dflt is not None:
                constraints.append(f"DEFAULT {dflt}")
            c_str = ", ".join(constraints) if constraints else "NONE"
            schema_rows.append([str(cid), col_name, col_type, c_str])
        
        lines.append(make_markdown_table(["CID", "Column Name", "Data Type", "Constraints"], schema_rows, title=f"Schema: `{table_name}`"))

        # Records
        cursor.execute(f"SELECT * FROM {table_name}")
        records = cursor.fetchall()
        headers = [col[1] for col in schema_info]
        
        lines.append(make_markdown_table(headers, records, title=f"Records in `{table_name}` (Total: {len(records)})"))

    conn.close()

    full_output = "\n".join(lines)
    print(full_output)

    # Save to file for easy reference or viewing
    out_file = "DATABASE_SCHEMA_FIGURE_4_16.md"
    with open(out_file, "w", encoding="utf-8") as f:
        f.write("# FitCoach SQLite Database Schema & Records\n")
        f.write("**Reference for Thesis/Report Figure 4.16**\n\n")
        f.write(full_output)
    print(f"\n[Saved formatted report to: {out_file}]")

if __name__ == "__main__":
    main()
