from datetime import datetime, timezone

from flask import Flask, jsonify
from flask_cors import CORS
from werkzeug.exceptions import HTTPException

from app.config import Config
from app.extensions import db
from app.routes.auth import auth_bp
from app.routes.student import student_bp
from app.routes.teacher import teacher_bp
from app.utils.seed import seed_teacher
from app.utils.serializers import iso


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    CORS(app, origins=app.config["CLIENT_URL"], supports_credentials=True)

    db.init_app(app)

    @app.route("/api/health", methods=["GET"])
    def health():
        return jsonify({"status": "ok", "timestamp": iso(datetime.now(timezone.utc))}), 200

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(teacher_bp, url_prefix="/api/teacher")
    app.register_blueprint(student_bp, url_prefix="/api/student")

    @app.errorhandler(404)
    def not_found(_err):
        return jsonify({"message": "Route not found"}), 404

    @app.errorhandler(Exception)
    def handle_exception(err):
        if isinstance(err, HTTPException):
            return jsonify({"message": err.description or "Internal server error"}), err.code
        app.logger.error(f"[Server] Unhandled error: {err}")
        return jsonify({"message": str(err) or "Internal server error"}), 500

    with app.app_context():
        db.create_all()
        seed_teacher()

    return app
