#!/usr/bin/env python3
"""
LoopPrep AI - Quick Start Script
Checks prerequisites and starts the server
"""
import subprocess
import sys
import os
from pathlib import Path

def check_postgres():
    """Check if PostgreSQL is accessible"""
    try:
        result = subprocess.run(
            ["pg_isready", "-h", "localhost", "-p", "5432"],
            capture_output=True, timeout=5
        )
        return result.returncode == 0
    except (FileNotFoundError, subprocess.TimeoutExpired):
        return False

def main():
    print("🚀 LoopPrep AI - Backend Startup")
    print("=" * 50)

    # Check .env
    env_path = Path(".env")
    if not env_path.exists():
        print("❌ .env file not found! Copying from .env.example...")
        import shutil
        shutil.copy(".env.example", ".env")
        print("✅ .env created. Please edit it with your values.")

    # Read env
    from dotenv import load_dotenv
    load_dotenv()

    api_key = os.getenv("OPENAI_API_KEY", "")
    db_url = os.getenv("DATABASE_URL", "")

    if not api_key or api_key == "sk-your-openai-api-key-here":
        print("⚠️  WARNING: OPENAI_API_KEY not set. AI features will not work.")
        print("   Edit backend/.env and set your OpenAI API key.")

    print(f"✅ Database URL: {db_url[:50]}...")
    print(f"✅ OpenAI Model: {os.getenv('OPENAI_MODEL', 'gpt-4o')}")
    print(f"✅ Environment: {os.getenv('ENVIRONMENT', 'development')}")
    print()
    print("🌐 Starting server at http://localhost:8000")
    print("📚 API Docs at http://localhost:8000/docs")
    print()

    # Start uvicorn
    os.execvp("uvicorn", [
        "uvicorn", "app.main:app",
        "--reload",
        "--host", "0.0.0.0",
        "--port", "8000",
        "--log-level", "info",
    ])

if __name__ == "__main__":
    main()
