# Data Management Tool (DMT)

DMT is an Electron.js application that processes local files using locally running LLMs (Large Language Models) and VLMs (Vision Language Models) to generate quality scores and metadata.

## Features

- File explorer interface for selecting and processing folders
- Local AI processing using LLMs and VLMs
- Background processing with idle detection
- SQLite database for storing processing state and metadata
- Cross-platform system tray integration
- Remote API integration for user authentication and model updates

## Development Setup

### Prerequisites

- Node.js (version 16.x or higher)
- npm (version 8.x or higher) or yarn (version 1.x or higher)
- Python (version 3.8 or higher) - Required for node-llama-cpp
- Build tools (gcc, g++, make, etc.)

### Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd dmt
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

### Running the Application

During development:
```bash
npm run dev
```

## Project Structure

```
dmt/
├── src/
│   ├── main/           # Main Electron process
│   ├── renderer/       # Renderer process (UI)
│   ├── preload/        # Preload scripts
│   └── assets/         # Static assets
├── models/             # Local AI model files
│   ├── llm/            # LLM model files
│   └── vlm/            # VLM model files
├── data/               # Local data storage
├── docs/               # Documentation files
├── package.json        # Project dependencies and scripts
└── README.md           # Project overview
```

## Documentation

For detailed documentation, please refer to the [docs](./docs) directory:

- [TODO.md](./docs/TODO.md) - Project tasks and milestones
- [PROGRESS.md](./docs/PROGRESS.md) - Implementation progress tracking
- [TECHNICAL.md](./docs/TECHNICAL.md) - Technical specifications
- [SETUP.md](./docs/SETUP.md) - Setup and installation guide

## Contributing

Please refer to the TODO list and current progress status before starting work on any features. All contributions should align with the technical specifications outlined in the documentation.

## License

This project is licensed under the MIT License.