
import { GREENAPI_INSTANCE_ID, GREENAPI_API_TOKEN } from '../constants';

const API_URL = `https://api.green-api.com/waInstance${GREENAPI_INSTANCE_ID}`;

export const sendWhatsAppMessage = async (phoneNumber: string, message: string) => {
    // Green API requires the phone number followed by @c.us
    const chatId = `${phoneNumber}@c.us`;

    const body = JSON.stringify({
        chatId,
        message,
    });

    const response = await fetch(`${API_URL}/sendMessage/${GREENAPI_API_TOKEN}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body,
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.message || `Failed to send message with status: ${response.status}`);
    }

    return await response.json();
};