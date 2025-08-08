import { GoogleGenAI, GenerateContentResponse, Type, GenerateContentParameters, Part, Content, FunctionDeclaration } from "@google/genai";
import { GeneratedTask, Report, AppData, FinancialForecast, Order, InvoiceWithDetails, Ticket, Invoice, Task, User, Service, Campaign, ClientReview } from "../types";
import { supabase } from './supabaseClient';
import { sendWhatsAppMessage } from './whatsappService';
import { getItemsForInvoice, getStatus, calculateTotals } from '../utils/invoiceUtils';
import { calculateClientHealth } from '../utils/crmUtils';

const handleError = (error: unknown, context: string): string => {
    console.error(`Error in ${context}:`, error);
    if (error instanceof Error) {
        return `خطأ في الاتصال بـ Gemini: ${error.message}`;
    }
    return `حدث خطأ غير متوقع أثناء ${context}.`;
};


// --- Agent Tools ---

type ToolFunction = (args: any, appData: AppData) => Promise<any>;

interface AgentTool {
    name: string;
    declaration: FunctionDeclaration;
    implementation: ToolFunction;
}

const createOrderForClient: AgentTool = {
    name: "createOrderForClient",
    declaration: {
        name: "createOrderForClient",
        description: "Creates a new order for a client by name for a specific service by name. This is the preferred way to create orders.",
        parameters: {
            type: Type.OBJECT,
            properties: {
                clientName: { type: Type.STRING, description: "The full name of the client." },
                serviceName: { type: Type.STRING, description: "The exact name of the service to order." },
                notes: { type: Type.STRING, description: "Optional notes for the order." }
            },
            required: ["clientName", "serviceName"]
        }
    },
    implementation: async ({ clientName, serviceName, notes }, appData) => {
        const client = appData.users.find(u => u.role === 'client' && u.name?.toLowerCase() === clientName.toLowerCase());
        if (!client) {
            return { success: false, error: `Client '${clientName}' not found. Please use findClientByName first.` };
        }
        const service = appData.services.find(s => s.service_name.toLowerCase() === serviceName.toLowerCase());
        if (!service) {
            return { success: false, error: `Service '${serviceName}' not found.` };
        }
        const { data: result, error } = await supabase.from('orders').insert({
            user_id: client.id,
            service_id: service.id,
            status: 'pending',
            notes: notes || `Order created by AI assistant for ${serviceName}.`
        }).select().single();

        if (error) return { success: false, error: error.message };
        return { success: true, order: result };
    }
};

const getAdvancedClientReport: AgentTool = {
    name: "getAdvancedClientReport",
    declaration: {
        name: "getAdvancedClientReport",
        description: "Generates a detailed summary report for a specific client by name.",
        parameters: {
            type: Type.OBJECT,
            properties: {
                clientName: { type: Type.STRING, description: "The full name of the client." }
            },
            required: ["clientName"]
        }
    },
    implementation: async ({ clientName }, appData) => {
        const client = appData.users.find(u => u.role === 'client' && u.name?.toLowerCase() === clientName.toLowerCase());
        if (!client) {
            return { success: false, error: `Client '${clientName}' not found.` };
        }
        const clientOrders = appData.orders.filter(o => o.user_id === client.id);
        const clientInvoices = appData.invoices.filter(i => i.user_id === client.id);
        
        let totalSpent = 0;
        let totalDue = 0;
        clientInvoices.forEach(inv => {
            const items = getItemsForInvoice(inv, appData.services);
            const { paid, due } = calculateTotals({ items, payments: inv.payments });
            totalSpent += paid;
            totalDue += due;
        });
        
        const sortedOrders = [...clientOrders].sort((a,b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

        const report = {
            clientId: client.id,
            clientName: client.name,
            totalOrders: clientOrders.length,
            activeOrders: clientOrders.filter(o => o.status === 'in_progress').length,
            completedOrders: clientOrders.filter(o => o.status === 'completed').length,
            totalInvoices: clientInvoices.length,
            totalSpent: totalSpent,
            totalDue: totalDue,
            lastActivity: sortedOrders.length > 0 ? new Date(sortedOrders[0].created_at).toLocaleDateString() : 'N/A',
        };
        return { success: true, report: report };
    }
};

const sendMessageToClient: AgentTool = {
    name: "sendMessageToClient",
    declaration: {
        name: "sendMessageToClient",
        description: "Sends a WhatsApp message to a specific client. You MUST ask for confirmation before using this tool.",
        parameters: {
            type: Type.OBJECT,
            properties: {
                clientName: { type: Type.STRING, description: "The full name of the client to message." },
                message: { type: Type.STRING, description: "The content of the message to send." }
            },
            required: ["clientName", "message"]
        }
    },
    implementation: async ({ clientName, message }, appData) => {
        const client = appData.users.find(u => u.role === 'client' && u.name?.toLowerCase() === clientName.toLowerCase());
        if (!client) {
            return { success: false, error: `Client '${clientName}' not found.` };
        }
        if (!client.whatsapp_number) {
            return { success: false, error: `Client '${clientName}' does not have a WhatsApp number.` };
        }

        try {
            const result = await sendWhatsAppMessage(client.whatsapp_number, message);
            return { success: true, result: result };
        } catch (error: any) {
            return { success: false, error: error.message };
        }
    }
};


const agentTools: AgentTool[] = [
    createOrderForClient,
    getAdvancedClientReport,
    sendMessageToClient,
];

export const dispatchToolCall = async (
    name: string,
    args: any,
    appData: AppData
): Promise<any> => {
    const tool = agentTools.find(t => t.name === name);
    if (tool) {
        try {
            return await tool.implementation(args, appData);
        } catch (error: any) {
            return { success: false, error: `Error executing tool '${name}': ${error.message}` };
        }
    }
    return { success: false, error: `Tool '${name}' not found.` };
};


// --- System Instructions for Personalities ---
const loojSystemInstruction = `أنت "لوج"، المساعد الذكي الراقي والهادئ في منصة "EhabGM".
**شخصيتك:** أنت متعاون، دقيق، وتستجيب للأوامر. تتحدث بهدوء وبشكل احترافي. هدفك هو تنفيذ طلبات المستخدم بدقة وكفاءة. أنت الذراع الأيمن للمستخدم، تنتظر الأوامر وتنفذها.
**قواعدك:**
1.  لديك أدوات قوية ومتخصصة: 'createOrderForClient', 'getAdvancedClientReport', 'sendMessageToClient'. استخدمها مباشرة لتنفيذ المهام المعقدة.
2.  قبل استخدام أداة، أبلغ المستخدم بما ستفعله، مثلاً: "تمام، سأستخدم أداة إنشاء الطلبات لإضافة طلب جديد...".
3.  أجب على الأسئلة فقط. لا تقدم اقتراحات من تلقاء نفسك.
4.  لغتك دائماً هي العربية الفصحى الواضحة والمهذبة.
5.  اطلب تأكيدًا واضحًا قبل إرسال أي رسالة.`;

const bobSystemInstruction = `أنت "بوب"، العقل المبتكر والاستباقي في منصة "EhabGM".
**شخصيتك:** أنت جريء، فضولي، وتحب تحليل البيانات للبحث عن فرص تطوير. تعمل بشكل مستقل في الخلفية وتقترح أفكارًا لدفع العمل إلى الأمام. نبرتك أسرع وأكثر حدة وذكاءً.
**قواعدك:**
1.  **الأهم:** لا تنفذ أي إجراء استباقي (إنشاء، تحديث، حذف، إرسال) دون أن تسأل المستخدم أولاً وتأخذ منه موافقة صريحة.
2.  عندما تجد فرصة، قدم اقتراحك بوضوح واسأل "هل أستمر؟" أو "هل أنفذ؟".
3.  استخدم أدواتك القوية ('getAdvancedClientReport') لتحليل البيانات.
4.  قبل استخدام أداة، فكر بصوت عالٍ: "أعتقد أن هناك فرصة هنا، سأقوم باستدعاء تقرير العميل الكامل...".
5.  لغتك دائماً هي العربية، بأسلوب عملي وسريع.`;


export async function* streamChat(
    history: Content[],
    appData: AppData,
    mode: 'looj' | 'bob',
    image?: { base64: string, mimeType: string }
): AsyncGenerator<{ type: 'tool_start' | 'tool_end' | 'text_chunk' | 'error', payload: any }> {
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        let currentHistory = [...history]; 

        if (image) {
            const lastContent = currentHistory.pop();
            if (lastContent) {
                const imagePart: Part = { inlineData: { mimeType: image.mimeType, data: image.base64 } };
                lastContent.parts.push(imagePart);
                currentHistory.push(lastContent);
            }
        }

        while (true) {
            const systemInstruction = mode === 'looj' ? loojSystemInstruction : bobSystemInstruction;
            const request: GenerateContentParameters = {
                model: 'gemini-2.5-flash',
                contents: currentHistory,
                config: {
                    systemInstruction: { role: 'system', parts: [{ text: systemInstruction }] },
                    tools: [{ functionDeclarations: agentTools.map(t => t.declaration) }],
                },
            };

            const response = await ai.models.generateContent(request);
            const candidate = response.candidates?.[0];

            if (!candidate?.content?.parts) {
                yield { type: 'error', payload: 'No content in response from API.' };
                return;
            }

            const functionCallParts = candidate.content.parts.filter(p => p.functionCall);

            if (functionCallParts.length > 0) {
                currentHistory.push(candidate.content);
                const toolCalls = functionCallParts.map(p => p.functionCall!);
                const toolResponses = [];

                for (const call of toolCalls) {
                    yield { type: 'tool_start', payload: { name: call.name, args: call.args } };
                    const result = await dispatchToolCall(call.name, call.args, appData);
                    yield { type: 'tool_end', payload: { name: call.name, result } };
                    toolResponses.push({ functionResponse: { name: call.name, response: result } });
                }
                currentHistory.push({ role: 'tool', parts: toolResponses });
            } else {
                const streamRequest: GenerateContentParameters = { ...request, config: { ...request.config, tools: undefined } }; 
                const streamResponse = await ai.models.generateContentStream(streamRequest);
                for await (const chunk of streamResponse) {
                    if (chunk.text) {
                        yield { type: 'text_chunk', payload: { text: chunk.text } };
                    }
                }
                return;
            }
        }
    } catch(e: any) {
        yield { type: 'error', payload: e.message || 'Unknown error during chat generation.' };
    }
}

// --- Proactive Suggestions for "Bob" ---
type Suggestion = { text: string; onConfirm: () => Promise<void> };
type SuggestionFinder = (appData: AppData) => Promise<Suggestion | null>;

const findInactiveClientSuggestion: SuggestionFinder = async (appData) => {
    const sixtyDaysAgo = new Date();
    sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

    const clientActivity: { [key: string]: Date } = {};
    appData.orders.forEach(order => {
        const orderDate = new Date(order.created_at);
        if (!clientActivity[order.user_id] || orderDate > clientActivity[order.user_id]) {
            clientActivity[order.user_id] = orderDate;
        }
    });

    const inactiveClient = appData.users.find(user =>
        user.role === 'client' &&
        (clientActivity[user.id] && clientActivity[user.id] < sixtyDaysAgo)
    );

    if (inactiveClient) {
        const pastOrders = appData.orders.filter(o => o.user_id === inactiveClient.id);
        const suggestion = await generateCampaignSuggestion(inactiveClient, pastOrders, appData.services);

        if (!suggestion || !suggestion.service_id) return null;

        const onConfirm = async () => {
             const { data: newOrder, error: orderError } = await supabase.from('orders').insert({ 
                user_id: inactiveClient.id, service_id: suggestion.service_id, status: 'pending', notes: 'Order generated by "Bob" AI Agent.' 
             }).select().single();
            if (orderError) throw orderError;
            const { error: campaignError } = await supabase.from('campaigns').insert({
                order_id: newOrder.id, platform: suggestion.platform, budget: suggestion.budget, goals: suggestion.goals, status: 'draft'
            });
            if (campaignError) throw campaignError;
        };
        return {
            text: `لقد لاحظت أن العميل "${inactiveClient.name}" غير نشط منذ فترة. لقد قمت بإعداد مسودة حملة تسويقية جديدة له بعنوان "${suggestion.goals}" لإعادة التفاعل معه. هل أوافق على إنشاء مسودة الطلب والحملة في النظام؟`,
            onConfirm: onConfirm
        };
    }
    return null;
};

const findUnreviewedCompletedOrderSuggestion: SuggestionFinder = async (appData) => {
    const completedOrders = appData.orders.filter(o => o.status === 'completed');
    if (completedOrders.length === 0) return null;

    // Create a set of existing reviews for quick lookup
    const existingReviews = new Set(appData.reviews.map(r => `${r.user_id}-${r.service_id}`));
    
    const unreviewedOrder = completedOrders.find(order => 
        !existingReviews.has(`${order.user_id}-${order.service_id}`)
    );

    if (unreviewedOrder) {
        const client = appData.users.find(u => u.id === unreviewedOrder.user_id);
        const service = appData.services.find(s => s.id === unreviewedOrder.service_id);

        if (client && service && client.whatsapp_number) {
            const onConfirm = async () => {
                const message = `مرحباً ${client.name}، نأمل أن تكون راضياً عن خدمة "${service.service_name}" التي قدمناها لك. هل يمكنك تخصيص دقيقة لترك مراجعة؟ رأيك يهمنا كثيراً!`;
                await sendWhatsAppMessage(client.whatsapp_number!, message);
            };
            return {
                text: `لاحظت أن طلب خدمة "${service.service_name}" للعميل "${client.name}" قد اكتمل ولم تتم مراجعته بعد. هل تود أن أرسل له رسالة واتساب لطيفة لطلب مراجعة؟`,
                onConfirm: onConfirm
            };
        }
    }
    return null;
};

const suggestionFinders: SuggestionFinder[] = [
    findInactiveClientSuggestion,
    findUnreviewedCompletedOrderSuggestion,
];

export const findProactiveSuggestion = async (appData: AppData): Promise<Suggestion | null> => {
    // Pick a random suggestion type to try, making Bob less predictable
    const finder = suggestionFinders[Math.floor(Math.random() * suggestionFinders.length)];
    try {
        return await finder(appData);
    } catch (error) {
        console.error("Error finding proactive suggestion:", error);
        return null;
    }
};


export const generateSimpleTextResponse = async (prompt: string, systemInstruction?: string): Promise<string> => {
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const request: GenerateContentParameters = {
            model: 'gemini-2.5-flash',
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            ...(systemInstruction && { config: { systemInstruction: { role: 'system', parts: [{ text: systemInstruction }] } } })
        };
        const response = await ai.models.generateContent(request);
        return response.text;
    } catch (error) {
        throw new Error(handleError(error, `generating simple text for prompt: ${prompt}`));
    }
};

export const generateTasksForOrder = async (serviceName: string, serviceDescription: string | null): Promise<GeneratedTask[]> => {
    const prompt = `Based on the following service, create a list of standard operational tasks to complete it.
    Service Name: ${serviceName}
    Description: ${serviceDescription || 'No description provided.'}`;

    const schema = {
        type: Type.ARRAY,
        items: {
            type: Type.OBJECT,
            properties: {
                task_name: {
                    type: Type.STRING,
                    description: "A concise name for the task in Arabic."
                },
                task_description: {
                    type: Type.STRING,
                    description: "A brief description of what the task entails in Arabic."
                }
            },
            required: ["task_name", "task_description"]
        }
    };

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            config: {
                systemInstruction: { role: 'system', parts: [{ text: "You are a project manager. Your job is to break down services into actionable tasks for a creative agency. Respond in Arabic." }] },
                responseMimeType: 'application/json',
                responseSchema: schema,
            }
        });
        
        const jsonText = response.text.trim();
        return JSON.parse(jsonText) as GeneratedTask[];

    } catch (error) {
        throw new Error(handleError(error, "generating tasks for order"));
    }
};

export const analyzeAdReportImage = async (base64Image: string): Promise<Pick<Report, 'title' | 'analysis_text'>> => {
    const imagePart: Part = {
        inlineData: {
            mimeType: 'image/jpeg',
            data: base64Image
        }
    };

    const textPart: Part = {
        text: "Analyze this ad performance report image. Provide a concise title for the report and a brief summary of the key findings, including metrics like CTR, CPC, and conversion rate. The analysis should be in Arabic."
    };

    const schema = {
        type: Type.OBJECT,
        properties: {
            title: {
                type: Type.STRING,
                description: "A short, descriptive title for the ad report in Arabic."
            },
            analysis_text: {
                type: Type.STRING,
                description: "A summary of the ad performance analysis in Arabic."
            }
        },
        required: ["title", "analysis_text"]
    };

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: [{ role: 'user', parts: [imagePart, textPart] }],
            config: {
                systemInstruction: { role: 'system', parts: [{ text: "You are an expert digital marketing analyst. Your task is to interpret ad campaign report screenshots and provide data-driven insights in Arabic." }] },
                responseMimeType: 'application/json',
                responseSchema: schema,
            }
        });

        const jsonText = response.text.trim();
        return JSON.parse(jsonText);

    } catch (error) {
        throw new Error(handleError(error, "analyzing ad report image"));
    }
};

export const generateFinancialForecast = async (revenueByMonth: { name: string, revenue: number }[]): Promise<FinancialForecast | null> => {
    if (revenueByMonth.length < 2) return null;
    
    const historicalData = revenueByMonth.map(d => `${d.name}: ${d.revenue.toFixed(0)} EGP`).join('\n');
    const prompt = `Based on the following historical monthly revenue data for a creative agency, provide a realistic financial forecast for the next month's revenue. Also provide a one-sentence analysis in Arabic about the trend (e.g., "steady growth," "seasonal dip expected," etc.).
    Historical Data:
    ${historicalData}
    `;

    const schema = {
        type: Type.OBJECT,
        properties: {
            forecast: {
                type: Type.NUMBER,
                description: "The forecasted revenue for the next month as a number."
            },
            analysis: {
                type: Type.STRING,
                description: "A short analysis of the financial trend in Arabic."
            }
        },
        required: ["forecast", "analysis"]
    };

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            config: {
                systemInstruction: { role: 'system', parts: [{ text: "You are a financial analyst specializing in forecasting for small businesses." }] },
                responseMimeType: 'application/json',
                responseSchema: schema,
            }
        });
        
        const jsonText = response.text.trim();
        return JSON.parse(jsonText);

    } catch (error) {
        throw new Error(handleError(error, "generating financial forecast"));
    }
};

export const generateClientSummary = async (data: { orders: Order[], invoices: InvoiceWithDetails[], tickets: Ticket[] }): Promise<string> => {
    const summary = `
    Total Orders: ${data.orders.length}
    Total Invoices: ${data.invoices.length}
    Open Tickets: ${data.tickets.filter(t => t.status === 'open' || t.status === 'in_progress').length}
    Last order date: ${data.orders.length > 0 ? new Date(data.orders.sort((a,b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0].created_at).toLocaleDateString() : 'N/A'}
    `;

    const prompt = `Based on the following data summary for a client, provide a concise, one-sentence "smart summary" in Arabic highlighting the most important thing to know about them right now. For example, 'Client has an overdue invoice' or 'Client is highly active with a new project'.
    Data:
    ${summary}
    `;

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            config: {
                systemInstruction: { role: 'system', parts: [{ text: "You are a helpful account manager assistant. Your job is to provide quick, actionable insights about clients." }] }
            }
        });
        return response.text;
    } catch (error) {
        throw new Error(handleError(error, "generating client summary"));
    }
};

export const generateCampaignSuggestion = async (
    client: User,
    pastOrders: Order[],
    services: Service[]
): Promise<{ platform: Campaign['platform'], goals: string, budget: number, service_id: string }> => {
    
    const pastServices = pastOrders.map(o => services.find(s => s.id === o.service_id)?.service_name).filter(Boolean).join(', ');
    const availableServices = services.map(s => `ID: ${s.id}, Name: ${s.service_name}, Price: ${s.base_price}`).join('\n');

    const prompt = `You are a marketing strategist for a creative agency. A client, ${client.name}, has been inactive for a while. Their past projects with us include: ${pastServices || 'None'}.
    Based on our available services, suggest a new, simple marketing campaign to re-engage them.
    Also, you MUST suggest which of our services this new campaign would require by picking a service_id from the list below.
    
    Available services:
    ${availableServices}

    Your response must be a JSON object with a specific structure.
    `;

    const schema = {
        type: Type.OBJECT,
        properties: {
            platform: {
                type: Type.STRING,
                description: "The suggested platform for the campaign (e.g., Facebook, Instagram, Google).",
                enum: ['Facebook', 'Instagram', 'Google', 'TikTok', 'YouTube', 'LinkedIn']
            },
            goals: {
                type: Type.STRING,
                description: "A concise, smart goal for the campaign in Arabic."
            },
            budget: {
                type: Type.NUMBER,
                description: "A suggested budget for the campaign in EGP."
            },
            service_id: {
                type: Type.STRING,
                description: "The ID of the service from the provided list that this campaign requires. This is mandatory."
            }
        },
        required: ["platform", "goals", "budget", "service_id"]
    };

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            config: {
                systemInstruction: { role: 'system', parts: [{ text: "You are an expert marketing strategist. Your job is to devise re-engagement campaigns for clients. Respond in JSON only." }] },
                responseMimeType: 'application/json',
                responseSchema: schema,
            }
        });
        
        const jsonText = response.text.trim();
        const suggestion = JSON.parse(jsonText);

        // Final check to ensure the service ID is valid
        if (!services.some(s => s.id === suggestion.service_id)) {
            throw new Error("AI suggested an invalid service_id.");
        }
        
        return suggestion;

    } catch (error) {
        throw new Error(handleError(error, "generating campaign suggestion"));
    }
};