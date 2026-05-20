"""
@license
SPDX-License-Identifier: Apache-2.0
"""

import pyodbc
from typing import Optional

conn_str = (
    "Driver={ODBC Driver 17 for SQL Server};"
    "Server=localhost;" 
    "Database=UserDB;"
    "Trusted_Connection=yes;"
)

def get_db_connection():
    """Get a database connection using pyodbc."""
    return pyodbc.connect(conn_str)

def get_db_cursor():
    """Get a database cursor for executing queries."""
    conn = get_db_connection()
    cursor = conn.cursor()
    return conn, cursor
