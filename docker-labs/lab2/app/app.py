from flask import Flask, jsonify
import os
import platform

app = Flask(__name__)


@app.route("/")
def hello():
    return jsonify(
        {
            "message": "Hello from Docker!",
            "hostname": os.uname().nodename,
            "python_version": platform.python_version(),
        }
    )


@app.route("/health")
def health():
    return jsonify({"status": "healthy"}), 200


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
