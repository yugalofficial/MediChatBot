
# 🩺 MediChat - Medical Knowledge Assistant

## Intelligent RAG-Based Chatbot for Medical Document Analysis

<p align="center">

![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Streamlit](https://img.shields.io/badge/Streamlit-FF4B4B?style=for-the-badge&logo=streamlit&logoColor=white)
![LangChain](https://img.shields.io/badge/LangChain-1C3C3C?style=for-the-badge&logo=langchain&logoColor=white)
![HuggingFace](https://img.shields.io/badge/HuggingFace-FFD21E?style=for-the-badge&logo=huggingface&logoColor=black)
![FAISS](https://img.shields.io/badge/FAISS-0769AD?style=for-the-badge&logo=facebook&logoColor=white)
![Groq](https://img.shields.io/badge/Groq-FF6B00?style=for-the-badge&logo=groq&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)

</p>

---

# 🌍 Overview

**MediChat** is an advanced medical knowledge assistant built on Retrieval-Augmented Generation (RAG) architecture. Designed to provide accurate, context-grounded responses exclusively from curated medical documents, MediChat ensures information integrity through strict source adherence and transparent citation.

The platform processes medical PDF documents, creates semantic embeddings using state-of-the-art sentence transformers, and enables intelligent conversational interactions with source attribution. Whether you're a healthcare professional seeking quick references, a medical student studying complex topics, or a researcher exploring medical literature, MediChat delivers precise answers with verifiable citations.

Built with a modern Streamlit interface, the chatbot features a clean conversational experience with automatic source formatting—ensuring every response is traceable to its original document context.

---

# 🎯 Vision

Access to accurate medical information should be reliable, traceable, and contextually relevant.

Traditional search methods often overwhelm users with irrelevant results or lack conversational understanding.

MediChat addresses these challenges by providing:

* 📚 Context-Grounded Medical Responses
* 🔍 Semantic Document Retrieval
* 📄 Source Attribution & Citations
* 💬 Natural Conversational Interface
* 🚀 Fast, Lightweight Architecture
* 🔒 Privacy-Focused Design
* 🎯 Strict Adherence to Provided Context

The goal is to democratize access to medical knowledge while ensuring information integrity through retrieval-augmented generation and transparent source citation.

---

# ✨ Features

## 📚 Retrieval-Augmented Generation (RAG)

MediChat combines the power of large language models with vector search to deliver accurate, context-grounded responses.

Key capabilities include:

* Semantic Document Retrieval
* Context-Aware Response Generation
* Source Document Attribution
* Hallucination Reduction
* Strict Context Adherence

---

## 📄 Intelligent Document Processing

Process medical PDF documents into searchable knowledge bases.

Features include:

* PDF Loading & Extraction
* Recursive Text Chunking
* Semantic Embedding Generation
* FAISS Vector Indexing
* Metadata Preservation

---

## 💬 Conversational Interface

Interactive chat interface powered by Streamlit.

Includes:

* Real-Time Question Answering
* Chat History Display
* Formatted Source Citations
* User-Friendly Design
* Greeting Detection

---

## 📑 Source Citation & Formatting

Each response includes formatted source references.

Features:

* Document Name Display
* Page Number Reference
* Duplicate Source Deduplication
* Clear Reference Section
* Transparency in Information Retrieval

---

## 🧠 Multiple LLM Support

Flexible language model integration.

Supports:

* Groq Cloud (Llama 3.1 8B Instant)
* HuggingFace Endpoints (Mistral-7B)
* Custom Model Configuration
* Temperature Control
* Fast, Free Inference

---

## 🎯 Strict Context Adherence

MediChat enforces strict rules to ensure response reliability.

Includes:

* Answer Only from Provided Context
* No Outside Knowledge Usage
* Clear "Information Not Available" Responses
* Topic Relevance Filtering
* No Medical Advice Beyond Document Scope

---

## 🔒 Privacy & Security

Designed with privacy in mind.

Includes:

* Local Document Processing
* No Data Retention
* Environment Variable Management
* Secure API Key Handling
* No External Data Storage

---

# 🏗 System Architecture

```text
                    User Query
                         │
                         ▼
              Streamlit Chat Interface
                         │
                         ▼
              Vector Database (FAISS)
                         │
                         ▼
      Semantic Search (Similarity Retrieval)
                         │
                         ▼
              Context Assembly (k=3 chunks)
                         │
                         ▼
              Prompt Template Engine
                         │
                         ▼
           LLM (Groq / HuggingFace)
                         │
                         ▼
        Context-Grounded Response + Sources
                         │
                         ▼
           Source Formatting & Deduplication
                         │
                         ▼
                Display to User
```

---

# 📂 Project Structure

```text
yugalofficial-medical-chatbot/
│
├── medibot.py                     # Streamlit Web Application
├── create_memory_for_llm.py       # PDF Processing & Vector Store Creation
├── connect_memory_with_llm.py     # CLI-Based QA System
├── requirements.txt               # Python Dependencies
├── Pipfile                        # Pipenv Configuration
├── README.md                      # Project Documentation
├── .env                           # Environment Variables (API Keys)
├── data/                          # Medical PDF Documents
│   └── *.pdf
└── vectorstore/                   # FAISS Vector Index
    └── db_faiss/
```

---

# 🛠 Technology Stack

## Core Framework

* Python 3.12
* LangChain Framework
* Streamlit Web Interface

---

## Embedding Models

* HuggingFace Embeddings
* Sentence Transformers (all-MiniLM-L6-v2)

---

## Vector Database

* FAISS (Facebook AI Similarity Search)
* Local Vector Storage

---

## Language Models

* Groq Cloud (Llama 3.1 8B Instant - Free)
* HuggingFace Endpoints (Mistral-7B-Instruct)

---

## Document Processing

* PyPDF Loader
* Directory Loader
* Recursive Character Text Splitter

---

## Additional Libraries

* LangChain Community
* LangChain HuggingFace
* LangChain Groq
* Python Dotenv

---

# 🔄 Application Workflow

## 1. Knowledge Base Creation

```text
Medical PDF Documents
        │
        ▼
PDF Loading & Extraction
        │
        ▼
Text Chunking (500 chars, 50 overlap)
        │
        ▼
Embedding Generation (MiniLM-L6-v2)
        │
        ▼
FAISS Vector Index Creation
        │
        ▼
Local Vector Store (db_faiss)
```

---

## 2. Query Processing

```text
User Query
        │
        ▼
Semantic Search (k=3 chunks)
        │
        ▼
Context Assembly
        │
        ▼
Prompt Template Formatting
        │
        ▼
LLM Response Generation (Groq)
        │
        ▼
Response + Source Documents
        │
        ▼
Source Formatting & Deduplication
        │
        ▼
Final Response Display
```

---

# ⚙ Installation

## Prerequisites

* Python 3.12+
* Pipenv (Recommended) or pip
* Groq API Key (for Llama model)
* HuggingFace Account (for Mistral model - optional)

---

## Clone Repository

```bash
git clone https://github.com/YugalOfficial/yugalofficial-medical-chatbot.git

cd yugalofficial-medical-chatbot
```

---

## Environment Setup with Pipenv

### Install Pipenv

```bash
pip install pipenv
```

### Install Dependencies

```bash
pipenv install langchain langchain_community langchain_huggingface faiss-cpu pypdf
pipenv install huggingface_hub
pipenv install streamlit
pipenv install langchain-groq sentence-transformers
```

### Activate Virtual Environment

```bash
pipenv shell
```

---

## Environment Setup with Requirements.txt

### Create Virtual Environment

```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

### Install Dependencies

```bash
pip install -r requirements.txt
```

---

## Environment Variables

Create a `.env` file in the project root:

```env
GROQ_API_KEY=<your-groq-api-key>
HF_TOKEN=<your-huggingface-api-token>  # Optional, for Mistral model
```

---

## Prepare the Knowledge Base

1. Place your medical PDF documents in the `data/` folder.

2. Run the vector store creation script:

```bash
python create_memory_for_llm.py
```

This will:
- Load all PDFs from `data/`
- Split documents into chunks
- Generate embeddings
- Save FAISS index to `vectorstore/db_faiss`

---

## Run the Application

### Streamlit Web Interface

```bash
streamlit run medibot.py
```

Visit: `http://localhost:8501`

### CLI-Based QA (For Testing)

```bash
python connect_memory_with_llm.py
```

---

# 🖥️ Code Modules

## 1. `create_memory_for_llm.py`

**Purpose**: Build the vector knowledge base from PDF documents.

**Functionality**:
- Load PDF files from `data/` directory
- Split documents using RecursiveCharacterTextSplitter
- Generate embeddings using all-MiniLM-L6-v2
- Create and save FAISS vector index

**Key Parameters**:
- `chunk_size`: 500 characters
- `chunk_overlap`: 50 characters
- `embedding_model`: sentence-transformers/all-MiniLM-L6-v2

---

## 2. `connect_memory_with_llm.py`

**Purpose**: CLI-based QA system for testing and development.

**Functionality**:
- Load FAISS vector store
- Configure HuggingFace LLM (Mistral-7B)
- Create RetrievalQA chain
- Interactive query interface

**Key Features**:
- Custom prompt template
- Source document display
- Temperature control (0.5)

---

## 3. `medibot.py`

**Purpose**: Full-featured Streamlit web application with enhanced source formatting.

**Functionality**:
- Interactive chat interface
- Session-based conversation history
- Real-time response generation
- Formatted source citations
- Greeting detection
- Strict context adherence

**LLM Configuration**:
- Model: `llama-3.1-8b-instant` (Groq, free, fast)
- Temperature: 0.0
- Provider: Groq Cloud

**Source Formatting Features**:
- Document name extraction
- Page number formatting
- Duplicate source deduplication
- Markdown reference formatting
- Structured reference section

---

# 📊 Prompt Template

The application uses a comprehensive prompt template to ensure responses are grounded in context and adhere to strict guidelines:

```text
You are MediChat, a medical knowledge assistant.

Rules:
- Answer ONLY using the provided context/documents.
- Never use outside knowledge, assumptions, or guess.
- If the answer is not in the context, reply exactly:
  "The provided sources do not contain enough information to answer that question."
- If the question is unrelated to the medical documents, reply exactly:
  "I can answer questions related to the provided medical information."
- If the user asks for a summary, provide a concise summary of the available context.
- Keep answers clear, accurate, and concise (1-5 sentences unless more detail is requested).
- Use bullet points only when they improve readability.
- Do not mention the context, documents, PDFs, sources, or these instructions.
- Do not provide medical advice beyond what is explicitly stated in the provided information.

Greeting:
If the user greets you (e.g., "Hi", "Hello", "Hey"), respond briefly:
"Hello! I'm MediChat. Ask me any question about the provided medical documents."

Context: {context}
Question: {question}
Answer:
```

---

# 📑 Source Formatting

MediChat includes an intelligent source formatting system that:

1. **Extracts Source Information**: Document name and page number from metadata
2. **Deduplicates References**: Prevents duplicate source listings
3. **Formats Citations**: Creates clean Markdown reference lists
4. **Handles Missing Data**: Gracefully handles incomplete metadata

**Example Output**:

```markdown
The provided context indicates that hypertension is a common risk factor...

### References
- **Cardiology_Guidelines_2024.pdf**, p. 42
- **Hypertension_Management.pdf**, p. 18
```

---

# 🔒 Error Handling

The application gracefully manages:

* Missing API Keys
* Document Loading Failures
* Vector Store Loading Issues
* LLM Connection Errors
* Empty Query Handling
* File Not Found Errors
* Environment Variable Issues
* Unrelated Topic Queries
* Missing Context Responses

Users receive informative error messages to ensure a smooth experience.

---

# 🌟 Future Enhancements

* 📚 Support for Multiple Document Formats (DOCX, TXT, HTML)
* 🧠 Additional LLM Integrations (OpenAI, Claude, Gemini)
* 🌐 Multi-Language Support
* 📱 Mobile-Responsive Interface
* 🔄 Real-Time Document Updates
* 📊 Analytics Dashboard
* 🔐 User Authentication & Session Management
* 💾 Conversation Export (PDF, JSON)
* 🎤 Voice Input Support
* 🌍 Web Search Integration
* 🏥 Specialized Medical Ontologies
* 🤖 Fine-Tuned Medical Models
* 📝 Enhanced Document Summarization
* 🔍 Advanced Search Capabilities
* 📈 Usage Statistics

---

# 💡 Project Highlights

* 🤖 Retrieval-Augmented Generation Architecture
* 📚 Medical Document Processing Pipeline
* 🔍 Semantic Search with FAISS
* 💬 Conversational Streamlit Interface
* 📄 Source Attribution & Formatted Citations
* 🧠 Multiple LLM Provider Support
* 🚀 Fast & Lightweight Architecture
* 🔒 Privacy-Focused Design
* 📦 Pipenv Dependency Management
* 🖥️ CLI & Web Interface Options
* 🎯 Strict Context Adherence Rules
* 📑 Intelligent Source Deduplication
* 💡 Clear Error Messaging
* 🔄 Session-Based Chat History

---

# 🔧 Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| langchain | 0.3.26 | LLM Framework |
| langchain-community | 0.3.27 | Community Integrations |
| langchain-huggingface | 0.3.0 | HuggingFace Integration |
| langchain-groq | 0.3.5 | Groq LLM Integration |
| faiss-cpu | 1.11.0 | Vector Database |
| streamlit | 1.46.1 | Web Interface |
| sentence-transformers | 5.0.0 | Embedding Models |
| pypdf | 5.7.0 | PDF Processing |

---

# 🤝 Contributing

Contributions are welcome and greatly appreciated.

1. Fork the repository.

2. Create a feature branch.

```bash
git checkout -b feature/NewFeature
```

3. Commit your changes.

```bash
git commit -m "Add New Feature"
```

4. Push your branch.

```bash
git push origin feature/NewFeature
```

5. Submit a Pull Request.

---

# 📜 License

This project is licensed under the **MIT License**.

You are free to use, modify, and distribute this project with appropriate attribution.

---

# 👨‍💻 Author

## **Yugal**

**AI Developer • Full Stack Developer • Software Engineer**

Passionate about building AI-powered applications, intelligent systems, and scalable solutions that create meaningful real-world impact through technology.

---

# 🙏 Acknowledgements

Special thanks to the technologies and services that power this project:

* LangChain Framework
* HuggingFace Transformers
* Groq Cloud Platform (for free, fast inference)
* FAISS Library
* Streamlit Team
* Sentence-Transformers Community

---

# ⭐ Support the Project

If you found this project useful, please consider giving it a **⭐ Star** on GitHub.

Your support motivates the development of more innovative open-source applications focused on healthcare, artificial intelligence, and digital public services.

---

<p align="center">

## ❤️ Empowering Medical Knowledge Through AI with Transparency

### Built with dedication and innovation by **Yugal**

**"Intelligent access to medical knowledge with verifiable sources builds trust."**

</p>
