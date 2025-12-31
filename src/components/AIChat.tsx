'use client';

import { useState, useRef, useEffect } from 'react';
import type { ChatMessage, Garden } from '@/types/garden';
import { v4 as uuidv4 } from 'uuid';

interface AIChatProps {
    garden: Garden;
    onClose?: () => void;
}

export default function AIChat({ garden, onClose }: AIChatProps) {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isExpanded, setIsExpanded] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    // Scroll to bottom when messages change
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // Focus input when expanded
    useEffect(() => {
        if (isExpanded) {
            inputRef.current?.focus();
        }
    }, [isExpanded]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isLoading) return;

        const userMessage: ChatMessage = {
            id: uuidv4(),
            role: 'user',
            content: input.trim(),
            timestamp: new Date().toISOString(),
            gardenContext: {
                zone: garden.property.hardinessZone || 'Unknown',
                plantCount: garden.plants.length,
                soilType: garden.property.soilType,
            },
        };

        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);
        setIsExpanded(true);

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: userMessage.content,
                    garden: {
                        zone: garden.property.hardinessZone,
                        soilType: garden.property.soilType,
                        plantCount: garden.plants.length,
                        location: garden.property.formattedAddress,
                    },
                    history: messages.slice(-10), // Last 10 messages for context
                }),
            });

            if (!response.ok) {
                throw new Error('Failed to get response');
            }

            const data = await response.json();

            const assistantMessage: ChatMessage = {
                id: uuidv4(),
                role: 'assistant',
                content: data.response,
                timestamp: new Date().toISOString(),
            };

            setMessages(prev => [...prev, assistantMessage]);
        } catch (error) {
            console.error('Chat error:', error);
            const errorMessage: ChatMessage = {
                id: uuidv4(),
                role: 'assistant',
                content: 'Sorry, I encountered an error. Please try again.',
                timestamp: new Date().toISOString(),
            };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="chat-container">
            {/* Message history (when expanded) */}
            {isExpanded && messages.length > 0 && (
                <div className="card-glass mb-3 flex flex-col max-h-[60vh] overflow-hidden">
                    <div className="flex justify-between items-center mb-3 shrink-0">
                        <h3 className="font-medium text-[var(--foreground)]">Garden Advisor</h3>
                        <button
                            onClick={() => setIsExpanded(false)}
                            className="text-[var(--foreground-muted)] hover:text-[var(--foreground)]"
                        >
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="m18 15-6-6-6 6" />
                            </svg>
                        </button>
                    </div>
                    <div className="chat-messages flex-1 overflow-y-auto !max-h-none">
                        {messages.map(message => (
                            <div key={message.id} className={`chat-message ${message.role}`}>
                                {message.content}
                            </div>
                        ))}
                        {isLoading && (
                            <div className="chat-message assistant">
                                <div className="flex items-center gap-2">
                                    <div className="w-4 h-4 border-2 border-[var(--color-primary-500)] border-t-transparent rounded-full animate-spin" />
                                    Thinking...
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>
                </div>
            )}

            {/* Input form */}
            <form onSubmit={handleSubmit}>
                <div className="chat-input-wrapper">
                    <div className="text-[var(--color-primary-500)]">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M12 2a10 10 0 1 0 10 10H12V2Z" />
                            <path d="M12 2a10 10 0 0 1 10 10" />
                            <circle cx="12" cy="12" r="3" />
                        </svg>
                    </div>

                    <input
                        ref={inputRef}
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Ask about gardening... (e.g., 'What grows well in shade?')"
                        className="chat-input"
                        disabled={isLoading}
                    />

                    <button
                        type="submit"
                        disabled={!input.trim() || isLoading}
                        className="btn btn-primary py-2 px-4 disabled:opacity-50"
                    >
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="m22 2-7 20-4-9-9-4Z" />
                            <path d="M22 2 11 13" />
                        </svg>
                    </button>
                </div>
            </form>

            {/* Quick suggestions */}
            {messages.length === 0 && (
                <div className="flex flex-wrap gap-2 mt-3 justify-center">
                    {[
                        "What plants thrive here?",
                        "Shade-tolerant perennials",
                        "Low water plants",
                        "Best vegetables for beginners",
                    ].map(suggestion => (
                        <button
                            key={suggestion}
                            onClick={() => setInput(suggestion)}
                            className="text-xs px-3 py-1.5 bg-[var(--background-secondary)] border border-[var(--border)] rounded-full text-[var(--foreground-muted)] hover:text-[var(--foreground)] hover:border-[var(--color-primary-300)] transition-colors"
                        >
                            {suggestion}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
