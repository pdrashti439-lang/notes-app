
import requests

OLLAMA_URL = "http://localhost:11434"
MODEL_NAME = "gemma3:1b"
EMBEDDING_MODEL = "nomic-embed-text"


# Generate note summary
def generate_summary(note_content):
    prompt = f"""
    Summarize the following note in simple and clear language.

    Note:
    {note_content}

    Summary:
    """

    response = requests.post(
        f"{OLLAMA_URL}/api/generate",
        json={
            "model": MODEL_NAME,
            "prompt": prompt,
            "stream": False
        },
        timeout=120
    )

    response.raise_for_status()

    return response.json()["response"].strip()


# Suggest tags for a note
def suggest_tags(note_content):
    prompt = f"""
    Suggest 5 short tags for this note.

    Return only tags separated by commas.
    Do not write explanations.

    Note:
    {note_content}
    """

    response = requests.post(
        f"{OLLAMA_URL}/api/generate",
        json={
            "model": MODEL_NAME,
            "prompt": prompt,
            "stream": False
        },
        timeout=120
    )

    response.raise_for_status()

    result = response.json()["response"].strip()

    tags = [
        tag.strip().replace("#", "")
        for tag in result.split(",")
        if tag.strip()
    ]

    return tags


# Generate embedding for a note
def generate_embedding(text):
    response = requests.post(
        f"{OLLAMA_URL}/api/embeddings",
        json={
            "model": EMBEDDING_MODEL,
            "prompt": text
        },
        timeout=120
    )

    response.raise_for_status()

    return response.json()["embedding"]


# Generate embedding for a question
def generate_question_embedding(question):
    return generate_embedding(question)


# Generate embedding for a note
def generate_embedding(text):
    response = requests.post(
        f"{OLLAMA_URL}/api/embeddings",
        json={
            "model": "nomic-embed-text",
            "prompt": text
        },
        timeout=120
    )

    response.raise_for_status()
    return response.json()["embedding"]


# Generate embedding for a question
def generate_question_embedding(question):
    return generate_embedding(question)