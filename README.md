# Agentic Chat Application

A full-stack agentic chat interface combining a React/Vite frontend with a C# .NET backend. This application provides a modular environment for chatting with AI agents, managing specific "skills" (like a web search tool), and maintaining local conversation sessions.

## Project Structure

- **`client/`**: The frontend application built with React, TypeScript, and Vite. Features a responsive chat interface, local session storage, and a dedicated UI for handling agent skills.
- **`Server/`**: The backend API application built with C# .NET 10. Contains the API endpoints required to interface with local AI setups (e.g., `OllamaController`).
- **`.agents/`**: Contains definitions and system instructions for the default agent skills installed in the system.

## External Dependencies

To run this project fully with agentic tooling, you must have the following external services available on your local instance:

### 1. Ollama (Local LLM Engine)
The system communicates directly with [Ollama](https://ollama.com) for local AI text generation.
- **Port:** `11434` (Default)
- **Setup:** Ensure the Ollama daemon is running and that you have pulled models required by your agents.

### 2. SearXNG (Meta-Search Engine)
The web search skill and lookup tool rely on a local instance of SearXNG.
- **Port:** `8080`
- **Requirement:** The `json` search format **must** be enabled within your SearXNG configuration.
- **Docker Setup Example:**
  ```bash
  docker run -d -p 8080:8080 -v "${PWD}/searxng:/etc/searxng" searxng/searxng:latest
  ```
  *(Be sure to edit your `settings.yml` inside the mounted volume and add `json` to the allowed `search.formats` block)*

## Getting Started

### 1. Start the Backend

Navigate to the `Server` directory and start the .NET API:
```bash
cd Server
dotnet run
```

### 2. Start the Frontend

In a separate terminal, navigate to the `client` directory, install Node dependencies, and start Vite:
```bash
cd client
npm install
npm run dev
```

The frontend will run on your local development port (typically `http://localhost:5173`), from which you can interact with the Chat interface and manage agent configurations.
