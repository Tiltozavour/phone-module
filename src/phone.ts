/// <reference types="@league-of-foundry-developers/foundry-vtt-types" />
import { PhoneApp } from "./applications/PhoneApp";
import { ChatStore } from "./services/ChatStore";
import { ActorService } from "./services/ActorService";

// Расширяем глобальный интерфейс Window для TypeScript
declare global {
    interface Window {
        phone: {
            open: (actorId?: string) => void;
            sendSMS: (
                targetActorId: string,
                senderId: string,
                senderName: string,
                text: string,
                avatar?: string,
                location?: any
            ) => Promise<void>;
        };
    }
}

/**
 * Находит уже открытое окно телефона. ApplicationV2 (как PhoneApp) регистрируется в
 * foundry.applications.instances, а НЕ в устаревшем ui.windows (тот только для старых
 * ApplicationV1) — поиск по ui.windows всегда возвращал "не найдено", из-за чего все
 * обновления "на лету" молча не срабатывали. На всякий случай проверяем оба реестра,
 * чтобы не сломаться на других версиях Foundry.
 */
function findOpenPhoneApp(): PhoneApp | undefined {
    const v2Instances: any = (foundry as any)?.applications?.instances;
    if (v2Instances) {
        for (const app of v2Instances.values()) {
            if (app instanceof PhoneApp) return app;
        }
    }

    const legacy = Object.values((ui as any).windows || {}).find((w: any) => w instanceof PhoneApp);
    return legacy as PhoneApp | undefined;
}

Hooks.once("init", () => {
    console.log("Phone Module | Initializing Smartphone Module");

    // Настройки фейкового времени/даты (для сеттинга Вампиров и подобных хроник) —
    // ГМ управляет ими из своих Настроек прямо в телефоне.
    (game as any).settings.register(ChatStore.MODULE_ID, "fakeHour", {
        name: "Phone: фейковый час",
        scope: "world",
        config: false,
        type: Number,
        default: null
    });
    (game as any).settings.register(ChatStore.MODULE_ID, "fakeDate", {
        name: "Phone: фейковая дата",
        scope: "world",
        config: false,
        type: String,
        default: ""
    });

    // Публичный API для Мастера и Игроков
    window.phone = {
        open: (targetActorId?: string) => {
            // Если ГМ вызывает open() с конкретным ID (например, из макроса) —
            // переключаем "Панель Мастера" на этого актёра тем же механизмом,
            // что и выпадающий список в Настройках.
            if (targetActorId && (game as any).user?.isGM) {
                ActorService.setGMSelectedActor(targetActorId);
            }

            const existingApp = findOpenPhoneApp();

            if (existingApp) {
                existingApp.render(true);
            } else {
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

            // 2. Уведомляем клиентов игрока через сокет (только всплывающее уведомление —
            // сам экран обновится через хук updateActor, см. ниже)
            (game as any).socket.emit(`module.${ChatStore.MODULE_ID}`, {
                type: "NEW_MESSAGE",
                payload: {
                    targetActorId,
                    senderName,
                    text
                }
            });

            // 3. Обновляем окно ГМа, если открыто
            const phoneApp = findOpenPhoneApp();
            if (phoneApp) {
                phoneApp.refreshCurrentScreen();
            }
        }
    };

    // Добавляем иконку телефона в панель инструментов сцены, чтобы не открывать через консоль
    Hooks.on("getSceneControlButtons", (controls: any) => {
        const tokenControls = Array.isArray(controls)
            ? controls.find((c: any) => c.name === "token")
            : controls?.tokens; // на случай другой структуры в разных версиях Foundry

        if (!tokenControls) return;

        const tool = {
            name: "phone-module-open",
            title: "Открыть телефон",
            icon: "fa-solid fa-mobile-screen-button",
            button: true,
            onClick: () => (window as any).phone.open(),
            onChange: () => (window as any).phone.open()
        };

        if (Array.isArray(tokenControls.tools)) {
            tokenControls.tools.push(tool);
        } else if (tokenControls.tools) {
            tokenControls.tools["phone-module-open"] = tool;
        }
    });
});

Hooks.once("ready", () => {
    // Как только загрузился клиент Мастера — заранее закрепляем номера за всеми
    // персonажами игроков (у ГМа есть право редактировать любого актёра, поэтому
    // номер точно сохранится). Это устраняет ситуацию, когда игрок импортирует
    // контакт ДО того, как у того актёра появился постоянный номер — в этом случае
    // номер генерировался "на лету", не сохранялся, и при следующем обращении
    // получался уже другим.
    if ((game as any).user?.isGM) {
        const actors = (game as any).actors?.contents || [];
        for (const actor of actors) {
            if (actor?.hasPlayerOwner && typeof actor.getFlag === "function") {
                if (!actor.getFlag(ChatStore.MODULE_ID, "phoneNumber")) {
                    ActorService.getPhoneNumber(actor);
                }
            }
        }
    }

    const refreshOpenPhone = () => {
        const phoneApp = findOpenPhoneApp();
        if (phoneApp) {
            phoneApp.refreshCurrentScreen();
        }
    };

    // ГЛАВНЫЙ механизм обновления "на лету": реагируем на реальное изменение документа
    // Foundry (флаги телефона на Актёре или на Пользователе), а не на свой кастомный
    // сокет-сигнал. Это устраняет гонку: кастомное сообщение по сокету иногда приходило
    // РАНЬШЕ, чем сам Foundry успевал синхронизировать обновлённые данные документа на
    // этом клиенте — из-за этого при обновлении экран перечитывал ещё старые данные.
    // Хук updateActor/updateUser гарантированно срабатывает уже ПОСЛЕ применения изменений.
    Hooks.on("updateActor", (actor: any, changes: any) => {
        if (changes?.flags?.[ChatStore.MODULE_ID] !== undefined) {
            refreshOpenPhone();
        }
    });

    Hooks.on("updateUser", (user: any, changes: any) => {
        if (changes?.flags?.[ChatStore.MODULE_ID] !== undefined) {
            refreshOpenPhone();
        }
    });

    // Время/дата сюжета — это мировая настройка (не флаг документа), поэтому слушаем
    // отдельный хук Foundry для настроек, чтобы часы на экране обновились сразу у всех.
    Hooks.on("updateSetting" as any, (setting: any) => {
        if (setting?.key === `${ChatStore.MODULE_ID}.fakeHour` || setting?.key === `${ChatStore.MODULE_ID}.fakeDate`) {
            refreshOpenPhone();
        }
    });

    // Слушатель событий сокета — используется только для всплывающих уведомлений
    // ("пришло сообщение"), сам экран телефона обновляется через хуки выше.
    (game as any).socket.on(`module.${ChatStore.MODULE_ID}`, async (message: any) => {
        if (message.type === "NEW_MESSAGE") {
            const { targetActorId, senderName } = message.payload;
            const activeActor = ActorService.getCurrentOwner();

            if (activeActor && activeActor.actorId === targetActorId) {
                const sender = senderName ? `от ${senderName}` : '';
                ui.notifications?.info(`📱 Новое сообщение ${sender}!`);
            }
        }

        if (message.type === "NPC_INBOX_NOTIFY" && (game as any).user?.isGM) {
            const { npcName, playerName, text } = message.payload;
            ui.notifications?.info(`📱 ${playerName} → ${npcName}: ${text}`);
        }
    });
});