/// <reference types="@league-of-foundry-developers/foundry-vtt-types" />
import { PhoneApp } from "./applications/PhoneApp";
import { ChatStore } from "./services/ChatStore";

Hooks.once("init", () => {
    console.log("Phone Module | Initializing Smartphone Module");
    
    ChatStore.registerSettings();

    const phoneApp = new PhoneApp();
    
    // Публичный API для Мастера
    (window as any).phone = {
        app: phoneApp,
        open: () => phoneApp.render(true),
        
        // Метод отправки SMS от НПС
        sendSMS: async (targetActorId: string, senderId: string, senderName: string, text: string, avatar?: string) => {
            if (!(game as any).user.isGM) {
                ui.notifications?.error("Только Мастер может отправлять SMS от НПС!");
                return;
            }
            await ChatStore.sendNPCMessage(targetActorId, senderId, senderName, text, avatar);
            
            // Если телефон открыт у этого актера — обновляем экран
            phoneApp.render(false);
        }
    };
});