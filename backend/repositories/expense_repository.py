"""
@license
SPDX-License-Identifier: Apache-2.0
"""

from typing import List, Optional
from db.database import get_db_cursor
from models.models import Expense

class ExpenseRepository:
    @staticmethod
    def get_all() -> List[Expense]:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                SELECT expense_id, user_id, project_id, amount, category, description, 
                       bill_path, bill_name, status, submitted_at, approved_by
                FROM dbo.expenses
                ORDER BY submitted_at DESC
            """)
            expenses = []
            for row in cursor.fetchall():
                expenses.append(Expense(
                    expense_id=row.expense_id,
                    user_id=row.user_id,
                    project_id=row.project_id,
                    amount=float(row.amount),
                    category=row.category,
                    description=row.description,
                    bill_path=row.bill_path if row.bill_path else None,
                    bill_name=row.bill_name if row.bill_name else None,
                    status=row.status,
                    submitted_at=row.submitted_at.isoformat() if row.submitted_at else '',
                    approved_by=row.approved_by if row.approved_by else None
                ))
            return expenses
        finally:
            conn.close()

    @staticmethod
    def get_by_id(expense_id: str) -> Optional[Expense]:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                SELECT TOP 1 expense_id, user_id, project_id, amount, category, description, 
                       bill_path, bill_name, status, submitted_at, approved_by
                FROM dbo.expenses
                WHERE expense_id = ?
            """, expense_id)
            row = cursor.fetchone()
            if not row:
                return None
            return Expense(
                expense_id=row.expense_id,
                user_id=row.user_id,
                project_id=row.project_id,
                amount=float(row.amount),
                category=row.category,
                description=row.description,
                bill_path=row.bill_path if row.bill_path else None,
                bill_name=row.bill_name if row.bill_name else None,
                status=row.status,
                submitted_at=row.submitted_at.isoformat() if row.submitted_at else '',
                approved_by=row.approved_by if row.approved_by else None
            )
        finally:
            conn.close()

    @staticmethod
    def get_by_user(user_id: str) -> List[Expense]:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                SELECT expense_id, user_id, project_id, amount, category, description, 
                       bill_path, bill_name, status, submitted_at, approved_by
                FROM dbo.expenses
                WHERE user_id = ?
                ORDER BY submitted_at DESC
            """, user_id)
            expenses = []
            for row in cursor.fetchall():
                expenses.append(Expense(
                    expense_id=row.expense_id,
                    user_id=row.user_id,
                    project_id=row.project_id,
                    amount=float(row.amount),
                    category=row.category,
                    description=row.description,
                    bill_path=row.bill_path if row.bill_path else None,
                    bill_name=row.bill_name if row.bill_name else None,
                    status=row.status,
                    submitted_at=row.submitted_at.isoformat() if row.submitted_at else '',
                    approved_by=row.approved_by if row.approved_by else None
                ))
            return expenses
        finally:
            conn.close()

    @staticmethod
    def create(expense: Expense) -> Expense:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                INSERT INTO dbo.expenses (expense_id, user_id, project_id, amount, category, description, 
                                         bill_path, bill_name, status, submitted_at, approved_by)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, expense.expense_id, expense.user_id, expense.project_id, expense.amount, 
                expense.category, expense.description, expense.bill_path, expense.bill_name, 
                expense.status, expense.submitted_at, expense.approved_by)
            conn.commit()
            return expense
        finally:
            conn.close()

    @staticmethod
    def update(expense_id: str, updates: dict) -> Optional[Expense]:
        existing = ExpenseRepository.get_by_id(expense_id)
        if not existing:
            return None
        
        merged = {**existing.__dict__, **updates}
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                UPDATE dbo.expenses
                SET amount = ?, category = ?, description = ?, status = ?, approved_by = ?
                WHERE expense_id = ?
            """, merged['amount'], merged['category'], merged['description'], 
                merged['status'], merged.get('approved_by'), expense_id)
            conn.commit()
            return ExpenseRepository.get_by_id(expense_id)
        finally:
            conn.close()

    @staticmethod
    def delete(expense_id: str) -> bool:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("DELETE FROM dbo.expenses WHERE expense_id = ?", expense_id)
            conn.commit()
            return cursor.rowcount > 0
        finally:
            conn.close()
