"""
@license
SPDX-License-Identifier: Apache-2.0
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
from routes.routes import auth_bp, users_bp, projects_bp, tasks_bp, expenses_bp, notifications_bp
from services.auth_service import AuthService
from repositories.user_repository import UserRepository
from repositories.project_repository import ProjectRepository
from repositories.task_repository import TaskRepository
from repositories.expense_repository import ExpenseRepository
from db.database import get_db_cursor

app = Flask(__name__)
app.url_map.strict_slashes = False
CORS(app)

# Register blueprints
app.register_blueprint(auth_bp, url_prefix='/api/auth')
app.register_blueprint(users_bp, url_prefix='/api/users')
app.register_blueprint(projects_bp, url_prefix='/api/projects')
app.register_blueprint(tasks_bp, url_prefix='/api/tasks')
app.register_blueprint(expenses_bp, url_prefix='/api/expenses')
app.register_blueprint(notifications_bp, url_prefix='/api/notifications')

# Health check endpoint
@app.route('/api/health/db', methods=['GET'])
def health_check():
    try:
        conn, cursor = get_db_cursor()
        cursor.execute('SELECT 1 AS status')
        result = cursor.fetchone()
        conn.close()
        return jsonify({
            'status': 'healthy',
            'database': 'connected',
            'queryResult': {'status': result.status if result else None}
        }), 200
    except Exception as e:
        print(f'[DB HEALTH CHECK ERROR]: {e}')
        return jsonify({
            'status': 'unhealthy',
            'database': 'disconnected',
            'error': str(e)
        }), 503

# Stats endpoint
@app.route('/api/stats', methods=['GET'])
def get_stats():
    try:
        auth_header = request.headers.get('Authorization')
        if not auth_header or not auth_header.startswith('Bearer '):
            return jsonify({'error': 'Unauthorized session.'}), 401
        
        token = auth_header.split(' ')[1]
        payload = AuthService.verify_token(token)
        if not payload:
            return jsonify({'error': 'Unauthorized session.'}), 401
        
        users_count = len(UserRepository.get_all())
        projects_count = len(ProjectRepository.get_all())
        tasks_count = len(TaskRepository.get_all())
        
        expenses = ExpenseRepository.get_all()
        pending_amount = sum(e.amount for e in expenses if e.status == 'Pending')
        approved_amount = sum(e.amount for e in expenses if e.status == 'Approved')
        
        return jsonify({
            'totalUsers': users_count,
            'totalProjects': projects_count,
            'totalTasks': tasks_count,
            'totalExpenses': len(expenses),
            'pendingExpensesAmount': pending_amount,
            'approvedExpensesAmount': approved_amount,
        }), 200
    except Exception as e:
        print(f'[STATS ERROR]: {e}')
        return jsonify({'error': 'Failed compiling statistics.'}), 500

if __name__ == '__main__':
    print('[SERVER] Starting Python Flask backend...')
    print('[SERVER] Database: UserDB (SQL Server via pyodbc)')
    app.run(host='0.0.0.0', port=3000, debug=True)
