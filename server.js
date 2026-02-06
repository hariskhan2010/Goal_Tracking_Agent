// server.js - Backend server for Goal Tracking Agent
const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('.'));

// Serve the main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// API endpoint to get/set Gemini API key (securely)
app.post('/api/configure-key', (req, res) => {
    const { apiKey } = req.body;
    
    // In a real application, you would validate and store this securely
    // For demo purposes, we'll just return success
    if (apiKey && apiKey.startsWith('AIza')) {
        // Store in a secure way (database, encrypted storage, etc.)
        // Never store client-side in production
        res.json({ success: true, message: 'API key configured successfully' });
    } else {
        res.status(400).json({ success: false, message: 'Invalid API key format' });
    }
});

// API endpoint to process user messages through Gemini
app.post('/api/process-message', async (req, res) => {
    const { message, goals } = req.body;
    
    // In a real application, you would call the Gemini API from the server
    // to keep the API key secure
    
    try {
        // This is where you would integrate with the actual Gemini API
        // For now, we'll return a simulated response
        const response = await simulateGeminiResponse(message, goals);
        res.json({ success: true, response });
    } catch (error) {
        console.error('Error processing message:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Error processing message' 
        });
    }
});

// Simulated Gemini response function
async function simulateGeminiResponse(userMessage, goals) {
    // This simulates what the Gemini API would return
    // In a real implementation, this would be replaced with actual API call
    
    userMessage = userMessage.toLowerCase();
    
    // Check for goal creation commands
    if (userMessage.includes('create') || userMessage.includes('new goal') || userMessage.includes('add goal')) {
        const goalMatch = userMessage.match(/(?:create|new|add)\s+(?:a\s+)?goal\s+to\s+(.+)/i);
        if (goalMatch) {
            const goalDescription = goalMatch[1];
            return {
                text: `I've created a new goal for you: "${goalDescription.charAt(0).toUpperCase() + goalDescription.slice(1)}". I'll help you track your progress on this.`,
                action: 'create_goal',
                goal_info: {
                    title: goalDescription.charAt(0).toUpperCase() + goalDescription.slice(1),
                    description: goalDescription,
                }
            };
        }
    }
    
    // Check for progress updates
    if (userMessage.includes('progress') || userMessage.includes('how am i doing')) {
        if (goals.length === 0) {
            return {
                text: 'You don\'t have any goals set up yet. Would you like to create one?',
                action: 'other'
            };
        }
        
        const totalGoals = goals.length;
        const completedGoals = goals.filter(goal => goal.progress >= 100).length;
        const avgProgress = goals.reduce((sum, goal) => sum + goal.progress, 0) / totalGoals;
        
        let progressSummary = `You have ${totalGoals} goals in total. `;
        progressSummary += `${completedGoals} goal${completedGoals !== 1 ? 's' : ''} completed. `;
        progressSummary += `Your average progress is ${Math.round(avgProgress)}%.`;
        
        return {
            text: progressSummary,
            action: 'check_progress'
        };
    }
    
    // Default response
    return {
        text: 'I understand you want to track your goals. You can ask me to create goals, check progress, or update your goals.',
        action: 'other'
    };
}

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});