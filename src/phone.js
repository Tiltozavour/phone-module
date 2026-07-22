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
    // Как только загрузился клиент Мастера — заранее закрепляем номера за всеми
    // персonажами игроков (у ГМа есть право редактировать любого актёра, поэтому
    // номер точно сохранится). Это устраняет ситуацию, когда игрок импортирует
    // контакт ДО того, как у того актёра появился постоянный номер — в этом случае
    // номер генерировался "на лету", не сохранялся, и при следующем обращении
    // получался уже другим.
    if (game.user?.isGM) {
        const actors = game.actors?.contents || [];
        for (const actor of actors) {
            if (actor?.hasPlayerOwner && typeof actor.getFlag === "function") {
                if (!actor.getFlag(ChatStore.MODULE_ID, "phoneNumber")) {
                    ActorService.getPhoneNumber(actor);
                }
            }
        }
    }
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
        if (message.type === "NPC_INBOX_NOTIFY" && game.user?.isGM) {
            const { npcName, playerName, text } = message.payload;
            ui.notifications?.info(`📱 ${playerName} → ${npcName}: ${text}`);
            const phoneApp = Object.values(ui.windows).find(w => w instanceof PhoneApp);
            if (phoneApp) {
                phoneApp.render(false);
            }
        }
    });
});
