// Goal Tracking Agent - Full Gemini Integration Script
document.addEventListener('DOMContentLoaded', () => {
    const chatHistory = document.getElementById('chatHistory');
    const userInput = document.getElementById('userInput');
    const sendButton = document.getElementById('sendButton');
    const goalsList = document.getElementById('goalsList');
    
    let goals = [];
    let geminiModel = null;
    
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
    
    // Initialize Gemini API (this would normally be done server-side for security)
    async function initializeGemini() {
        // NOTE: This is for demonstration only. In a real application,
        // API keys should NEVER be stored client-side for security reasons.
        // This would typically be handled through a backend proxy.
        
        const apiKey = localStorage.getItem('gemini_api_key') || 
                      (window.prompt('Enter your Gemini API key (for demo purposes only - never do this in production):') || '');
        
        if (apiKey) {
            localStorage.setItem('gemini_api_key', apiKey);
            
            try {
                const { GoogleGenerativeAI } = window.GoogleGenerativeAI;
                const genAI = new GoogleGenerativeAI(apiKey);
                geminiModel = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
                console.log('Gemini API initialized');
            } catch (error) {
                console.error('Error initializing Gemini:', error);
                addBotMessage('Warning: Could not initialize Gemini API. Using basic responses.');
            }
        } else {
            addBotMessage('Note: No API key provided. Using basic responses. For full functionality, please provide a Gemini API key.');
        }
    }
    
    // Process user message with Gemini API
    async function processMessageWithGemini(message) {
        if (!geminiModel) {
            // Fallback to local processing if no model
            return processMessageLocally(message);
        }
        
        // Prepare the conversation context for Gemini
        const prompt = `
You are a helpful goal tracking assistant. The user wants to track their goals and progress through conversation.
        
Goals in the system:
${goals.length > 0 ? goals.map(g => \`- \${g.title} (\${g.progress}% - \${g.status})\`).join('\\n') : 'No goals yet'}
        
User message: \${message}
        
Respond to the user's message in a helpful and conversational way. If they're asking to create a goal, 
update a goal, or check progress, acknowledge this and provide a response that indicates the action taken.
        
Be encouraging and supportive. If they're making progress, celebrate it!
        
Keep your response concise but informative.
        `;
        
        try {
            const result = await geminiModel.generateContent(prompt);
            const response = await result.response;
            const text = response.text();
            
            // Determine if goals need updating based on the message content
            let updateGoals = false;
            
            if (message.toLowerCase().includes('create') || 
                message.toLowerCase().includes('new goal') || 
                message.toLowerCase().includes('add goal')) {
                updateGoals = true;
            } else if (message.toLowerCase().includes('update') ||
                      message.toLowerCase().includes('done') ||
                      message.toLowerCase().includes('completed')) {
                updateGoals = true;
            } else if (message.toLowerCase().includes('my goals') ||
                      message.toLowerCase().includes('list goals') ||
                      message.toLowerCase().includes('show goals')) {
                updateGoals = true;
            }
            
            return {
                text: text,
                updateGoals: updateGoals
            };
        } catch (error) {
            console.error('Error calling Gemini API:', error);
            // Fallback to local processing
            return processMessageLocally(message);
        }
    }
    
    // Process message locally (fallback)
    function processMessageLocally(message) {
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
                
                goals.push(newGoal);
                saveGoals();
                
                return {
                    text: `I've created a new goal for you: "${newGoal.title}". I'll help you track your progress on this.`,
                    updateGoals: true
                };
            }
        }
        
        // Check for progress updates
        if (message.includes('progress') || message.includes('how am i doing') || message.includes('how\'m i doing')) {
            if (goals.length === 0) {
                return {
                    text: 'You don\'t have any goals set up yet. Would you like to create one?',
                    updateGoals: false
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
                updateGoals: false
            };
        }
        
        // Check for goal listing
        if (message.includes('my goals') || message.includes('list goals') || message.includes('show goals')) {
            if (goals.length === 0) {
                return {
                    text: 'You don\'t have any goals yet. Create one by saying something like "Create a goal to exercise daily".',
                    updateGoals: false
                };
            }
            
            const goalsText = goals.map((goal, index) => 
                `${index + 1}. ${goal.title} (${goal.progress}%)`
            ).join('\n');
            
            return {
                text: `Here are your goals:\n${goalsText}`,
                updateGoals: true
            };
        }
        
        // Check for goal updates
        if (message.includes('update') || message.includes('done') || message.includes('completed')) {
            if (goals.length > 0) {
                const latestGoal = goals[goals.length - 1];
                latestGoal.progress = Math.min(latestGoal.progress + 25, 100);
                
                if (latestGoal.progress >= 100) {
                    latestGoal.status = 'Completed';
                } else {
                    latestGoal.status = 'In Progress';
                }
                
                saveGoals();
                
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
    
    // Handle sending a message
    async function handleSendMessage() {
        const message = userInput.value.trim();
        if (!message) return;

        addUserMessage(message);
        userInput.value = '';

        // Show loading indicator
        const loadingMessage = addBotMessage('Thinking...', true);
        
        try {
            // Process the message using Gemini API
            const response = await processMessageWithGemini(message);
            loadingMessage.remove();
            addBotMessage(response.text);
            
            if (response.updateGoals) {
                updateGoalsDisplay();
            }
        } catch (error) {
            console.error('Error processing message:', error);
            loadingMessage.remove();
            addBotMessage('Sorry, I encountered an error processing your request.');
        }
    }
    
    // Initialize the app
    loadGoals();
    
    // Add initial welcome message if chat is empty
    if (chatHistory.children.length <= 1) { // Only the initial bot message exists
        setTimeout(() => {
            addBotMessage('Hello! I\'m your Goal Tracking Assistant. How can I help you with your goals today?');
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
    
    // Initialize Gemini after the Google Generative AI library loads
    if (typeof window.GoogleGenerativeAI !== 'undefined') {
        initializeGemini();
    } else {
        // If the library hasn't loaded yet, wait for it
        const checkLibrary = setInterval(() => {
            if (typeof window.GoogleGenerativeAI !== 'undefined') {
                clearInterval(checkLibrary);
                initializeGemini();
            }
        }, 100);
    }
});