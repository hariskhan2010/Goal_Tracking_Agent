// Goal Tracking Agent - Reliable Simple Script
document.addEventListener('DOMContentLoaded', () => {
    const chatHistory = document.getElementById('chatHistory');
    const userInput = document.getElementById('userInput');
    const sendButton = document.getElementById('sendButton');
    const goalsList = document.getElementById('goalsList');
    
    let goals = [];
    
    // Load goals from localStorage
    function loadGoals() {
        const savedGoals = localStorage.getItem('goals');
        if (savedGoals) {
            goals = JSON.parse(savedGoals);
            updateGoalsDisplay();
        }
    }
    
    // Save goals to localStorage
    function saveGoals() {
        localStorage.setItem('goals', JSON.stringify(goals));
    }
    
    // Update the goals display
    function updateGoalsDisplay() {
        goalsList.innerHTML = '';
        
        if (goals.length === 0) {
            goalsList.innerHTML = '<p>No goals yet. Create your first goal!</p>';
            return;
        }
        
        goals.forEach(goal => {
            const goalElement = document.createElement('div');
            goalElement.className = 'goal-item';
            goalElement.innerHTML = `
                <div class="goal-title">${escapeHtml(goal.title)}</div>
                <div class="goal-description">${escapeHtml(goal.description)}</div>
                <div class="goal-progress">
                    <div class="progress-bar" style="width: ${goal.progress}%"></div>
                </div>
                <div class="goal-status">${goal.status} - ${goal.progress}%</div>
            `;
            goalsList.appendChild(goalElement);
        });
    }
    
    // Add user message to chat
    function addUserMessage(text) {
        const messageDiv = document.createElement('div');
        messageDiv.className = 'message user-message';
        messageDiv.innerHTML = `
            <h3>You:</h3>
            <p>${escapeHtml(text)}</p>
        `;
        chatHistory.appendChild(messageDiv);
        scrollToBottom();
    }
    
    // Add bot message to chat
    function addBotMessage(text, isLoading = false) {
        const messageDiv = document.createElement('div');
        messageDiv.className = 'message bot-message';
        
        if (isLoading) {
            messageDiv.innerHTML = `
                <h3>Agent:</h3>
                <p><span class="loading"></span> ${escapeHtml(text)}</p>
            `;
        } else {
            messageDiv.innerHTML = `
                <h3>Agent:</h3>
                <p>${escapeHtml(text)}</p>
            `;
        }
        
        chatHistory.appendChild(messageDiv);
        scrollToBottom();
        return messageDiv;
    }
    
    // Escape HTML to prevent XSS
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    // Scroll to bottom of chat
    function scrollToBottom() {
        chatHistory.scrollTop = chatHistory.scrollHeight;
    }
    
    // Process user message with improved responses
    function processMessage(message) {
        message = message.toLowerCase().trim();
        
        // Enhanced responses with more personality and detail
        if (message.includes('hello') || message.includes('hi') || message.includes('hey')) {
            return {
                text: "Hello there! I'm your Goal Tracking Assistant. I'm here to help you achieve your goals! What would you like to work on today?",
                updateGoals: false
            };
        }
        
        // Check for goal creation commands
        if (message.includes('create') || message.includes('new goal') || message.includes('add goal') || 
            message.includes('make a goal') || message.includes('i want to')) {
            const goalMatch = message.match(/(?:create|new|add|make a|want to)\s+(?:a\s+)?goal\s+to\s+(.+)/i);
            const goalAltMatch = message.match(/(?:i\s+want\s+to|my\s+goal\s+is\s+to)\s+(.+)/i);
            
            let goalDescription = null;
            if (goalMatch) {
                goalDescription = goalMatch[1];
            } else if (goalAltMatch) {
                goalDescription = goalAltMatch[1];
            }
            
            if (goalDescription) {
                // Clean up the goal description
                goalDescription = goalDescription.replace(/\.$/, '').trim(); // Remove trailing period
                const newGoal = {
                    id: Date.now(),
                    title: goalDescription.charAt(0).toUpperCase() + goalDescription.slice(1),
                    description: goalDescription,
                    progress: 0,
                    status: 'Not Started',
                    createdAt: new Date()
                };
                
                goals.push(newGoal);
                saveGoals();
                
                return {
                    text: `Excellent! I've created a new goal for you: "${newGoal.title}". Setting goals is the first step toward achievement. I'll help you track your progress and cheer you on along the way!`,
                    updateGoals: true
                };
            } else {
                // If we couldn't extract a specific goal, ask for clarification
                return {
                    text: "I'd love to help you create a goal! Could you tell me what you'd like to accomplish? For example, you could say 'Create a goal to exercise 3 times a week' or 'I want to read 12 books this year'.",
                    updateGoals: false
                };
            }
        }
        
        // Check for progress updates
        if (message.includes('progress') || message.includes('how am i doing') || message.includes('how\'m i doing') || 
            message.includes('how am i progressing') || message.includes('status') || message.includes('report')) {
            if (goals.length === 0) {
                return {
                    text: "You don't have any goals set up yet. That's okay! Creating your first goal is exciting. What would you like to work towards? Just tell me something like 'I want to learn Spanish' or 'Create a goal to drink more water'.",
                    updateGoals: false
                };
            }
            
            const totalGoals = goals.length;
            const completedGoals = goals.filter(goal => goal.progress >= 100).length;
            const inProgressGoals = goals.filter(goal => goal.progress > 0 && goal.progress < 100).length;
            const avgProgress = goals.reduce((sum, goal) => sum + goal.progress, 0) / totalGoals;
            
            let progressSummary = `You're doing great! Here's your progress:\n\n`;
            progressSummary += `Total goals: ${totalGoals}\n`;
            progressSummary += `Completed: ${completedGoals}\n`;
            progressSummary += `In progress: ${inProgressGoals}\n`;
            progressSummary += `Average progress: ${Math.round(avgProgress)}%\n\n`;
            
            if (completedGoals > 0) {
                progressSummary += "Congratulations on completing some of your goals! That's fantastic!\n\n";
            }
            
            if (inProgressGoals > 0) {
                progressSummary += "Keep pushing forward on your in-progress goals. Every small step counts!\n\n";
            }
            
            progressSummary += "Would you like to see details about your individual goals?";
            
            return {
                text: progressSummary,
                updateGoals: false
            };
        }
        
        // Check for goal listing
        if (message.includes('my goals') || message.includes('list goals') || message.includes('show goals') || 
            message.includes('what goals') || message.includes('see my')) {
            if (goals.length === 0) {
                return {
                    text: "You don't have any goals yet. Creating goals is the first step toward achieving them! What would you like to accomplish? For example, say 'Create a goal to exercise daily' or 'I want to learn a new skill'.",
                    updateGoals: false
                };
            }
            
            let goalsText = "Here are your goals:\n\n";
            goals.forEach((goal, index) => {
                const statusEmoji = goal.progress >= 100 ? '🎉' : goal.progress > 0 ? '💪' : '⏳';
                goalsText += `${index + 1}. ${statusEmoji} ${goal.title} (${goal.progress}% - ${goal.status})\n`;
            });
            
            goalsText += "\nHow would you like to update these goals?";
            
            return {
                text: goalsText,
                updateGoals: true
            };
        }
        
        // Check for goal updates
        if (message.includes('update') || message.includes('done') || message.includes('completed') || 
            message.includes('finished') || message.includes('worked on') || message.includes('did it')) {
            if (goals.length > 0) {
                // Find the most recently added goal that isn't completed
                let goalToUpdate = null;
                for (let i = goals.length - 1; i >= 0; i--) {
                    if (goals[i].progress < 100) {
                        goalToUpdate = goals[i];
                        break;
                    }
                }
                
                if (goalToUpdate) {
                    // Increase progress based on the message
                    let progressIncrease = 25; // Default increment
                    
                    if (message.includes('completely') || message.includes('totally') || message.includes('all of it')) {
                        progressIncrease = 100 - goalToUpdate.progress; // Complete the goal
                    } else if (message.includes('a lot') || message.includes('most of it') || message.includes('major part')) {
                        progressIncrease = 50;
                    } else if (message.includes('a little') || message.includes('bit') || message.includes('small part')) {
                        progressIncrease = 10;
                    }
                    
                    goalToUpdate.progress = Math.min(goalToUpdate.progress + progressIncrease, 100);
                    
                    if (goalToUpdate.progress >= 100) {
                        goalToUpdate.status = 'Completed';
                        goalToUpdate.completedAt = new Date();
                    } else {
                        goalToUpdate.status = 'In Progress';
                    }
                    
                    saveGoals();
                    
                    let encouragement = "";
                    if (goalToUpdate.progress >= 100) {
                        encouragement = "Congratulations on completing this goal! That's a significant achievement!";
                    } else if (goalToUpdate.progress >= 75) {
                        encouragement = "You're almost there! Keep going, you're doing amazing!";
                    } else if (goalToUpdate.progress >= 50) {
                        encouragement = "Halfway there! You're making great progress!";
                    } else {
                        encouragement = "Every step forward is progress. Keep up the good work!";
                    }
                    
                    return {
                        text: `I've updated your progress on "${goalToUpdate.title}". Current progress: ${goalToUpdate.progress}%.\n\n${encouragement}`,
                        updateGoals: true
                    };
                } else {
                    return {
                        text: "It looks like all your goals are completed! Would you like to create a new goal to work on next?",
                        updateGoals: false
                    };
                }
            } else {
                return {
                    text: "You don't have any goals to update yet. Would you like to create one first?",
                    updateGoals: false
                };
            }
        }
        
        // Motivational responses
        if (message.includes('tired') || message.includes('frustrated') || message.includes('stuck') || 
            message.includes('can\'t') || message.includes('too hard') || message.includes('give up')) {
            return {
                text: "I understand that pursuing goals can sometimes feel challenging. Remember, every expert was once a beginner, and every journey has ups and downs. Take a small break if you need to, but don't give up! Even small steps forward count. What aspect of your goals is feeling difficult right now? Maybe I can suggest a way to make it easier.",
                updateGoals: false
            };
        }
        
        // Default response with more personality
        return {
            text: "Hi there! I'm your Goal Tracking Assistant, here to help you achieve your objectives through conversation. You can ask me to:\n\n" +
                  "• Create new goals (e.g., 'Create a goal to exercise daily')\n" +
                  "• Check your progress (e.g., 'How am I doing on my goals?')\n" +
                  "• Update your goals (e.g., 'I worked out today')\n" +
                  "• View your goals (e.g., 'Show me my goals')\n\n" +
                  "What would you like to do today?",
            updateGoals: false
        };
    }
    
    // Handle sending a message
    function handleSendMessage() {
        const message = userInput.value.trim();
        if (!message) return;

        addUserMessage(message);
        userInput.value = '';

        // Show loading indicator
        const loadingMessage = addBotMessage('Thinking...', true);
        
        // Process the message after a short delay to simulate thinking
        setTimeout(() => {
            const response = processMessage(message);
            loadingMessage.remove();
            addBotMessage(response.text);
            
            if (response.updateGoals) {
                updateGoalsDisplay();
            }
        }, 1000);
    }
    
    // Initialize the app
    loadGoals();
    
    // Add initial welcome message if chat is empty
    if (chatHistory.children.length <= 1) { // Only the initial bot message exists
        setTimeout(() => {
            addBotMessage('Hello! I\'m your Goal Tracking Assistant. I\'m here to help you achieve your goals through conversation. What would you like to work on today?');
        }, 500);
    }
    
    // Event listeners
    sendButton.addEventListener('click', handleSendMessage);
    
    userInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    });
});