
import os
import jwt

from datetime import datetime, timedelta, timezone
from pwdlib import PasswordHash
from dotenv import load_dotenv

load_dotenv()

password_hash = PasswordHash.recommended()

JWT_SECRET = os.getenv("JWT_SECRET")

if not JWT_SECRET:
    raise ValueError("JWT_SECRET is missing in .env file")

ALGORITHM = "HS256"


def hash_password(password):
    return password_hash.hash(password)


def verify_password(plain_password, hashed_password: str):
    return password_hash.verify(plain_password, hashed_password)

# ------------------------------------------
# EMPLOYEE TOKEN
# Keep existing employee login compatible
# ------------------------------------------

def create_access_token(user_id):
    expire = datetime.now(timezone.utc) + timedelta(minutes=30)

    payload = {
        "sub": str(user_id),
        "role": "employee",
        "exp": expire
    }

    return jwt.encode(
        payload,
        JWT_SECRET,
        algorithm=ALGORITHM
    )


def verify_access_token(token):
    try:
        payload = jwt.decode(
            token,
            JWT_SECRET,
            algorithms=[ALGORITHM]
        )

        # Employee endpoint must not accept admin tokens
        if payload.get("role") not in (None, "employee"):
            return None

        user_id = payload.get("sub")

        if user_id is None:
            return None

        return int(user_id)

    except (jwt.InvalidTokenError, ValueError, TypeError):
        return None


# ------------------------------------------
# ADMIN TOKEN
# Separate admin authentication
# ------------------------------------------

def create_admin_access_token(admin_id):
    expire = datetime.now(timezone.utc) + timedelta(minutes=30)

    payload = {
        "sub": str(admin_id),
        "role": "admin",
        "exp": expire
    }

    return jwt.encode(
        payload,
        JWT_SECRET,
        algorithm=ALGORITHM
    )


def verify_admin_access_token(token):
    try:
        payload = jwt.decode(
            token,
            JWT_SECRET,
            algorithms=[ALGORITHM]
        )

        # Only admin tokens are accepted here
        if payload.get("role") != "admin":
            return None

        admin_id = payload.get("sub")

        if admin_id is None:
            return None

        return int(admin_id)

    except (jwt.InvalidTokenError, ValueError, TypeError):
        return None
