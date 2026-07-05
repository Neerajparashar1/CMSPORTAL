import os
from urllib.parse import quote_plus

basedir = os.path.abspath(os.path.dirname(__file__))


class Config:
    JWT_SECRET = os.environ.get("JWT_SECRET", "dev-secret-change-me")
    JWT_EXPIRES_HOURS = int(os.environ.get("JWT_EXPIRES_HOURS", "24"))

    CLIENT_URL = os.environ.get("CLIENT_URL", "http://localhost:5173")

    MYSQL_HOST = os.environ.get("MYSQL_HOST")
    MYSQL_USER = os.environ.get("MYSQL_USER", "root")
    MYSQL_PASSWORD = os.environ.get("MYSQL_PASSWORD", "")
    MYSQL_DB = os.environ.get("MYSQL_DB", "student_result_db")
    MYSQL_PORT = int(os.environ.get("MYSQL_PORT", "3306"))

    SQLALCHEMY_TRACK_MODIFICATIONS = False

    if MYSQL_HOST:
        SQLALCHEMY_DATABASE_URI = (
            f"mysql+pymysql://{quote_plus(MYSQL_USER)}:{quote_plus(MYSQL_PASSWORD)}"
            f"@{MYSQL_HOST}:{MYSQL_PORT}/{MYSQL_DB}?ssl_verify_cert=false"
        )
        SQLALCHEMY_ENGINE_OPTIONS = {
            "pool_size": 5,
            "max_overflow": 10,
            "pool_recycle": 280,
            "pool_pre_ping": True,
            "pool_timeout": 30,
            "echo_pool": False,
        }
    else:
        # No MYSQL_HOST configured (e.g. local development without PlanetScale
        # credentials) - fall back to a local SQLite file. Pool options above
        # don't apply to SQLite.
        SQLALCHEMY_DATABASE_URI = "sqlite:///" + os.path.join(basedir, "..", "dev.db")
        SQLALCHEMY_ENGINE_OPTIONS = {}

    CACHE_TYPE = "SimpleCache"
    CACHE_DEFAULT_TIMEOUT = 300

    MAX_CONTENT_LENGTH = 5 * 1024 * 1024  # 5MB upload limit

    BCRYPT_ROUNDS = 10
