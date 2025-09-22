# DMT Setup and Installation Guide

## Prerequisites

Before setting up the DMT project, ensure you have the following installed on your system:

- **Node.js** (version 16.x or higher)
- **npm** (version 8.x or higher) or **yarn** (version 1.x or higher)
- **Python** (version 3.8 or higher) - Required for node-llama-cpp
- **Git** (for version control)
- **Build tools** (gcc, g++, make, etc.)

## Project Initialization

### 1. Clone the Repository
```bash
git clone <repository-url>
cd dmt
```

### 2. Install Dependencies
```bash
# Using npm
npm install

# Or using yarn
yarn install
```

## Electron.js Setup

### Installation
The project uses Electron.js as the desktop application framework:

```bash
npm install electron --save-dev
```

### Main Process Configuration
- Entry point: `src/main/main.js`
- Preload script: `src/preload/preload.js`
- Renderer process: `src/renderer/`

## Vue.js and TailwindCSS Setup

### Vue.js Installation
```bash
npm install vue@next
```

### TailwindCSS Installation
```bash
npm install -D tailwindcss@latest postcss@latest autoprefixer@latest
npx tailwindcss init -p
```

### Tailwind Configuration
Create `tailwind.config.js` with the following content:
```javascript
module.exports = {
  content: [
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
```

Add Tailwind directives to your CSS:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

## Local AI Model Setup

### LLM Integration (node-llama-cpp)
Follow the official guide at: https://node-llama-cpp.withcat.ai/guide/electron

1. Install node-llama-cpp:
```bash
npm install node-llama-cpp
```

2. Download a GGUF model file (e.g., LLaMA, Mistral, etc.)

3. Place the model file in the `models/` directory

### VLM Integration
1. Research and select an appropriate local VLM
2. Install required dependencies
3. Place model files in the `models/` directory

## Database Setup

### SQLite Integration
SQLite is included with Node.js through the `sqlite3` package:

```bash
npm install sqlite3
```

### Database Initialization
The application will automatically create the SQLite database file (`dmt.db`) in the user's data directory on first run.

Database schema is defined in `src/main/database.js` and includes:
- Files table for file tracking
- Processing queue table for task management
- Manifests table for processed file metadata

## Project Structure

```
dmt/
├── src/
│   ├── main/           # Main Electron process
│   ├── renderer/       # Renderer process (Vue.js)
│   ├── preload/        # Preload scripts
│   └── assets/         # Static assets
├── models/             # Local AI model files
├── docs/               # Documentation files
├── package.json        # Project dependencies and scripts
└── README.md           # Project overview
```

## Development Scripts

Add the following scripts to your `package.json`:

```json
{
  "scripts": {
    "dev": "electron .",
    "build": "electron-builder",
    "serve": "vue-cli-service serve",
    "build:vue": "vue-cli-service build"
  }
}
```

## Environment Configuration

Create a `.env` file in the project root with the following variables:

```env
# Path to LLM model file
LLM_MODEL_PATH=./models/llama-model.gguf

# Path to VLM model file
VLM_MODEL_PATH=./models/vlm/LFM2-VL-450M.Q2_K.gguf

# Database path
DATABASE_PATH=./data/dmt.db

# Processing configuration
MAX_CONCURRENT_PROCESSES=4
```

## First Run

1. Ensure all prerequisites are installed
2. Place your LLM and VLM model files in the `models/` directory
3. Run the development server:
```bash
npm run dev
```

## Troubleshooting

### Common Issues

1. **Python not found during node-llama-cpp installation**
   - Ensure Python 3.8+ is installed and in your PATH
   - On Windows, you may need to install Windows Build Tools

2. **Build tools missing**
   - On Ubuntu/Debian: `sudo apt-get install build-essential`
   - On CentOS/RHEL: `sudo yum groupinstall "Development Tools"`
   - On Windows: Install Visual Studio Build Tools

3. **Electron not starting**
   - Try clearing node_modules and reinstalling: 
     ```bash
     rm -rf node_modules
     npm install
     ```

4. **Database permissions**
   - Ensure the application has write permissions to the data directory

### Model Requirements

- LLM models should be in GGUF format for node-llama-cpp compatibility
- VLM model format depends on the selected implementation
- Recommended minimum model sizes for adequate performance

## Additional Resources

- Electron.js Documentation: https://www.electronjs.org/docs
- Vue.js Documentation: https://v3.vuejs.org/guide/
- TailwindCSS Documentation: https://tailwindcss.com/docs
- node-llama-cpp Guide: https://node-llama-cpp.withcat.ai/guide/
