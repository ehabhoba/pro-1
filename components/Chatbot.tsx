import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Bot, X, Send, Loader, Mic, Paperclip, Code, Search, Volume2, VolumeX, Terminal, CheckCircle, AlertCircle, Zap, Brain, ChevronDown } from 'lucide-react';
import { streamChat, findProactiveSuggestion } from '../services/geminiService';
import { NotificationData } from './common/Notification';
import { AppData } from '../types';
import { Content } from '@google/genai';
import { Button } from './common/Button';

interface ChatbotProps {
    addNotification: (notification: Omit<NotificationData, 'id'>) => void;
    onCommandExecute: () => void;
    data: AppData;
    playNotificationSound: (type: NotificationData['type']) => void;
}

type ChatbotMode = 'looj' | 'bob';

interface Message {
    id: string;
    sender: 'user' | 'bot';
    text: string;
    isThinking?: boolean;
    toolExecution?: { name:string; args: any; result?: any; status: 'pending' | 'completed' | 'error' }[];
    isSuggestion?: boolean;
    onConfirm?: () => Promise<void>;
}

const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
const recognition = SpeechRecognition ? new SpeechRecognition() : null;
if (recognition) {
    recognition.continuous = false;
    recognition.lang = 'ar-SA';
    recognition.interimResults = false;
}

export const Chatbot: React.FC<ChatbotProps> = ({ addNotification, onCommandExecute, data, playNotificationSound }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [mode, setMode] = useState<ChatbotMode>('looj');
    const [messages, setMessages] = useState<Message[]>([
        { id: 'initial', sender: 'bot', text: 'مرحباً! أنا مساعدك الذكي "لوج". كيف يمكنني مساعدتك اليوم؟'}
    ]);
    const [input, setInput] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [isVoiceResponseEnabled, setIsVoiceResponseEnabled] = useState(true);
    const [uploadedFile, setUploadedFile] = useState<{ file: File, base64: string, mimeType: string } | null>(null);
    const [selectedVoices, setSelectedVoices] = useState<{ looj: SpeechSynthesisVoice | null, bob: SpeechSynthesisVoice | null }>({ looj: null, bob: null});

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const conversationHistoryRef = useRef<Content[]>([]);
    const inputRef = useRef<HTMLInputElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(scrollToBottom, [messages]);
    
    useEffect(() => {
        if(isOpen) {
            inputRef.current?.focus();
        }
    }, [isOpen]);
    
    // Proactive "Bob" suggestion check
    useEffect(() => {
        let intervalId: NodeJS.Timeout;
        if (isOpen && mode === 'bob' && !isProcessing && !messages.some(m => m.isSuggestion)) {
            intervalId = setInterval(async () => {
                const suggestion = await findProactiveSuggestion(data);
                if (suggestion) {
                    const suggestionMessage: Message = {
                        id: `suggestion-${Date.now()}`,
                        sender: 'bot',
                        text: suggestion.text,
                        isSuggestion: true,
                        onConfirm: suggestion.onConfirm
                    };
                    setMessages(prev => [...prev, suggestionMessage]);
                    playNotificationSound('info');
                    speak(suggestion.text, 'bob');
                    clearInterval(intervalId); // Stop checking once a suggestion is found
                }
            }, 45000); // Check every 45 seconds
        }
        return () => clearInterval(intervalId);
    }, [isOpen, mode, isProcessing, messages, data, playNotificationSound]);

    // Voice selection effect
    useEffect(() => {
        const getAndSetVoices = () => {
            const allVoices = window.speechSynthesis.getVoices();
            if (allVoices.length === 0) return;
            
            const arabicVoices = allVoices.filter(v => v.lang.startsWith('ar-'));
            const maleVoices = arabicVoices.filter(v => v.name.includes('Maged') || v.name.includes('Tarik'));

            setSelectedVoices({
                looj: maleVoices[0] || arabicVoices[0] || null, // Prefer a male voice for Looj
                bob: maleVoices[1] || maleVoices[0] || arabicVoices[1] || arabicVoices[0] || null, // Try to get a different one for bob
            });

            window.speechSynthesis.onvoiceschanged = null;
        };

        if (window.speechSynthesis.getVoices().length === 0) {
            window.speechSynthesis.onvoiceschanged = getAndSetVoices;
        } else {
            getAndSetVoices();
        }
    }, []);

    const speak = useCallback((text: string, currentMode: ChatbotMode) => {
        if (!isVoiceResponseEnabled || !window.speechSynthesis) return;
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'ar-SA';
        
        if (currentMode === 'looj') {
            utterance.voice = selectedVoices.looj;
            utterance.pitch = 1;
            utterance.rate = 1.0;
        } else { // bob
            utterance.voice = selectedVoices.bob;
            utterance.pitch = 1.1;
            utterance.rate = 1.2;
        }
        
        window.speechSynthesis.speak(utterance);
    }, [isVoiceResponseEnabled, selectedVoices]);

    const handleSend = useCallback(async (messageText: string, fileData?: typeof uploadedFile) => {
        if (!messageText.trim() && !fileData) return;

        setIsProcessing(true);
        setInput('');
        setUploadedFile(null);
        
        const userMessage: Message = { id: `user-${Date.now()}`, sender: 'user', text: messageText };
        setMessages(prev => [...prev, userMessage]);
        
        const userContent: Content = { role: 'user', parts: [{ text: messageText }] };
        conversationHistoryRef.current.push(userContent);
        
        const botMessageId = `bot-${Date.now()}`;
        setMessages(prev => [...prev, { id: botMessageId, sender: 'bot', text: '', isThinking: true, toolExecution: [] }]);

        let finalBotText = '';
        
        try {
            const streamGenerator = streamChat(
                conversationHistoryRef.current,
                data,
                mode,
                fileData ? { base64: fileData.base64, mimeType: fileData.mimeType } : undefined
            );

            for await (const event of streamGenerator) {
                switch (event.type) {
                    case 'tool_start':
                        setMessages(prev => prev.map(m => m.id === botMessageId ? {
                            ...m,
                            toolExecution: [...(m.toolExecution || []), { name: event.payload.name, args: event.payload.args, status: 'pending' }]
                        } : m));
                        break;
                    case 'tool_end':
                        if (event.payload.result.success && !event.payload.name.startsWith('find') && !event.payload.name.startsWith('list') && !event.payload.name.startsWith('get')) {
                            onCommandExecute(); 
                        }
                        setMessages(prev => prev.map(m => m.id === botMessageId ? {
                            ...m,
                            toolExecution: m.toolExecution?.map(ex => (ex.name === event.payload.name && ex.status === 'pending') ? { ...ex, status: event.payload.result.success ? 'completed' : 'error', result: event.payload.result } : ex)
                        } : m));
                        break;
                    case 'text_chunk':
                        finalBotText += event.payload.text;
                        setMessages(prev => prev.map(m => m.id === botMessageId ? {
                            ...m,
                            isThinking: false,
                            text: finalBotText
                        } : m));
                        break;
                    case 'error':
                        throw new Error(event.payload);
                }
            }

            conversationHistoryRef.current.push({ role: 'model', parts: [{ text: finalBotText }] });
            speak(finalBotText, mode);
            playNotificationSound('info');

        } catch (error: any) {
            const errorMessageText = `عذراً، حدث خطأ: ${error.message}`;
            setMessages(prev => prev.map(m => m.id === botMessageId ? { ...m, isThinking: false, text: errorMessageText } : m));
            conversationHistoryRef.current.push({ role: 'model', parts: [{ text: errorMessageText }] });
            addNotification({ message: 'خطأ في المساعد الذكي', type: 'error' });
            speak("عذراً، حدث خطأ", mode);
        } finally {
            setIsProcessing(false);
        }
    }, [addNotification, playNotificationSound, data, onCommandExecute, speak, mode]);

    useEffect(() => {
        if (!recognition) return;
        recognition.onresult = (event: any) => {
            const transcript = event.results[0][0].transcript;
            setInput(transcript);
            handleSend(transcript);
        };
        recognition.onerror = (event: any) => {
            console.error('Speech recognition error', event.error);
            addNotification({message: `خطأ في التعرف على الصوت: ${event.error}`, type: 'error'});
        };
        recognition.onend = () => setIsListening(false);
    }, [addNotification, handleSend]);
    
    const handleMicClick = () => {
        if (!recognition) { addNotification({message: 'متصفحك لا يدعم التعرف على الصوت.', type: 'warning'}); return; }
        if (isListening) { recognition.stop(); } 
        else { setInput(''); recognition.start(); setIsListening(true); }
    };
    
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                const fileData = { file, base64: (reader.result as string).split(',')[1], mimeType: file.type };
                setUploadedFile(fileData);
                const messageText = input || `حلل هذا الملف: ${file.name}`;
                handleSend(messageText, fileData);
            };
            reader.readAsDataURL(file);
        }
        e.target.value = '';
    };

    const handleTextSubmit = () => {
        if(isProcessing || !input.trim()) return;
        handleSend(input);
    };
    
    const handleSuggestionConfirm = async (messageId: string) => {
        const message = messages.find(m => m.id === messageId);
        if (message && message.onConfirm) {
            setIsProcessing(true);
            try {
                await message.onConfirm();
                addNotification({ message: 'تم تنفيذ الاقتراح بنجاح!', type: 'success' });
                onCommandExecute();
            } catch (error: any) {
                addNotification({ message: `فشل تنفيذ الاقتراح: ${error.message}`, type: 'error' });
            } finally {
                setIsProcessing(false);
                setMessages(prev => prev.filter(m => m.id !== messageId));
            }
        }
    };

    const handleSuggestionIgnore = (messageId: string) => {
        setMessages(prev => prev.filter(m => m.id !== messageId));
    };
    
    if (!isOpen) {
        return (
            <button onClick={() => setIsOpen(true)} className="fixed bottom-5 left-5 bg-primary-600 text-white p-4 rounded-full shadow-lg hover:bg-primary-700 transition-transform hover:scale-110 z-40">
                <Bot size={28} />
            </button>
        );
    }
    
    const renderMessageContent = (msg: Message) => {
        if (msg.isSuggestion) {
            return (
                <div className="space-y-3">
                    <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
                    <div className="flex justify-end gap-2">
                        <Button size="sm" variant="danger" onClick={() => handleSuggestionIgnore(msg.id)} disabled={isProcessing}>تجاهل</Button>
                        <Button size="sm" variant="secondary" className="!bg-green-600 hover:!bg-green-700" onClick={() => handleSuggestionConfirm(msg.id)} disabled={isProcessing}>تنفيذ</Button>
                    </div>
                </div>
            );
        }
        if (msg.isThinking) {
             return (
                 <div className="flex flex-col items-start gap-2">
                    <div className="flex items-center gap-2"> <Loader size={16} className="animate-spin" /> <span className="text-sm">لحظات، أفكر في طلبك...</span> </div>
                     {msg.toolExecution && msg.toolExecution.length > 0 && (
                        <div className="w-full mt-2 space-y-1">
                            {msg.toolExecution.map((call, idx) => {
                                const statusIcon = call.status === 'pending' ? <Terminal size={14} className={'text-yellow-300 animate-pulse'}/> : call.status === 'completed' ? <CheckCircle size={14} className={'text-green-400'}/> : <AlertCircle size={14} className={'text-red-400'}/>;
                                return ( 
                                    <div key={idx} className="group relative p-1.5 bg-gray-800/70 rounded text-xs flex items-center gap-2 font-mono"> 
                                        {statusIcon} 
                                        <span className="truncate">استدعاء أداة: {call.name}</span> 
                                        <div className="absolute bottom-full right-0 mb-2 w-72 p-2 bg-background border border-border-color rounded-lg text-xs text-text-primary opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                                            <pre className="whitespace-pre-wrap break-all">{JSON.stringify(call.args, null, 2)}</pre>
                                        </div>
                                    </div> 
                                )
                            })}
                        </div>
                    )}
                </div>
             );
        }
        return ( <p className="text-sm whitespace-pre-wrap">{msg.text}</p> );
    }

    return (
        <div className="fixed bottom-5 left-5 w-96 h-[calc(100vh-10rem)] max-h-[700px] bg-container border border-border-color rounded-xl shadow-2xl flex flex-col z-40">
            <div className="flex justify-between items-center p-3 border-b border-border-color">
                <div className="flex items-center gap-2 bg-background border border-border-color rounded-full p-1">
                    <button onClick={() => setMode('looj')} className={`px-3 py-1 text-sm rounded-full flex items-center gap-1 ${mode === 'looj' ? 'bg-primary-600 text-white' : 'text-text-secondary'}`}><Brain size={14}/> المساعد</button>
                    <button onClick={() => setMode('bob')} className={`px-3 py-1 text-sm rounded-full flex items-center gap-1 ${mode === 'bob' ? 'bg-rose-600 text-white' : 'text-text-secondary'}`}><Zap size={14}/> المبتكر</button>
                </div>
                <div className="flex items-center gap-2">
                    <button onClick={() => setIsVoiceResponseEnabled(prev => !prev)} className={`p-1 rounded-full ${isVoiceResponseEnabled ? 'text-primary-400' : 'text-text-secondary'}`} title="تفعيل الرد الصوتي"> {isVoiceResponseEnabled ? <Volume2 size={18}/> : <VolumeX size={18}/>} </button>
                    <button onClick={() => setIsOpen(false)} className="text-text-secondary hover:text-white"> <X size={20} /> </button>
                </div>
            </div>
            <div className="flex-1 p-4 overflow-y-auto" ref={messagesEndRef}>
                <div className="space-y-4">
                    {messages.map((msg) => (
                        <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-xs rounded-lg px-4 py-2 ${msg.sender === 'user' ? 'bg-primary-600 text-white' : 'bg-background text-text-primary'}`}>
                                {renderMessageContent(msg)}
                            </div>
                        </div>
                    ))}
                    <div />
                </div>
            </div>
            <div className="p-4 border-t border-border-color">
                <div className="relative">
                    <input ref={inputRef} type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && handleTextSubmit()} placeholder={isListening ? "استمع الآن..." : "اسألني أو أعطني أمراً..."} className="w-full bg-background border border-border-color rounded-lg py-3 pe-4 ps-20 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500" disabled={isProcessing} />
                     <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                        <button onClick={handleMicClick} className={`p-2 rounded-full ${isListening ? 'bg-red-500 text-white animate-pulse' : 'text-text-secondary hover:text-primary-400'}`} title="أمر صوتي" disabled={isProcessing}> <Mic size={18} /> </button>
                         <button onClick={() => fileInputRef.current?.click()} className="p-2 text-text-secondary hover:text-primary-400 rounded-full" title="إرفاق ملف" disabled={isProcessing}> <Paperclip size={18} /> </button>
                        <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
                    </div>
                    <button onClick={handleTextSubmit} disabled={isProcessing || !input.trim()} className="absolute left-2 top-1/2 -translate-y-1/2 p-2 text-primary-500 hover:text-primary-400 disabled:text-text-secondary rounded-full bg-background"> <Send size={18} /> </button>
                </div>
            </div>
        </div>
    );
};