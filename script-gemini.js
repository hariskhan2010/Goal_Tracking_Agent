// Goal Tracking Agent - Gemini Integration
import { GoogleGenerativeAI } from "@google/generative-ai";

class GoalTrackingAgent {
    constructor() {
        this.goals = [];
        this.apiKey = null;
        this.geminiModel = null;
        this.chatHistory = [];
        this.initializeElements();
        this.loadGoals();
        this.setupEventListeners();
        this.initializeGemini();
    }

    initializeElements() {
        this.chatHistoryEl = document.getElementById('chatHistory');
        this.userInput = document.getElementById('userInput');
        this.sendButton = document.getElementById('sendButton');
        this.goalsList = document.getElementById('goalsList');
    }

    setupEventListeners() {
        this.sendButton.addEventListener('click', () => this.handleUserMessage());
        this.userInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.handleUserMessage();
            }
        });
    }

    async initializeGemini() {
        // Load API key from environment (in a real app, this would come from your backend)
        // For security reasons, API keys should never be stored client-side in production
        // This is just for demonstration purposes
        try {
            // In a real implementation, you would fetch this securely from your backend
            this.apiKey = localStorage.getItem('gemini_api_key') || null;
            if (this.apiKey) {
                const genAI = new GoogleGenerativeAI(this.apiKey);
                this.geminiModel = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
                console.log('Gemini API initialized');
            } else {
                console.warn('No API key found. Using demo mode.');
            }
        } catch (error) {
            console.error('Error initializing Gemini:', error);
        }
    }

    async handleUserMessage() {
        const message = this.userInput.value.trim();
        if (!message) return;

        this.addUserMessage(message);
        this.userInput.value = '';

        // Show loading indicator
        const loadingMessage = this.addBotMessage('Thinking...', true);
        
        try {
            let response;
            if (this.geminiModel) {
                response = await this.getGeminiResponse(message);
            } else {
                // Fallback to local processing if no API key
                response = await this.getLocalResponse(message);
            }
            
            // Remove loading indicator and add actual response
            loadingMessage.remove();
            this.addBotMessage(response.text);
            
            // Update goals if needed
            if (response.updateGoals) {
                this.updateGoalsDisplay();
            }
        } catch (error) {
            console.error('Error processing message:', error);
            loadingMessage.remove();
            this.addBotMessage('Sorry, I encountered an error processing your request.');
        }
    }

    async getGeminiResponse(userMessage) {
        // Prepare the conversation context for Gemini
        const prompt = `
        You are a helpful goal tracking assistant. The user wants to track their goals and progress through conversation.
        
        Goals in the system:
        ${this.goals.length > 0 ? this.goals.map(g => `- ${g.title} (${g.progress}% - ${g.status})`).join('\n') : 'No goals yet'}
        
        User message: ${userMessage}
        
        Respond to the user's message in a helpful and conversational way. If they're asking to create a goal, 
        update a goal, or check progress, acknowledge this and provide a response that indicates the action taken.
        
        Be encouraging and supportive. If they're making progress, celebrate it!
        
        Respond with a JSON object in this format:
        {
          "text": "Your response to the user",
          "action": "create_goal|update_goal|check_progress|other",
          "goal_info": {
            "title": "Goal title if applicable",
            "description": "Goal description if applicable",
            "progress_change": 0 // Amount to change progress by if updating
          }
        }
        `;
        
        try {
            const result = await this.geminiModel.generateContent(prompt);
            const response = await result.response;
            const text = response.text();
            
            // Parse the response to determine if goals need updating
            let parsedResponse;
            try {
                // Try to extract JSON from the response
                const jsonMatch = text.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    parsedResponse = JSON.parse(jsonMatch[0]);
                } else {
                    // If no JSON found, create a simple response
                    parsedResponse = { text: text, action: 'other', goal_info: {} };
                }
            } catch (e) {
                // If JSON parsing fails, treat the whole text as the response
                parsedResponse = { text: text, action: 'other', goal_info: {} };
            }
            
            // Handle actions based on the response
            let updateGoals = false;
            
            switch (parsedResponse.action) {
                case 'create_goal':
                    if (parsedResponse.goal_info.title) {
                        const newGoal = {
                            id: Date.now(),
                            title: parsedResponse.goal_info.title,
                            description: parsedResponse.goal_info.description || parsedResponse.goal_info.title,
                            progress: 0,
                            status: 'Not Started',
                            createdAt: new Date()
                        };
                        
                        this.goals.push(newGoal);
                        this.saveGoals();
                        updateGoals = true;
                    }
                    break;
                    
                case 'update_goal':
                    if (parsedResponse.goal_info.progress_change) {
                        if (this.goals.length > 0) {
                            const latestGoal = this.goals[this.goals.length - 1];
                            latestGoal.progress = Math.max(0, Math.min(100, latestGoal.progress + parsedResponse.goal_info.progress_change));
                            
                            if (latestGoal.progress >= 100) {
                                latestGoal.status = 'Completed';
                            } else if (latestGoal.progress > 0) {
                                latestGoal.status = 'In Progress';
                            }
                            
                            this.saveGoals();
                            updateGoals = true;
                        }
                    }
                    break;
                    
                case 'check_progress':
                    updateGoals = true;
                    break;
            }
            
            return {
                text: parsedResponse.text || text,
                updateGoals: updateGoals
            };
        } catch (error) {
            console.error('Error calling Gemini API:', error);
            // Fallback to local processing
            return await this.getLocalResponse(userMessage);
        }
    }

    async getLocalResponse(message) {
        // Local fallback processing when Gemini is not available
        message = message.toLowerCase();
        
        // Check for goal creation commands
        if (message.includes('create') || message.includes('new goal') || message.includes('add goal')) {
            const goalMatch = message.match(/(?:create|new|add)\s+(?:a\s+)?goal\s+to\s+(.+)/i);
            if (goalMatch) {
                const goalDescription = goalMatch[1];
                const newGoal = {
                    id: Date.now(),
                    title: goalDescription.charAt(0).toUpperCase() + goalDescription.slice(1),
                    description: goalDescription,
                    progress: 0,
                    status: 'Not Started',
                    createdAt: new Date()
                };
                
                this.goals.push(newGoal);
                this.saveGoals();
                
                return {
                    text: `I've created a new goal for you: "${newGoal.title}". I'll help you track your progress on this.`,
                    updateGoals: true
                };
            }
        }
        
        // Check for progress updates
        if (message.includes('progress') || message.includes('how am i doing') || message.includes('how\'m i doing')) {
            if (this.goals.length === 0) {
                return {
                    text: 'You don\'t have any goals set up yet. Would you like to create one?',
                    updateGoals: false
                };
            }
            
            const totalGoals = this.goals.length;
            const completedGoals = this.goals.filter(goal => goal.progress >= 100).length;
            const avgProgress = this.goals.reduce((sum, goal) => sum + goal.progress, 0) / totalGoals;
            
            let progressSummary = `You have ${totalGoals} goals in total. `;
            progressSummary += `${completedGoals} goal${completedGoals !== 1 ? 's' : ''} completed. `;
            progressSummary += `Your average progress is ${Math.round(avgProgress)}%.`;
            
            return {
                text: progressSummary,
                updateGoals: false
            };
        }
        
        // Check for goal listing
        if (message.includes('my goals') || message.includes('list goals') || message.includes('show goals')) {
            if (this.goals.length === 0) {
                return {
                    text: 'You don\'t have any goals yet. Create one by saying something like "Create a goal to exercise daily".',
                    updateGoals: false
                };
            }
            
            const goalsText = this.goals.map((goal, index) => 
                `${index + 1}. ${goal.title} (${goal.progress}%)`
            ).join('\n');
            
            return {
                text: `Here are your goals:\n${goalsText}`,
                updateGoals: true
            };
        }
        
        // Check for goal updates
        if (message.includes('update') || message.includes('done') || message.includes('completed')) {
            if (this.goals.length > 0) {
                const latestGoal = this.goals[this.goals.length - 1];
                latestGoal.progress = Math.min(latestGoal.progress + 25, 100);
                
                if (latestGoal.progress >= 100) {
                    latestGoal.status = 'Completed';
                } else {
                    latestGoal.status = 'In Progress';
                }
                
                this.saveGoals();
                
                return {
                    text: `I've updated your progress on "${latestGoal.title}". Current progress: ${latestGoal.progress}%`,
                    updateGoals: true
                };
            }
        }
        
        // Default response
        return {
            text: 'I understand you want to track your goals. You can ask me to create goals, check progress, or update your goals. For example, say "Create a goal to drink 8 glasses of water daily" or "How am I progressing?"',
            updateGoals: false
        };
    }

    addUserMessage(text) {
        const messageDiv = document.createElement('div');
        messageDiv.className = 'message user-message';
        messageDiv.innerHTML = `
            <h3>You:</h3>
            <p>${this.escapeHtml(text)}</p>
        `;
        this.chatHistoryEl.appendChild(messageDiv);
        this.scrollToBottom();
    }

    addBotMessage(text, isLoading = false) {
        const messageDiv = document.createElement('div');
        messageDiv.className = 'message bot-message';
        
        if (isLoading) {
            messageDiv.innerHTML = `
                <h3>Agent:</h3>
                <p><span class="loading"></span> ${this.escapeHtml(text)}</p>
            `;
        } else {
            messageDiv.innerHTML = `
                <h3>Agent:</h3>
                <p>${this.escapeHtml(text)}</p>
            `;
        }
        
        this.chatHistoryEl.appendChild(messageDiv);
        this.scrollToBottom();
        return messageDiv; // Return the element so it can be removed later if needed
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    scrollToBottom() {
        this.chatHistoryEl.scrollTop = this.chatHistoryEl.scrollHeight;
    }

    updateGoalsDisplay() {
        this.goalsList.innerHTML = '';
        
        if (this.goals.length === 0) {
            this.goalsList.innerHTML = '<p>No goals yet. Create your first goal!</p>';
            return;
        }
        
        this.goals.forEach(goal => {
            const goalElement = document.createElement('div');
            goalElement.className = 'goal-item';
            goalElement.innerHTML = `
                <div class="goal-title">${this.escapeHtml(goal.title)}</div>
                <div class="goal-description">${this.escapeHtml(goal.description)}</div>
                <div class="goal-progress">
                    <div class="progress-bar" style="width: ${goal.progress}%"></div>
                </div>
                <div class="goal-status">${goal.status} - ${goal.progress}%</div>
            `;
            this.goalsList.appendChild(goalElement);
        });
    }

    saveGoals() {
        localStorage.setItem('goals', JSON.stringify(this.goals));
    }

    loadGoals() {
        const savedGoals = localStorage.getItem('goals');
        if (savedGoals) {
            this.goals = JSON.parse(savedGoals);
        }
        this.updateGoalsDisplay();
    }
}

// Initialize the agent when the page loads
document.addEventListener('DOMContentLoaded', () => {
    // Check if we're in an environment that supports modules
    if (typeof module !== 'undefined' && module.exports) {
        // Node.js environment
        module.exports = GoalTrackingAgent;
    } else {
        // Browser environment
        new GoalTrackingAgent();
    }
});