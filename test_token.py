import sys
sys.path.append('./backend')
from backend.services.auth_service import AuthService
from backend.models.models import User

class DummyUser:
    def __init__(self):
        self.user_id = '123'
        self.email = 'admin@company.com'
        self.role = 'Admin'

u = DummyUser()
token = AuthService.sign_token(u)
print("Token:", token)
ver = AuthService.verify_token(token)
print("Verified:", ver)
