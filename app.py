from flask import Flask, request, jsonify
from flask_cors import CORS
from chatbot import chatbot_response
import os

# Initialize Flask app, configuring static files to be served from the 'static' folder
app = Flask(__name__, static_folder="static", static_url_path="")
CORS(app) # Enable CORS for all routes to prevent cross-origin issues during testing

@app.route("/")
def index():
    # Serve index.html from static folder
    return app.send_static_file("index.html")

@app.route("/chat", methods=["POST"])
def chat():
    try:
        data = request.get_json() or {}
        
        # Extract inputs
        user_message = data.get("message")
        api_key = data.get("api_key")
        provider = data.get("provider", "openai")
        model = data.get("model")
        
        # Type convert optional parameters
        temperature = data.get("temperature")
        if temperature is not None:
            try:
                temperature = float(temperature)
            except ValueError:
                temperature = 0.7
                
        max_tokens = data.get("max_tokens")
        if max_tokens is not None:
            try:
                max_tokens = int(max_tokens)
            except ValueError:
                max_tokens = 1000
                
        system_prompt = data.get("system_prompt")
        
        # Call the updated chatbot response handler
        reply = chatbot_response(
            user_input=user_message,
            api_key=api_key,
            provider=provider,
            model=model,
            temperature=temperature,
            max_tokens=max_tokens,
            system_prompt=system_prompt
        )
        
        return jsonify({"reply": reply})
        
    except ValueError as ve:
        # Client validation errors (e.g. missing keys or blank inputs)
        return jsonify({"error": str(ve)}), 400
    except Exception as e:
        # Server-side API or runtime errors
        return jsonify({"error": f"An error occurred: {str(e)}"}), 500

if __name__ == "__main__":
    # Run the server on host 0.0.0.0 and port 5000 for local deployment visibility
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=True)
