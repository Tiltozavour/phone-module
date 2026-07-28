/// <reference types="@league-of-foundry-developers/foundry-vtt-types" />
import { PhoneApp } from "./applications/PhoneApp";
import { ChatStore } from "./services/ChatStore";
import { ActorService } from "./services/ActorService";
/**
 * Считает, сколько всего непрочитанного/ждущего внимания у текущего пользователя,
 * и рисует красный значок прямо на кнопке в панели инструментов — чтобы не приходилось
 * то и дело открывать телефон "на всякий случай".
 */
function updateToolbarBadge() {
    const owner = ActorService.getCurrentOwner();
    if (!owner)
        return;
    const actorData = ChatStore.getActorData(owner.actorId);
    let total = actorData.contacts.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
    if (game.user?.isGM) {
        const players = ActorService.getPlayerActors();
        const npcs = ChatStore.getGlobalNPCList();
        const seenMap = ChatStore.getNpcInboxSeenMap();
        for (const player of players) {
            const data = ChatStore.getActorData(player.id);
            for (const npc of npcs) {
                const contact = data.contacts.find((c) => ChatStore.normalizePhone(c.phone) === ChatStore.normalizePhone(npc.phone));
                if (contact) {
                    const msgs = data.messages[contact.id] || [];
                    const last = msgs[msgs.length - 1];
                    const threadKey = `${player.id}__${npc.id}`;
                    if (last && seenMap[threadKey] !== last.id)
                        total++;
                }
            }
        }
    }
    const toolEl = document.querySelector('[data-tool="phone-module-open"]');
    if (!toolEl)
        return;
    toolEl.style.position = 'relative';
    let badge = toolEl.querySelector('.phone-module-toolbar-badge');
    if (total > 0) {
        if (!badge) {
            badge = document.createElement('span');
            badge.className = 'phone-module-toolbar-badge';
            badge.style.cssText = 'position:absolute; top:2px; right:2px; background:#ef4444; color:#fff; font-size:9px; font-weight:700; min-width:14px; height:14px; border-radius:7px; display:flex; align-items:center; justify-content:center; padding:0 3px; pointer-events:none; line-height:1;';
            toolEl.appendChild(badge);
        }
        badge.textContent = total > 9 ? '9+' : String(total);
    }
    else if (badge) {
        badge.remove();
    }
}
/**
 * Находит уже открытое окно телефона. ApplicationV2 (как PhoneApp) регистрируется в
 * foundry.applications.instances, а НЕ в устаревшем ui.windows (тот только для старых
 * ApplicationV1) — поиск по ui.windows всегда возвращал "не найдено", из-за чего все
 * обновления "на лету" молча не срабатывали. На всякий случай проверяем оба реестра,
 * чтобы не сломаться на других версиях Foundry.
 */
function findOpenPhoneApp() {
    const v2Instances = foundry?.applications?.instances;
    if (v2Instances) {
        for (const app of v2Instances.values()) {
            if (app instanceof PhoneApp)
                return app;
        }
    }
    const legacy = Object.values(ui.windows || {}).find((w) => w instanceof PhoneApp);
    return legacy;
}
/**
 * Обрабатывает сигнал звонка (записанный как флаг на актёре/пользователе того, кто его
 * послал). Вызывается из хуков updateActor/updateUser — то есть через тот же надёжный
 * механизм синхронизации документов Foundry, что уже работает для сообщений, а не через
 * кастомный сокет-канал (тот, как выяснилось, у части клиентов не доходит вовсе).
 */
async function handleCallSignal(signal) {
    if (!signal || !signal.callId || !signal.type)
        return;
    const activeActor = ActorService.getCurrentOwner();
    const isGM = game.user?.isGM;
    if (signal.type === 'incoming') {
        const isForMe = (signal.targetActorId && activeActor?.actorId === signal.targetActorId)
            || (signal.isNpcTarget && isGM);
        if (!isForMe)
            return;
        let phoneApp = findOpenPhoneApp();
        if (!phoneApp) {
            phoneApp = new PhoneApp();
            phoneApp.render(true);
            // Ждём, пока окно реально смонтируется в DOM, вместо фиксированной паузы
            const start = Date.now();
            while (!document.getElementById('phone-screen') && Date.now() - start < 3000) {
                await new Promise(resolve => setTimeout(resolve, 50));
            }
        }
        phoneApp.showIncomingCall({
            callId: signal.callId,
            callerName: signal.callerName,
            callerAvatar: signal.callerAvatar,
            callerPhone: signal.callerPhone,
            npcContextName: signal.isNpcTarget && signal.npcContextName ? `для ${signal.npcContextName}` : undefined
        });
        phoneApp.bringToFront?.();
        return;
    }
    // 'response' и 'end' адресуются не по конкретному актёру, а по callId — то, что сейчас
    // активно у ЭТОГО клиента, должно совпасть, иначе сигнал просто не про нас
    const phoneApp = findOpenPhoneApp();
    if (!phoneApp)
        return;
    if (signal.type === 'response') {
        phoneApp.handleCallResponse(signal.callId, !!signal.accepted);
    }
    else if (signal.type === 'end') {
        phoneApp.handleCallEndedRemotely(signal.callId);
    }
}
Hooks.once("init", () => {
    console.log("Phone Module | Initializing Smartphone Module");
    // Настройки фейкового времени/даты (для сеттинга Вампиров и подобных хроник) —
    // ГМ управляет ими из своих Настроек прямо в телефоне.
    game.settings.register(ChatStore.MODULE_ID, "fakeHour", {
        name: "Phone: фейковый час",
        scope: "world",
        config: false,
        type: Number,
        default: null
    });
    game.settings.register(ChatStore.MODULE_ID, "fakeDate", {
        name: "Phone: фейковая дата",
        scope: "world",
        config: false,
        type: String,
        default: ""
    });
    // Публичный API для Мастера и Игроков
    window.phone = {
        open: (targetActorId) => {
            // Если ГМ вызывает open() с конкретным ID (например, из макроса) —
            // переключаем "Панель Мастера" на этого актёра тем же механизмом,
            // что и выпадающий список в Настройках.
            if (targetActorId && game.user?.isGM) {
                ActorService.setGMSelectedActor(targetActorId);
            }
            const existingApp = findOpenPhoneApp();
            if (existingApp) {
                existingApp.render(true);
            }
            else {
                new PhoneApp().render(true);
            }
        },
        // Публичный метод отправки SMS от НПС для ГМа
        sendSMS: async (targetActorId, senderId, senderName, text, avatar) => {
            if (!game.user?.isGM) {
                ui.notifications?.error("Только Мастер может отправлять SMS от НПС!");
                return;
            }
            // 1. Сохраняем сообщение в ChatStore
            await ChatStore.sendNPCMessage(targetActorId, senderId, senderName, text, avatar);
            // 2. Уведомляем клиентов игрока через сокет (только всплывающее уведомление —
            // сам экран обновится через хук updateActor, см. ниже)
            game.socket.emit(`module.${ChatStore.MODULE_ID}`, {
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
    Hooks.on("getSceneControlButtons", (controls) => {
        const tokenControls = Array.isArray(controls)
            ? controls.find((c) => c.name === "token")
            : controls?.tokens; // на случай другой структуры в разных версиях Foundry
        if (!tokenControls)
            return;
        const tool = {
            name: "phone-module-open",
            title: "Открыть телефон",
            icon: "fa-solid fa-mobile-screen-button",
            button: true,
            onClick: () => window.phone.open(),
            onChange: () => window.phone.open()
        };
        if (Array.isArray(tokenControls.tools)) {
            tokenControls.tools.push(tool);
        }
        else if (tokenControls.tools) {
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
    // Значок на самой иконке в панели инструментов — обновляем сразу при загрузке
    updateToolbarBadge();
    // Foundry иногда перерисовывает всю панель инструментов заново (например, при смене
    // сцены) — это стирает наш вручную добавленный значок, поэтому перевешиваем его каждый раз
    Hooks.on("renderSceneControls", () => {
        updateToolbarBadge();
    });
    const refreshOpenPhone = (sourceActorId, sourceIsGmUser) => {
        const phoneApp = findOpenPhoneApp();
        if (phoneApp) {
            phoneApp.refreshCurrentScreen(sourceActorId, sourceIsGmUser);
        }
        updateToolbarBadge();
    };
    // ГЛАВНЫЙ механизм обновления "на лету": реагируем на реальное изменение документа
    // Foundry (флаги телефона на Актёре или на Пользователе), а не на свой кастомный
    // сокет-сигнал. Это устраняет гонку: кастомное сообщение по сокету иногда приходило
    // РАНЬШЕ, чем сам Foundry успевал синхронизировать обновлённые данные документа на
    // этом клиенте — из-за этого при обновлении экран перечитывал ещё старые данные.
    // Хук updateActor/updateUser гарантированно срабатывает уже ПОСЛЕ применения изменений.
    //
    // ВАЖНО: передаём, какой именно документ изменился — PhoneApp сам решает, относится ли
    // это к тому, что сейчас на экране. Без этого любое действие ЛЮБОГО игрока (даже смена
    // шрифта или сообщение совсем другому человеку) обновляло экран у ВСЕХ — стирая то, что
    // человек как раз печатал, и вызывая "моргание" без всякой связи с его собственным экраном.
    Hooks.on("updateActor", (actor, changes) => {
        if (changes?.flags?.[ChatStore.MODULE_ID]?.callSignal !== undefined) {
            handleCallSignal(actor.getFlag(ChatStore.MODULE_ID, "callSignal"));
        }
        if (changes?.flags?.[ChatStore.MODULE_ID] !== undefined) {
            refreshOpenPhone(actor.id, false);
        }
    });
    Hooks.on("updateUser", (user, changes) => {
        if (changes?.flags?.[ChatStore.MODULE_ID]?.callSignal !== undefined && user.isGM) {
            handleCallSignal(user.getFlag(ChatStore.MODULE_ID, "callSignal"));
        }
        if (changes?.flags?.[ChatStore.MODULE_ID] !== undefined) {
            refreshOpenPhone(undefined, !!user.isGM);
        }
    });
    // Время/дата сюжета — это мировая настройка (не флаг документа), поэтому слушаем
    // отдельный хук Foundry для настроек, чтобы часы на экране обновились сразу у всех.
    Hooks.on("updateSetting", (setting) => {
        if (setting?.key === `${ChatStore.MODULE_ID}.fakeHour` || setting?.key === `${ChatStore.MODULE_ID}.fakeDate`) {
            refreshOpenPhone();
        }
    });
    // Слушатель событий сокета — используется только для всплывающих уведомлений
    // ("пришло сообщение"), сам экран телефона обновляется через хуки выше.
    game.socket.on(`module.${ChatStore.MODULE_ID}`, async (message) => {
        if (message.type === "NEW_MESSAGE") {
            const { targetActorId, senderName } = message.payload;
            const activeActor = ActorService.getCurrentOwner();
            if (activeActor && activeActor.actorId === targetActorId) {
                const sender = senderName ? `от ${senderName}` : '';
                ui.notifications?.info(`📱 Новое сообщение ${sender}!`);
                updateToolbarBadge();
            }
        }
        if (message.type === "NPC_INBOX_NOTIFY" && game.user?.isGM) {
            const { npcName, playerName, text } = message.payload;
            ui.notifications?.info(`📱 ${playerName} → ${npcName}: ${text}`);
            updateToolbarBadge();
        }
    });
});
