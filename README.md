# Goal Tracking Agent

A conversational agent that tracks goals and monitors progress through natural language interactions using the Gemini-2.5-flash LLM.

## Features

- Natural language goal creation and management
- Progress tracking and monitoring
- Conversational interface for easy interaction
- Goal categorization and prioritization
- Integration with Google's Gemini AI for enhanced interactions

## Setup Instructions

### Prerequisites

- Node.js (v14 or higher)
- A Gemini API key from Google AI Studio

### Installation

1. Clone or download this repository
2. Navigate to the project directory
3. Install dependencies:

```bash
npm install
```

4. Create a `.env` file in the root directory with your Gemini API key:

```env
GEMINI_API_KEY=your_gemini_api_key_here
```

### Running the Application

#### Option 1: Using the development server

```bash
npm run dev
```

Then open your browser to `http://localhost:3000`

#### Option 2: Using Node.js server (recommended for production)

```bash
npm start
```

Then open your browser to `http://localhost:3000`

## Usage

Interact with the agent through natural language commands such as:

- "Create a new goal to exercise daily"
- "How am I progressing on my goals?"
- "Update my exercise goal - I did it today!"
- "Show me my goals"
- "I completed my reading goal"

The agent will understand your commands and help manage your goals accordingly.

## Architecture

The system consists of:
- Frontend: HTML, CSS, and JavaScript for the user interface
- Backend: Node.js server to handle API requests securely
- AI Integration: Google's Gemini-2.5-flash model for natural language understanding
- Data Storage: Local storage for goal persistence in the browser

## Security Note

For security reasons, API keys should never be stored client-side in production environments. This implementation includes a backend server to handle API requests securely.

## Technologies Used

- HTML5, CSS3, JavaScript (ES6+)
- Google Generative AI SDK
- Node.js
- Express.js
- Gemini-2.5-flash model