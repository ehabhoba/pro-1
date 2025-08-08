
import { SMS_API_KEY, SMS_ACCOUNT_ID, SMS_LICENSE } from '../constants';

// This function simulates the behavior described in the prompt, where clicking a link
// triggers the phone's SMS functionality. In a real web environment, this would
// likely be a 'sms:' link or a custom URL scheme handled by a companion mobile app.
// We are creating a placeholder that shows how the credentials would be used.
export const triggerSmsApi = (phoneNumber: string, message: string): string => {
    
    // Construct a pseudo-API call URL for demonstration.
    // In a real scenario, this would be replaced with the actual API endpoint or custom scheme.
    const params = new URLSearchParams({
        apiKey: SMS_API_KEY,
        accountId: SMS_ACCOUNT_ID,
        license: SMS_LICENSE,
        to: phoneNumber,
        message: message
    });
    
    const testUrl = `https://api.sms-service.com/send?${params.toString()}`;

    // For the web app, we can construct an 'sms:' link as a fallback.
    // Note: This does not use the API keys but opens the user's default SMS app.
    const smsLink = `sms:${phoneNumber}?body=${encodeURIComponent(message)}`;
    
    console.log("Generated Test API URL (for demo):", testUrl);
    
    // Return the sms: link for web interaction.
    return smsLink;
};