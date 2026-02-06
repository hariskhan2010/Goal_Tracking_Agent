// Goal Tracking Agent - Main Script
class GoalTrackingAgent {
    constructor() {
        this.goals = [];
        this.apiKey = null;
        this.initializeElements();
        this.loadGoals();
        this.setupEventListeners();
        this.loadApiKey();
    }

    initializeElements() {
        this.chatHistory = document.getElementById('chatHistory');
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

    async loadApiKey() {
        // In a real implementation, you would load this from your backend
        // For demo purposes, we'll simulate loading from .env
        try {
            // This would normally be loaded securely from your server
            // For this demo, we'll just initialize the agent
            console.log('Gemini API integration initialized');
        } catch (error) {
            console.error('Error loading API key:', error);
            this.addBotMessage('Warning: API key not configured. Using demo mode.');
        }
    }

    handleUserMessage() {
        const message = this.userInput.value.trim();
        if (!message) return;

        this.addUserMessage(message);
        this.userInput.value = '';

        // Show loading indicator
        const loadingMessage = this.addBotMessage('Thinking...');
        
        // Process the message and get response
        this.processMessage(message).then(response => {
            // Remove loading indicator and add actual response
            loadingMessage.remove();
            this.addBotMessage(response.text);
            
            // Update goals if needed
            if (response.updateGoals) {
                this.updateGoalsDisplay();
            }
        }).catch(error => {
            console.error('Error processing message:', error);
            loadingMessage.remove();
            this.addBotMessage('Sorry, I encountered an error processing your request.');
        });
    }

    async processMessage(message) {
        // In a real implementation, this would call the Gemini API
        // For now, we'll simulate the response based on keywords
        return new Promise((resolve) => {
            setTimeout(() => {
                const response = this.generateResponse(message);
                resolve(response);
            }, 1000);
        });
    }

    generateResponse(message) {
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
            // Simple implementation - finds the delst recent goal and increases progress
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
        this.chatHistory.appendChild(messageDiv);
        this.scrollToBottom();
    }

    addBotMessage(text) {
        const messageDiv = document.createElement('div');
        messageDiv.className = 'message bot-message';
        messageDiv.innerHTML = `
            <h3>Agent:</h3>
            <p>${this.escapeHtml(text)}</p>
        `;
        this.chatHistory.appendChild(messageDiv);
        this.scrollToBottom();
        return messageDiv; // Return the element so it can be removed later if needed
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    scrollToBottom() {
        this.chatHistory.scrollTop = this.chatHistory.scrollHeight;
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
    new GoalTrackingAgent();
});