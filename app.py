#!/usr/bin/env python3
"""
AutoGestão de Serviços - Servidor Web Local em Python com SQLite3 (DB-API 2.0)
Pode ser executado com a biblioteca padrão do Python (sem dependências externas)
ou integrado com Flask e sqlite-web.

Como executar localmente:
    python3 app.py
    ou
    python3 app.py --port 8080
"""

import sys
import os
import json
import sqlite3
import argparse
from http.server import HTTPServer, BaseHTTPRequestHandler
import urllib.parse

# Adiciona o diretório atual e 'python/' ao path
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(CURRENT_DIR, 'python'))

from db import (
    get_connection,
    init_db,
    get_stats,
    get_all_tables_info,
    run_query,
    DB_PATH
)
from bridge import sync_from_json, export_all_json

class SQLiteWebRequestHandler(BaseHTTPRequestHandler):
    def _set_headers(self, status=200, content_type='application/json'):
        self.send_response(status)
        self.send_header('Content-Type', content_type)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        self.end_headers()

    def do_OPTIONS(self):
        self._set_headers(200)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path == '/api/sqlite/status':
            stats = get_stats()
            self._set_headers(200)
            self.wfile.write(json.dumps(stats).encode('utf-8'))
        elif path == '/api/sqlite/tables':
            tables = get_all_tables_info()
            self._set_headers(200)
            self.wfile.write(json.dumps(tables).encode('utf-8'))
        elif path == '/api/sqlite/export':
            data = export_all_json()
            self._set_headers(200)
            self.wfile.write(json.dumps(data, indent=2).encode('utf-8'))
        elif path == '/api/sqlite/download-db':
            if os.path.exists(DB_PATH):
                with open(DB_PATH, 'rb') as f:
                    content = f.read()
                self.send_response(200)
                self.send_header('Content-Type', 'application/x-sqlite3')
                self.send_header('Content-Disposition', 'attachment; filename="autogestao.db"')
                self.send_header('Content-Length', str(len(content)))
                self.end_headers()
                self.wfile.write(content)
            else:
                self._set_headers(404)
                self.wfile.write(json.dumps({"error": "Arquivo .db não encontrado"}).encode('utf-8'))
        else:
            # Página inicial interativa Web para SQLite3
            self._render_sqlite_web_ui()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        content_length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(content_length)

        try:
            payload = json.loads(body.decode('utf-8')) if body else {}
        except Exception:
            payload = {}

        if path == '/api/sqlite/query':
            sql = payload.get('sql', '').strip()
            params = payload.get('params', None)
            if not sql:
                self._set_headers(400)
                self.wfile.write(json.dumps({"error": "Consulta SQL vazia"}).encode('utf-8'))
                return

            result = run_query(sql, params)
            self._set_headers(200)
            self.wfile.write(json.dumps(result).encode('utf-8'))

        elif path == '/api/sqlite/sync':
            res = sync_from_json(payload)
            self._set_headers(200)
            self.wfile.write(json.dumps(res).encode('utf-8'))
        else:
            self._set_headers(404)
            self.wfile.write(json.dumps({"error": "Rota não encontrada"}).encode('utf-8'))

    def _render_sqlite_web_ui(self):
        stats = get_stats()
        tables = get_all_tables_info()

        html = f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AutoGestão - Navegador SQLite3 Web</title>
    <style>
        body {{ font-family: system-ui, -apple-system, sans-serif; background: #0f172a; color: #f8fafc; margin: 0; padding: 24px; }}
        .header {{ display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #334155; padding-bottom: 16px; margin-bottom: 24px; }}
        .badge {{ background: #f59e0b; color: #020617; padding: 4px 10px; border-radius: 9999px; font-weight: bold; font-size: 12px; }}
        .card {{ background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 20px; margin-bottom: 20px; }}
        .grid {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 20px; }}
        table {{ width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }}
        th, td {{ border: 1px solid #334155; padding: 8px 12px; text-align: left; }}
        th {{ background: #0f172a; color: #94a3b8; font-weight: 600; }}
        textarea {{ width: 100%; height: 90px; background: #090d16; border: 1px solid #475569; border-radius: 8px; color: #38bdf8; font-family: monospace; padding: 10px; font-size: 13px; box-sizing: border-box; }}
        button {{ background: #f59e0b; color: #020617; border: none; padding: 10px 18px; border-radius: 8px; font-weight: bold; cursor: pointer; }}
        button:hover {{ background: #d97706; }}
        .btn-sec {{ background: #334155; color: #fff; }}
        .btn-sec:hover {{ background: #475569; }}
        pre {{ background: #090d16; padding: 12px; border-radius: 8px; overflow-x: auto; color: #38bdf8; font-size: 12px; }}
    </style>
</head>
<body>
    <div class="header">
        <div>
            <h2>🗄️ AutoGestão - Interface Local SQLite3 DB-API 2.0</h2>
            <p style="color: #94a3b8; font-size: 13px; margin: 0;">Servidor Web Local em Python conectado a: <code>{DB_PATH}</code></p>
        </div>
        <div>
            <span class="badge">SQLite {stats.get('sqliteVersion')}</span>
            <span class="badge" style="background: #3b82f6; color: #fff;">Python {stats.get('pythonVersion')}</span>
            <a href="/api/sqlite/download-db" style="text-decoration: none;"><button class="btn-sec" style="margin-left: 8px;">Baixar .db</button></a>
        </div>
    </div>

    <div class="grid">
        <div class="card">
            <span style="color: #94a3b8; font-size: 12px;">Tamanho do Arquivo</span>
            <h3 style="margin: 8px 0; color: #10b981;">{stats.get('fileSizeFormatted')}</h3>
            <span style="font-size: 11px; color: #64748b;">Modo WAL Ativo</span>
        </div>
        <div class="card">
            <span style="color: #94a3b8; font-size: 12px;">Tabelas Criadas</span>
            <h3 style="margin: 8px 0; color: #38bdf8;">{len(tables)} tabelas</h3>
            <span style="font-size: 11px; color: #64748b;">Integridade: {stats.get('integrityCheck')}</span>
        </div>
        <div class="card">
            <span style="color: #94a3b8; font-size: 12px;">Total de Registros</span>
            <h3 style="margin: 8px 0; color: #f59e0b;">{stats.get('totalRecords')}</h3>
            <span style="font-size: 11px; color: #64748b;">DB-API 2.0 (PEP 249)</span>
        </div>
    </div>

    <div class="card">
        <h3>⚡ Terminal SQL Dinâmico</h3>
        <p style="color: #94a3b8; font-size: 12px;">Execute qualquer consulta SELECT, INSERT, UPDATE ou PRAGMA diretamente no SQLite:</p>
        <textarea id="sqlQuery">SELECT name, sql FROM sqlite_master WHERE type='table' ORDER BY name;</textarea>
        <div style="margin-top: 10px; display: flex; gap: 8px;">
            <button onclick="execQuery()">Executar SQL</button>
            <button class="btn-sec" onclick="setQuery('SELECT id, title, client_name, technician, status, total_price FROM work_orders LIMIT 10;')">Consultar OS</button>
            <button class="btn-sec" onclick="setQuery('SELECT id, work_order_title, date, client_name, status FROM daily_reports LIMIT 10;')">Consultar RDO</button>
            <button class="btn-sec" onclick="setQuery('SELECT type, SUM(amount) as total FROM transactions GROUP BY type;')">Consultar DRE</button>
            <button class="btn-sec" onclick="setQuery('PRAGMA integrity_check;')">Verificar Integridade</button>
        </div>
        <div id="queryResult" style="margin-top: 16px;"></div>
    </div>

    <div class="card">
        <h3>📋 Tabelas do Esquema SQLite</h3>
        <table>
            <thead>
                <tr>
                    <th>Tabela</th>
                    <th>Registros</th>
                    <th>Colunas</th>
                    <th>Ações</th>
                </tr>
            </thead>
            <tbody>
                {''.join([f"<tr><td><strong>{t['name']}</strong></td><td>{t['rowCount']}</td><td>{len(t['columns'])} colunas</td><td><button class='btn-sec' style='padding: 4px 8px; font-size: 11px;' onclick='setQuery(\"SELECT * FROM {t['name']} LIMIT 25;\"); execQuery();'>Visualizar Dados</button></td></tr>" for t in tables])}
            </tbody>
        </table>
    </div>

    <script>
        function setQuery(sql) {{
            document.getElementById('sqlQuery').value = sql;
        }}

        async function execQuery() {{
            const sql = document.getElementById('sqlQuery').value;
            const resDiv = document.getElementById('queryResult');
            resDiv.innerHTML = '<span style="color: #94a3b8;">Executando no SQLite3...</span>';
            try {{
                const res = await fetch('/api/sqlite/query', {{
                    method: 'POST',
                    headers: {{ 'Content-Type': 'application/json' }},
                    body: JSON.stringify({{ sql }})
                }});
                const data = await res.json();
                if (!data.success) {{
                    resDiv.innerHTML = `<div style="color: #f87171; background: #450a0a; padding: 10px; border-radius: 8px;">Erro: ${{data.error}}</div>`;
                    return;
                }}
                if (data.columns && data.columns.length > 0) {{
                    let html = `<p style="font-size: 12px; color: #10b981;">${{data.rowCount}} registros retornados em ${{data.elapsedMs}}ms:</p><table><thead><tr>`;
                    data.columns.forEach(c => html += `<th>${{c}}</th>`);
                    html += `</tr></thead><tbody>`;
                    data.rows.forEach(r => {{
                        html += `<tr>`;
                        data.columns.forEach(c => {{
                            let v = r[c];
                            if (typeof v === 'object') v = JSON.stringify(v);
                            html += `<td>${{v !== null ? v : '<em style="color:#64748b">NULL</em>'}}</td>`;
                        }});
                        html += `</tr>`;
                    }});
                    html += `</tbody></table>`;
                    resDiv.innerHTML = html;
                }} else {{
                    resDiv.innerHTML = `<div style="color: #10b981; background: #064e3b; padding: 10px; border-radius: 8px;">${{data.message || 'Sucesso'}} (${{data.elapsedMs}}ms)</div>`;
                }}
            }} catch (err) {{
                resDiv.innerHTML = `<div style="color: #f87171;">Erro na requisição: ${{err.message}}</div>`;
            }}
        }}
    </script>
</body>
</html>
"""
        self._set_headers(200, 'text/html; charset=utf-8')
        self.wfile.write(html.encode('utf-8'))

def run_server(port: int = 5000):
    init_db()
    server_address = ('0.0.0.0', port)
    httpd = HTTPServer(server_address, SQLiteWebRequestHandler)
    print(f"==================================================")
    print(f"🚀 Servidor Local Python SQLite3 DB-API 2.0 Iniciado!")
    print(f"📍 Endereço: http://localhost:{port}")
    print(f"🗄️ Banco de Dados: {DB_PATH}")
    print(f"==================================================")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nServidor finalizado pelo usuário.")
        httpd.server_close()

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description="AutoGestão Servidor SQLite3 Web Local")
    parser.add_argument('--port', type=int, default=5000, help="Porta HTTP do servidor (padrão: 5000)")
    args = parser.parse_args()
    run_server(args.port)
