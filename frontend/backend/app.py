import os
import json
import uuid
from datetime import datetime
# pyrefly: ignore [missing-import]
from flask import Flask, request, jsonify
from flask_cors import CORS
# pyrefly: ignore [missing-import]
from openai import OpenAI

# Import config settings
try:
    from config import OPENAI_API_KEY, OPENAI_MODEL, OPENAI_BASE_URL
except ImportError:
    # Fallback in case of import structure changes
    OPENAI_API_KEY = "YOUR_OPENAI_API_KEY_HERE"
    OPENAI_MODEL = "gpt-4o"
    OPENAI_BASE_URL = ""


# Locate frontend files folder relative to the backend directory
frontend_folder = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'frontend'))
app = Flask(__name__, static_folder=frontend_folder, static_url_path='')
# Enable CORS so the frontend can talk to the backend from any local origin
CORS(app)

@app.route('/')
def serve_index():
    """Serves the index.html from the frontend directory as the home page."""
    return app.send_static_file('index.html')


CONVERSATIONS_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'conversation.json')

def read_conversations():
    """Reads all conversation entries from the local conversation.json file."""
    if not os.path.exists(CONVERSATIONS_FILE):
        return []
    try:
        with open(CONVERSATIONS_FILE, 'r', encoding='utf-8') as f:
            data = json.load(f)
            if isinstance(data, list):
                return data
            return []
    except Exception as e:
        print(f"Error reading conversation.json: {e}")
        return []

def write_conversations(conversations):
    """Writes conversation entries to the local conversation.json file."""
    try:
        with open(CONVERSATIONS_FILE, 'w', encoding='utf-8') as f:
            json.dump(conversations, f, indent=4, ensure_ascii=False)
        return True
    except Exception as e:
        print(f"Error writing to conversation.json: {e}")
        return False

# Initialize OpenAI Client
def get_openai_client():
    if not OPENAI_API_KEY or OPENAI_API_KEY == "YOUR_OPENAI_API_KEY_HERE":
        return None
    try:
        if OPENAI_BASE_URL:
            return OpenAI(api_key=OPENAI_API_KEY, base_url=OPENAI_BASE_URL)
        return OpenAI(api_key=OPENAI_API_KEY)
    except Exception as e:
        print(f"Failed to create OpenAI client: {e}")
        return None


@app.route('/api/health', methods=['GET'])
def health_check():
    """Simple API health check and configuration verification."""
    is_configured = (OPENAI_API_KEY != "YOUR_OPENAI_API_KEY_HERE" and len(OPENAI_API_KEY.strip()) > 0)
    return jsonify({
        "status": "online",
        "openai_configured": is_configured,
        "model": OPENAI_MODEL
    })

@app.route('/api/sessions', methods=['GET'])
def get_sessions():
    """
    Retrieves all distinct conversation sessions.
    Aggregates message details from conversation.json to return session metadata:
    session_id, first user message as title, and last active timestamp.
    """
    conversations = read_conversations()
    sessions_map = {}
    
    for entry in conversations:
        sess_id = entry.get('session_id')
        if not sess_id:
            continue
            
        timestamp = entry.get('timestamp')
        user_msg = entry.get('user_message', '')
        
        # We want the first user message as the title, but the latest timestamp as updated_at
        if sess_id not in sessions_map:
            sessions_map[sess_id] = {
                "session_id": sess_id,
                "title": user_msg[:50] + "..." if len(user_msg) > 50 else user_msg,
                "first_msg_timestamp": timestamp,
                "last_active": timestamp
            }
        else:
            # Update the last active timestamp if this entry is newer
            if timestamp > sessions_map[sess_id]["last_active"]:
                sessions_map[sess_id]["last_active"] = timestamp

    # Convert to list and sort by last active timestamp descending (most recent first)
    sessions_list = list(sessions_map.values())
    sessions_list.sort(key=lambda s: s['last_active'], reverse=True)
    
    return jsonify(sessions_list)

@app.route('/api/sessions/<session_id>', methods=['GET'])
def get_session_history(session_id):
    """Retrieves all chat messages for a specific session ID."""
    conversations = read_conversations()
    session_history = [entry for entry in conversations if entry.get('session_id') == session_id]
    
    # Sort messages chronologically by timestamp
    session_history.sort(key=lambda x: x.get('timestamp', ''))
    
    return jsonify(session_history)

@app.route('/api/sessions/<session_id>', methods=['DELETE'])
def delete_session(session_id):
    """Deletes all conversation entries associated with a specific session ID."""
    conversations = read_conversations()
    filtered_conversations = [entry for entry in conversations if entry.get('session_id') != session_id]
    
    if len(conversations) == len(filtered_conversations):
        return jsonify({"message": f"Session {session_id} not found", "deleted": False}), 404
        
    if write_conversations(filtered_conversations):
        return jsonify({"message": f"Session {session_id} deleted successfully", "deleted": True})
    else:
        return jsonify({"message": "Failed to update local storage file", "deleted": False}), 500

@app.route('/api/chat', methods=['POST'])
def chat():
    """
    Receives user message, runs OpenAI Chat Completion, saves the dialogue
    to conversation.json, and returns the response details.
    """
    data = request.json or {}
    user_message = (data.get('message') or '').strip()
    session_id = (data.get('session_id') or '').strip()
    
    if not user_message:
        return jsonify({"error": "Message is required"}), 400
        
    # Generate a new session_id if none is provided
    if not session_id:
        session_id = str(uuid.uuid4())
        
    # Check if API Key is configured
    client = get_openai_client()
    if not client:
        # Mock responsive UI support in case user hasn't configured OpenAI API Key yet
        # This keeps the UI functional and alerts the developer with a clear placeholder instruction.
        mock_response = (
            "### Setup Incomplete\n\n"
            "It looks like your OpenAI API Key is not set yet. Please follow these steps to configure your credentials:\n\n"
            "1. Open the file [config.py](file:///c:/Users/MONIKA/OneDrive/Desktop/chatbot/backend/config.py) in your editor.\n"
            "2. Replace 'YOUR_OPENAI_API_KEY_HERE' with your actual OpenAI API secret key (usually starts with sk-).\n"
            "3. Save the file and restart/refresh the chat.\n\n"
            "*Note: This message is a fallback from the backend error handling system.*"
        )
        
        # Save mock entry so local storage schema works immediately
        entry_id = str(uuid.uuid4())
        timestamp = datetime.utcnow().isoformat() + 'Z'
        
        mock_entry = {
            "id": entry_id,
            "session_id": session_id,
            "timestamp": timestamp,
            "user_message": user_message,
            "bot_response": mock_response,
            "metadata": {
                "model": "local-fallback-warning",
                "status": "openai_key_missing"
            }
        }
        
        conversations = read_conversations()
        conversations.append(mock_entry)
        write_conversations(conversations)
        
        return jsonify(mock_entry)

    try:
        # Fetch conversation logs of the session for context history
        conversations = read_conversations()
        session_history = [entry for entry in conversations if entry.get('session_id') == session_id]
        session_history.sort(key=lambda x: x.get('timestamp', ''))
        
        # Construct message payload for OpenAI
        messages = [
            {"role": "system", "content": "You are Nexora AI, a premium conversational assistant. Format code blocks using triple backticks with syntax identifiers."}
        ]
        
        # Append history (limited to last 10 rounds of conversation to prevent token blowup)
        for history_entry in session_history[-10:]:
            messages.append({"role": "user", "content": history_entry.get('user_message', '')})
            messages.append({"role": "assistant", "content": history_entry.get('bot_response', '')})
            
        # Append current user prompt
        messages.append({"role": "user", "content": user_message})
        
        # Call OpenAI Chat Completion API
        completion = client.chat.completions.create(
            model=OPENAI_MODEL,
            messages=messages
        )
        
        bot_response = completion.choices[0].message.content
        usage = completion.usage
        
        # Save output details in local database
        entry_id = str(uuid.uuid4())
        timestamp = datetime.utcnow().isoformat() + 'Z'
        
        metadata = {
            "model": OPENAI_MODEL,
            "prompt_tokens": usage.prompt_tokens if usage else 0,
            "completion_tokens": usage.completion_tokens if usage else 0,
            "total_tokens": usage.total_tokens if usage else 0
        }
        
        new_entry = {
            "id": entry_id,
            "session_id": session_id,
            "timestamp": timestamp,
            "user_message": user_message,
            "bot_response": bot_response,
            "metadata": metadata
        }
        
        conversations.append(new_entry)
        write_conversations(conversations)
        
        return jsonify(new_entry)
        
    except Exception as e:
        print(f"OpenAI API Call failed: {e}")
        return jsonify({"error": f"OpenAI API Call failed: {str(e)}"}), 500

if __name__ == '__main__':
    # Run the server on port 5000
    app.run(debug=True, host='127.0.0.1', port=5000)
