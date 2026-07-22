/// <reference types="@league-of-foundry-developers/foundry-vtt-types" />
import { PhoneApp } from "./applications/PhoneApp";
import { ChatStore } from "./services/ChatStore";
import { ActorService } from "./services/ActorService";
Hooks.once("init", () => {
    console.log("Phone Module | Initializing Smartphone Module");
    // Публичный API для Мастера и Игроков
    window.phone = {
        open: (targetActorId) => {
            // Если ГМ вызывает open() с конкретным ID (например, из макроса) —
            // переключаем "Панель Мастера" на этого актёра тем же механизмом,
            // что и выпадающий список в Настройках.
            if (targetActorId && game.user?.isGM) {
                ActorService.setGMSelectedActor(targetActorId);
            }
            const existingApp = Object.values(ui.windows).find(w => w instanceof PhoneApp);
            if (existingApp) {
                existingApp.render(true);
            }
            else {
                new PhoneApp().render(true);
            }
        },
        // Публичный метод отправки SMS от НПС для ГМа
        sendSMS: async (targetActorId, senderId, senderName, text, avatar, location) => {
            if (!game.user?.isGM) {
                ui.notifications?.error("Только Мастер может отправлять SMS от НПС!");
                return;
            }
            // 1. Сохраняем сообщение в ChatStore
            await ChatStore.sendNPCMessage(targetActorId, senderId, senderName, text, avatar, undefined, location);
            // 2. Уведомляем клиентов игрока через сокет
            game.socket.emit(`module.${ChatStore.MODULE_ID}`, {
                type: "NEW_MESSAGE",
                payload: {
                    targetActorId,
                    senderName,
                    text
                }
            });
            // 3. Обновляем окно ГМа, если открыто
            const phoneApp = Object.values(ui.windows).find(w => w instanceof PhoneApp);
            if (phoneApp) {
                phoneApp.render(false);
            }
        }
    };
});
Hooks.once("ready", () => {
    // Слушатель событий сокета
    game.socket.on(`module.${ChatStore.MODULE_ID}`, async (message) => {
        if (message.type === "NEW_MESSAGE") {
            const { targetActorId, senderName } = message.payload;
            // Проверяем актуального владельца
            const activeActor = ActorService.getCurrentOwner();
            if (activeActor && activeActor.actorId === targetActorId) {
                const sender = senderName ? `от ${senderName}` : '';
                ui.notifications?.info(`📱 Новое сообщение ${sender}!`);
                const phoneApp = Object.values(ui.windows).find(w => w instanceof PhoneApp);
                if (phoneApp) {
                    phoneApp.render(false);
                }
            }
        }
    });
});
