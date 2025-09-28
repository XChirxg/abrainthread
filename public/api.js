// API Manager for aBrainThread Platform

class APIManager {
    constructor() {
        this.providers = {
            gemini: {
                name: 'Google Gemini',
                endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/',
                model: 'gemini-2.0-flash-exp',
                keyPrefix: 'AIza',
                free: true,
                quotaInfo: 'Free tier: 15 requests per minute, 1500 requests per day'
            },
            openai: {
                name: 'OpenAI',
                endpoint: 'https://api.openai.com/v1/chat/completions',
                model: 'gpt-4o-mini',
                keyPrefix: 'sk-',
                free: false,
                quotaInfo: 'Pay per use: $0.150 per 1M input tokens'
            },
            anthropic: {
                name: 'Anthropic Claude',
                endpoint: 'https://api.anthropic.com/v1/messages',
                model: 'claude-3-5-haiku-20241022',
                keyPrefix: 'sk-ant-',
                free: false,
                quotaInfo: 'Pay per use: $0.25 per 1M input tokens'
            }
        };
        
        this.currentProvider = 'gemini';
        this.isTestingApi = false;
    }

    // Get API key for specified provider
    getApiKey(provider = this.currentProvider) {
        return localStorage.getItem(`abrainthread_${provider}_key`);
    }

    // Save API key for specified provider
    saveApiKey(provider, key) {
        if (!key || !key.trim()) {
            this.removeApiKey(provider);
            return false;
        }
        
        const trimmedKey = key.trim();
        const expectedPrefix = this.providers[provider]?.keyPrefix;
        
        if (expectedPrefix && !trimmedKey.startsWith(expectedPrefix)) {
            throw new Error(`Invalid API key format for ${this.providers[provider].name}. Expected format starting with "${expectedPrefix}"`);
        }
        
        localStorage.setItem(`abrainthread_${provider}_key`, trimmedKey);
        localStorage.setItem(`abrainthread_last_provider`, provider);
        this.currentProvider = provider;
        return true;
    }

    // Remove API key for specified provider
    removeApiKey(provider) {
        localStorage.removeItem(`abrainthread_${provider}_key`);
    }

    // Check if any API key is available
    hasAnyApiKey() {
        return Object.keys(this.providers).some(provider => this.getApiKey(provider));
    }

    // Get current provider with fallback
    getCurrentProvider() {
        const saved = localStorage.getItem('abrainthread_last_provider');
        if (saved && this.getApiKey(saved)) {
            this.currentProvider = saved;
            return saved;
        }
        
        // Find first available provider
        for (const provider of Object.keys(this.providers)) {
            if (this.getApiKey(provider)) {
                this.currentProvider = provider;
                return provider;
            }
        }
        
        return 'gemini'; // Default fallback
    }

    // Universal AI API call
    async callAI(prompt, provider = null, options = {}) {
        provider = provider || this.getCurrentProvider();
        const apiKey = this.getApiKey(provider);
        
        if (!apiKey) {
            throw new Error(`No API key configured for ${this.providers[provider]?.name || provider}. Please set up your API key first.`);
        }

        const providerInfo = this.providers[provider];
        if (!providerInfo) {
            throw new Error(`Unsupported provider: ${provider}`);
        }

        try {
            switch (provider) {
                case 'gemini':
                    return await this.callGeminiAPI(prompt, apiKey, options);
                case 'openai':
                    return await this.callOpenAIAPI(prompt, apiKey, options);
                case 'anthropic':
                    return await this.callAnthropicAPI(prompt, apiKey, options);
                default:
                    throw new Error(`Provider ${provider} not implemented`);
            }
        } catch (error) {
            // Add more context to API errors
            if (error.message.includes('quota')) {
                throw new Error(`API quota exceeded for ${providerInfo.name}. Please check your usage limits or try again later.`);
            } else if (error.message.includes('401') || error.message.includes('unauthorized')) {
                throw new Error(`Invalid API key for ${providerInfo.name}. Please check your API key configuration.`);
            } else if (error.message.includes('429')) {
                throw new Error(`Rate limit exceeded for ${providerInfo.name}. Please wait a moment and try again.`);
            } else if (error.message.includes('network') || error.message.includes('fetch')) {
                throw new Error(`Network error connecting to ${providerInfo.name}. Please check your internet connection.`);
            }
            throw error;
        }
    }

    // Google Gemini API implementation
    async callGeminiAPI(prompt, apiKey, options = {}) {
        const model = this.providers.gemini.model;
        const url = `${this.providers.gemini.endpoint}${model}:generateContent`;
        
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-goog-api-key': apiKey
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{ text: prompt }]
                }],
                generationConfig: {
                    temperature: options.temperature || 0.7,
                    maxOutputTokens: options.maxTokens || 8192,
                    topP: options.topP || 0.8,
                    topK: options.topK || 40
                }
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            const errorMessage = errorData.error?.message || `HTTP ${response.status}: ${response.statusText}`;
            throw new Error(errorMessage);
        }

        const data = await response.json();
        
        if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
            throw new Error('Invalid response format from Gemini API');
        }

        return data.candidates[0].content.parts[0].text;
    }

    // OpenAI API implementation
    async callOpenAIAPI(prompt, apiKey, options = {}) {
        const response = await fetch(this.providers.openai.endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: this.providers.openai.model,
                messages: [
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                max_tokens: options.maxTokens || 4000,
                temperature: options.temperature || 0.7,
                top_p: options.topP || 1
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            const errorMessage = errorData.error?.message || `HTTP ${response.status}: ${response.statusText}`;
            throw new Error(errorMessage);
        }

        const data = await response.json();
        
        if (!data.choices || !data.choices[0] || !data.choices[0].message) {
            throw new Error('Invalid response format from OpenAI API');
        }

        return data.choices[0].message.content;
    }

    // Anthropic Claude API implementation
    async callAnthropicAPI(prompt, apiKey, options = {}) {
        const response = await fetch(this.providers.anthropic.endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify({
                model: this.providers.anthropic.model,
                max_tokens: options.maxTokens || 4000,
                temperature: options.temperature || 0.7,
                messages: [
                    {
                        role: 'user',
                        content: prompt
                    }
                ]
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            const errorMessage = errorData.error?.message || `HTTP ${response.status}: ${response.statusText}`;
            throw new Error(errorMessage);
        }

        const data = await response.json();
        
        if (!data.content || !data.content[0]) {
            throw new Error('Invalid response format from Anthropic API');
        }

        return data.content[0].text;
    }

    // Test API connection
    async testApi(provider = this.currentProvider) {
        if (this.isTestingApi) {
            throw new Error('API test already in progress');
        }

        this.isTestingApi = true;
        
        try {
            const testPrompt = 'Respond with exactly: "API connection successful"';
            const response = await this.callAI(testPrompt, provider);
            
            this.isTestingApi = false;
            
            // Check if response contains expected text (allowing for some variation)
            if (response.toLowerCase().includes('api connection successful') || 
                response.toLowerCase().includes('connection successful')) {
                return true;
            } else {
                throw new Error('Unexpected response from API test');
            }
        } catch (error) {
            this.isTestingApi = false;
            throw error;
        }
    }

    // Get provider status information
    getProviderStatus() {
        const status = {};
        
        Object.keys(this.providers).forEach(provider => {
            const hasKey = !!this.getApiKey(provider);
            status[provider] = {
                name: this.providers[provider].name,
                configured: hasKey,
                free: this.providers[provider].free,
                quotaInfo: this.providers[provider].quotaInfo
            };
        });
        
        return status;
    }

    // Generate template for manual AI usage
    generateTemplate(prompt, context = {}) {
        const template = `You are an AI assistant helping to generate content for educational tools.

Context: ${context.toolName || 'Educational Tool'}
${context.description ? `Description: ${context.description}` : ''}

Task:
${prompt}

Please provide your response in the exact format specified above. Ensure all JSON is valid and properly formatted.`;

        return template;
    }

    // Estimate API cost (for transparency)
    estimateCost(provider, promptLength) {
        const costs = {
            gemini: { input: 0, output: 0 }, // Free tier
            openai: { input: 0.150, output: 0.600 }, // per 1M tokens
            anthropic: { input: 0.25, output: 1.25 } // per 1M tokens
        };

        if (!costs[provider]) return null;

        // Rough estimation: 1 token ≈ 4 characters
        const estimatedTokens = Math.ceil(promptLength / 4);
        const cost = costs[provider];
        
        if (provider === 'gemini') {
            return { estimatedCost: 0, currency: 'USD', note: 'Free tier' };
        }

        const inputCost = (estimatedTokens / 1000000) * cost.input;
        const outputCost = (estimatedTokens / 1000000) * cost.output; // Assume similar output length
        
        return {
            estimatedCost: inputCost + outputCost,
            currency: 'USD',
            note: 'Estimated cost per request'
        };
    }
}

// Modal Management Functions
function toggleApiModal() {
    const modal = document.getElementById('apiModal');
    if (!modal) return;
    
    if (modal.style.display === 'none' || !modal.style.display) {
        openApiModal();
    } else {
        closeApiModal();
    }
}

function openApiModal() {
    const modal = document.getElementById('apiModal');
    if (!modal) return;
    
    modal.style.display = 'block';
    loadApiModalData();
}

function closeApiModal() {
    const modal = document.getElementById('apiModal');
    if (!modal) return;
    
    modal.style.display = 'none';
    
    // Clear sensitive input
    const apiKeyInput = document.getElementById('geminiApiKey');
    if (apiKeyInput) apiKeyInput.value = '';
}

function loadApiModalData() {
    const apiManager = window.apiManager || new APIManager();
    const geminiKey = apiManager.getApiKey('gemini');
    
    const apiKeyInput = document.getElementById('geminiApiKey');
    if (apiKeyInput && geminiKey) {
        // Show only last 4 characters for security
        apiKeyInput.placeholder = `Current: ...${geminiKey.slice(-4)}`;
    }
}

async function saveApiKey() {
    const apiManager = window.apiManager || new APIManager();
    const apiKeyInput = document.getElementById('geminiApiKey');
    const saveBtn = document.querySelector('.modal-actions .btn-primary');
    
    if (!apiKeyInput || !saveBtn) return;
    
    const apiKey = apiKeyInput.value.trim();
    
    if (!apiKey) {
        // If empty, remove the key
        apiManager.removeApiKey('gemini');
        showNotification('API key removed', 'info');
        closeApiModal();
        return;
    }
    
    // Show loading state
    const originalText = saveBtn.innerHTML;
    saveBtn.innerHTML = '<div class="loading"></div> Saving...';
    saveBtn.disabled = true;
    
    try {
        const success = apiManager.saveApiKey('gemini', apiKey);
        
        if (success) {
            showNotification('API key saved successfully!', 'success');
            
            // Test the API key
            try {
                await apiManager.testApi('gemini');
                showNotification('API key verified and working!', 'success');
            } catch (testError) {
                showNotification(`API key saved but test failed: ${testError.message}`, 'warning');
            }
            
            closeApiModal();
        } else {
            showNotification('Failed to save API key', 'error');
        }
    } catch (error) {
        showNotification(`Error: ${error.message}`, 'error');
    } finally {
        saveBtn.innerHTML = originalText;
        saveBtn.disabled = false;
    }
}

async function testApi() {
    const apiManager = window.apiManager || new APIManager();
    const testBtn = document.getElementById('testApiBtn');
    
    if (!testBtn) return;
    
    const apiKey = apiManager.getApiKey('gemini');
    if (!apiKey) {
        showNotification('Please enter an API key first', 'warning');
        return;
    }
    
    // Show loading state
    const originalText = testBtn.innerHTML;
    testBtn.innerHTML = '<div class="loading"></div> Testing...';
    testBtn.disabled = true;
    
    try {
        await apiManager.testApi('gemini');
        showNotification('API connection successful!', 'success');
    } catch (error) {
        showNotification(`API test failed: ${error.message}`, 'error');
    } finally {
        testBtn.innerHTML = originalText;
        testBtn.disabled = false;
    }
}

// Initialize API Manager
document.addEventListener('DOMContentLoaded', () => {
    window.apiManager = new APIManager();
    
    // Set up modal event handlers
    const modal = document.getElementById('apiModal');
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeApiModal();
            }
        });
    }
    
    // Set up keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeApiModal();
        }
    });
    
    console.log('API Manager initialized successfully');
});

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = APIManager;
}