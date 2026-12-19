#!/usr/bin/env python3
"""
Exemplo de Aplicação Web em Flask com SQLite3 DB-API 2.0
Baseado na documentação oficial:
https://docs.python.org/3/library/sqlite3.html
https://flask.palletsprojects.com/en/latest/patterns/sqlite3/

Para rodar com Flask:
    pip install -r requirements.txt
    python python/flask_sqlite_app.py

Ou para rodar o sqlite-web direto:
    pip install sqlite-web
    sqlite_web data/autogestao.db --port 8080
"""

import os
import json
import sqlite3
from flask import Flask, g, request, jsonify, render_template_string, send_file

app = Flask(__name__)
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATABASE = os.path.join(BASE_DIR, 'data', 'autogestao.db')

def get_db():
    """
    Abre uma conexão SQLite com o contexto da requisição do Flask.
    Usa sqlite3.Row conforme a especificação DB-API 2.0.
    """
    db = getattr(g, '_database', None)
    if db is None:
        db = g._database = sqlite3.connect(DATABASE)
        db.row_factory = sqlite3.Row
        db.execute("PRAGMA foreign_keys = ON;")
        db.execute("PRAGMA journal_mode = WAL;")
    return db

@app.teardown_appcontext
def close_connection(exception):
    """Fecha a conexão com o banco ao finalizar o contexto da requisição."""
    db = getattr(g, '_database', None)
    if db is not None:
        db.close()

def query_db(query, args=(), one=False):
    """Executa consulta com binding de parâmetros seguro contra injeção SQL."""
    cur = get_db().execute(query, args)
    rv = cur.fetchall()
    cur.close()
    return (rv[0] if rv else None) if one else rv

@app.route('/api/status', methods=['GET'])
def status():
    db = get_db()
    cur = db.cursor()
    cur.execute("SELECT sqlite_version()")
    sqlite_version = cur.fetchone()[0]

    tables = ['companies', 'users', 'clients', 'services', 'quotes', 'work_orders', 'daily_reports', 'time_sheets', 'measurement_bulletins', 'transactions']
    counts = {}
    for t in tables:
        try:
            counts[t] = db.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0]
        except Exception:
            counts[t] = 0

    return jsonify({
        "status": "online",
        "databasePath": DATABASE,
        "sqliteVersion": sqlite_version,
        "tables": counts,
        "totalRecords": sum(counts.values())
    })

@app.route('/api/query', methods=['POST'])
def execute_sql():
    data = request.get_json() or {}
    sql = data.get('sql', '').strip()
    params = data.get('params', [])

    if not sql:
        return jsonify({"error": "SQL query is required"}), 400

    try:
        db = get_db()
        cur = db.execute(sql, params)
        if cur.description:
            columns = [c[0] for c in cur.description]
            rows = [dict(row) for row in cur.fetchall()]
            return jsonify({
                "success": True,
                "columns": columns,
                "rows": rows,
                "rowCount": len(rows)
            })
        else:
            db.commit()
            return jsonify({
                "success": True,
                "rowCount": cur.rowcount,
                "message": f"Instrução executada. {cur.rowcount} linhas afetadas."
            })
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 400

@app.route('/api/work-orders', methods=['GET'])
def list_work_orders():
    rows = query_db("SELECT * FROM work_orders ORDER BY created_at DESC LIMIT 50")
    return jsonify([dict(r) for r in rows])

@app.route('/api/daily-reports', methods=['GET'])
def list_daily_reports():
    rows = query_db("SELECT * FROM daily_reports ORDER BY date DESC LIMIT 50")
    return jsonify([dict(r) for r in rows])

@app.route('/download-db', methods=['GET'])
def download_db():
    if os.path.exists(DATABASE):
        return send_file(DATABASE, as_attachment=True, download_name="autogestao.db")
    return jsonify({"error": "Banco não encontrado"}), 404

if __name__ == '__main__':
    from db import init_db
    init_db(DATABASE)
    port = int(os.environ.get('PORT', 5000))
    print(f"Iniciando Flask + SQLite3 na porta {port}...")
    app.run(host='0.0.0.0', port=port, debug=True)
