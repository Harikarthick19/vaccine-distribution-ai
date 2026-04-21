import sys
sys.path.append("/Users/harikarthick/VaxD/vaccine_system/backend")
from security.auth import verify_password

hash = "$2b$12$iT4Cu0JhVa8sgXtAd6l8D.4JbwUgKbKRpSHmIpqsVj/VbhNdtSWlO"
print("admin123:", verify_password("admin123", hash))
print("password:", verify_password("password", hash))
print("admin:", verify_password("admin", hash))
