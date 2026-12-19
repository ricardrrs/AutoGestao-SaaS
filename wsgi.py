"""Entrypoint WSGI para Gunicorn em produção."""
import os
import sys

BASE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, BASE)
sys.path.insert(0, os.path.join(BASE, 'python'))

from python.api import create_app

app = create_app()
