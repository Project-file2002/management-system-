"""
@license
SPDX-License-Identifier: Apache-2.0
"""

from flask import jsonify, request
from repositories.expense_repository import ExpenseRepository
from models.models import Expense

class ExpenseController:
    @staticmethod
    def get_all():
        try:
            expenses = ExpenseRepository.get_all()
            return jsonify([e.__dict__ for e in expenses]), 200
        except Exception as e:
            print(f'[EXPENSE_CTRL] Get all error: {e}')
            return jsonify({'error': 'Failed retrieving expenses.'}), 500
    
    @staticmethod
    def get_by_id(expense_id: str):
        try:
            expense = ExpenseRepository.get_by_id(expense_id)
            if not expense:
                return jsonify({'error': 'Expense not found.'}), 404
            return jsonify(expense.__dict__), 200
        except Exception as e:
            print(f'[EXPENSE_CTRL] Get by id error: {e}')
            return jsonify({'error': 'Failed retrieving expense.'}), 500
    
    @staticmethod
    def get_by_user(user_id: str):
        try:
            expenses = ExpenseRepository.get_by_user(user_id)
            return jsonify([e.__dict__ for e in expenses]), 200
        except Exception as e:
            print(f'[EXPENSE_CTRL] Get by user error: {e}')
            return jsonify({'error': 'Failed retrieving expenses.'}), 500
    
    @staticmethod
    def create():
        try:
            data = request.get_json()
            expense = Expense(
                expense_id=data['expense_id'],
                user_id=data['user_id'],
                project_id=data['project_id'],
                amount=float(data['amount']),
                category=data['category'],
                description=data['description'],
                bill_path=data.get('bill_path'),
                bill_name=data.get('bill_name'),
                status=data['status'],
                submitted_at=data['submitted_at'],
                approved_by=data.get('approved_by')
            )
            created_expense = ExpenseRepository.create(expense)
            return jsonify(created_expense.__dict__), 201
        except Exception as e:
            print(f'[EXPENSE_CTRL] Create error: {e}')
            return jsonify({'error': 'Failed creating expense.'}), 500
    
    @staticmethod
    def update(expense_id: str):
        try:
            data = request.get_json()
            updated_expense = ExpenseRepository.update(expense_id, data)
            if not updated_expense:
                return jsonify({'error': 'Expense not found.'}), 404
            return jsonify(updated_expense.__dict__), 200
        except Exception as e:
            print(f'[EXPENSE_CTRL] Update error: {e}')
            return jsonify({'error': 'Failed updating expense.'}), 500
    
    @staticmethod
    def delete(expense_id: str):
        try:
            success = ExpenseRepository.delete(expense_id)
            if not success:
                return jsonify({'error': 'Expense not found.'}), 404
            return jsonify({'message': 'Expense deleted successfully.'}), 200
        except Exception as e:
            print(f'[EXPENSE_CTRL] Delete error: {e}')
            return jsonify({'error': 'Failed deleting expense.'}), 500
