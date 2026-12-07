import os
from flask import Flask, request, jsonify
from flask_cors import CORS
from chatbot import (
    chatbot_response,
    verify_api_key,
    get_env_key_status,
    ProviderAPIError,
)

# Initialize Flask app, configuring static files to be served from the 'static' folder
app = Flask(__name__, static_folder="static", static_url_path="")
CORS(app)


@app.route("/")
def index():
    return app.send_static_file("index.html")


@app.route("/api/status", methods=["GET"])
def api_status():
    """Report server readiness and whether .env fallback keys are configured (without exposing secrets)."""
    return jsonify({
        "status": "ok",
        "env_keys": get_env_key_status(),
    })


@app.route("/api/verify-key", methods=["POST"])
def verify_key_route():
    """Verify an API key (or .env fallback) for OpenAI or Google Gemini."""
    try:
        data = request.get_json() or {}
        provider = data.get("provider", "openai")
        api_key = data.get("api_key")
        result = verify_api_key(provider=provider, api_key=api_key)
        return jsonify(result)
    except ProviderAPIError as pe:
        return jsonify({"valid": False, "error": str(pe), "code": pe.code}), pe.status_code
    except Exception as e:
        return jsonify({"valid": False, "error": f"Verification error: {str(e)}", "code": "server_error"}), 500


@app.route("/chat", methods=["POST"])
def chat():
    try:
        data = request.get_json() or {}

        user_message = data.get("message")
        api_key = data.get("api_key")
        provider = data.get("provider", "openai")
        model = data.get("model")
        history = data.get("history")
        system_prompt = data.get("system_prompt")

        temperature = data.get("temperature")
        if temperature is not None:
            try:
                temperature = float(temperature)
            except (TypeError, ValueError):
                temperature = 0.7

        max_tokens = data.get("max_tokens")
        if max_tokens is not None:
            try:
                max_tokens = int(max_tokens)
            except (TypeError, ValueError):
                max_tokens = 1024

        result = chatbot_response(
            user_input=user_message,
            api_key=api_key,
            provider=provider,
            model=model,
            temperature=temperature,
            max_tokens=max_tokens,
            system_prompt=system_prompt,
            history=history,
            return_meta=True,
        )

        return jsonify({
            "reply": result["reply"],
            "provider": result["provider"],
            "model": result.get("model"),
            "using_env": result["using_env"],
        })

    except ProviderAPIError as pe:
        return jsonify({"error": str(pe), "code": pe.code}), pe.status_code
    except ValueError as ve:
        return jsonify({"error": str(ve), "code": "validation_error"}), 400
    except Exception as e:
        return jsonify({"error": f"An unexpected error occurred: {str(e)}", "code": "server_error"}), 500


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=True)
