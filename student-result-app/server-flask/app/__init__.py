import datetime
from decimal import Decimal

from flask import Flask, jsonify
from flask.json.provider import DefaultJSONProvider
from werkzeug.exceptions import HTTPException

from app.config import Config
from app.extensions import cache, compress, cors, db


class DecimalJSONProvider(DefaultJSONProvider):
    @staticmethod
    def default(obj):
        if isinstance(obj, Decimal):
            return float(obj)
        if isinstance(obj, datetime.datetime):
            return obj.isoformat() + "Z"
        return DefaultJSONProvider.default(obj)


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)
    app.json = DecimalJSONProvider(app)

    db.init_app(app)
    cache.init_app(app)
    compress.init_app(app)
    cors.init_app(
        app,
        resources={r"/api/*": {"origins": app.config["CLIENT_URL"]}},
        supports_credentials=True,
    )

    from app.routes.auth import auth_bp
    from app.routes.student import student_bp
    from app.routes.teacher import teacher_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(teacher_bp)
    app.register_blueprint(student_bp)

    register_error_handlers(app)
    register_health_check(app)

    with app.app_context():
        from app.models import Marks, User  # noqa: F401

        db.create_all()
        from app.utils.seed import run_seed

        run_seed()

    return app


def register_health_check(app):
    @app.route("/api/health", methods=["GET"])
    def health():
        from app.models.user import User

        user_count = User.query.count()
        return (
            jsonify(
                {
                    "status": "ok",
                    "timestamp": datetime.datetime.utcnow().isoformat() + "Z",
                    "users": user_count,
                }
            ),
            200,
        )


def register_error_handlers(app):
    @app.errorhandler(400)
    def bad_request(e):
        return jsonify({"message": getattr(e, "description", "Bad request")}), 400

    @app.errorhandler(401)
    def unauthorized(e):
        return jsonify({"message": getattr(e, "description", "Unauthorized")}), 401

    @app.errorhandler(403)
    def forbidden(e):
        return jsonify({"message": getattr(e, "description", "Forbidden")}), 403

    @app.errorhandler(404)
    def not_found(e):
        return jsonify({"message": getattr(e, "description", "Not found")}), 404

    @app.errorhandler(413)
    def payload_too_large(e):
        return jsonify({"message": "File size exceeds 5MB limit"}), 413

    @app.errorhandler(500)
    def internal_error(e):
        db.session.rollback()
        return jsonify({"message": "Internal server error"}), 500

    @app.errorhandler(HTTPException)
    def handle_http_exception(e):
        return jsonify({"message": e.description}), e.code
