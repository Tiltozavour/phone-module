export class ChatStore {
    static MODULE_ID = "phone-module";
    static FLAG_KEY = "phoneData";
    /** Ключ флага для отдельного, не привязанного к актёру хранилища ГМа (режим "gm-admin") */
    static GM_ADMIN_FLAG_KEY = "gmAdminPhoneData";
    /** Данные по умолчанию для новых актеров */
    static get defaultData() {
        return {
            contacts: [
                {
                    id: "jack-toreador",
                    name: "Джек (Тореадор)",
                    phone: "555-0192",
                    avatar: "icons/svg/mystery-man.svg",
                    isNPC: true,
                    lastMessage: "Жду тебя возле Клуб Жаннет.",
                    lastLocation: {
                        latitude: 45.5017,
                        longitude: -73.5673,
                        label: "Клуб Жаннет"
                    }
                }
            ],
            messages: {
                "jack-toreador": [
                    {
                        id: "m1",
                        senderId: "jack-toreador",
                        senderName: "Джек",
                        text: "Привет! Есть разговор не для чужих ушей.",
                        timestamp: "22:15",
                        isIncoming: true
                    },
                    {
                        id: "m2",
                        senderId: "jack-toreador",
                        senderName: "Джек",
                        text: "Скидываю метку, жду тебя.",
                        timestamp: "22:16",
                        isIncoming: true,
                        location: {
                            latitude: 45.5017,
                            longitude: -73.5673,
                            label: "Клуб Жаннет"
                        }
                    }
                ]
            }
        };
    }
    /** Пустые данные для нового "виртуального" телефона (например, gm-admin без сохранений) */
    static get emptyData() {
        return { contacts: [], messages: {} };
    }
    /** Универсальный поиск Актера (работает с вкладкой Actors и токенами на сцене) */
    static getActorInstance(actorId) {
        if (!actorId || actorId === "gm-admin")
            return null;
        // 1. Ищем в глобальном списке актеров
        let actor = game.actors?.get(actorId);
        // 2. Если не нашли, ищем среди токенов на активной сцене
        if (!actor && canvas?.tokens) {
            const tokens = canvas.tokens.placeables || [];
            const token = tokens.find((t) => t.actor?.id === actorId || t.id === actorId);
            if (token)
                actor = token.actor;
        }
        return actor || null;
    }
    /** Внутренний поиск настоящего Актёра по флагу с номером телефона */
    static findActorByPhoneNumber(phone) {
        const globalActor = game.actors?.contents.find((a) => typeof a.getFlag === "function" && a.getFlag(this.MODULE_ID, "phoneNumber") === phone);
        if (globalActor)
            return globalActor;
        const tokens = canvas?.tokens?.placeables || [];
        for (const token of tokens) {
            const tokenActor = token.actor;
            if (tokenActor && typeof tokenActor.getFlag === "function" && tokenActor.getFlag(this.MODULE_ID, "phoneNumber") === phone) {
                return tokenActor;
            }
        }
        return undefined;
    }
    /**
     * Главный "справочник" — кто скрывается за номером телефона.
     * Порядок поиска: сначала зарегистрированные НПС Мастера (у них может не быть Актёра вообще),
     * затем настоящие Актёры (игроки и НПС-документы Foundry).
     */
    static resolveIdentityByPhone(phone) {
        if (!phone)
            return null;
        const npc = this.getGlobalNPCList().find((n) => n.phone === phone);
        if (npc) {
            return { phone: npc.phone, name: npc.name, avatar: npc.avatar, npcId: npc.id };
        }
        const actor = this.findActorByPhoneNumber(phone);
        if (actor) {
            return { phone, name: actor.name, avatar: actor.img || "icons/svg/mystery-man.svg", actorId: actor.id };
        }
        return null;
    }
    /**
     * Доставляет входящее сообщение настоящему владельцу номера телефона.
     * - Если за номером стоит настоящий Актёр — сообщение падает прямо в его телефон.
     * - Если это "виртуальный" НПС Мастера без Актёра — сообщение падает в личный инбокс
     *   Мастера (режим "gm-admin"), в отдельную ветку переписки для пары "отправитель + этот НПС",
     *   чтобы диалоги с разными НПС не перемешивались между собой.
     * Возвращает targetId — это либо actorId настоящего актёра, либо "gm-admin" — его нужно
     * передать дальше в сокет-уведомление, чтобы у получателя обновился экран телефона.
     */
    static async deliverMessage(from, toPhone, text, location) {
        const target = this.resolveIdentityByPhone(toPhone);
        if (!target) {
            return { delivered: false };
        }
        // Случай 1: получатель — настоящий Актёр (игрок или НПС-документ)
        if (target.actorId) {
            const targetData = this.getActorData(target.actorId);
            let inboxContact = targetData.contacts.find(c => c.phone === from.phone);
            if (!inboxContact) {
                inboxContact = {
                    id: `contact-${from.phone}`,
                    name: from.name,
                    phone: from.phone,
                    avatar: from.avatar,
                    isNPC: !!from.npcId,
                    lastMessage: ""
                };
                targetData.contacts.push(inboxContact);
            }
            if (!targetData.messages[inboxContact.id]) {
                targetData.messages[inboxContact.id] = [];
            }
            const now = new Date();
            const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const previewText = location ? `📍 [Геопозиция] ${text.trim()}` : text.trim();
            targetData.messages[inboxContact.id].push({
                id: `msg-${Date.now()}`,
                senderId: from.actorId || from.npcId || from.phone,
                senderName: from.name,
                text: text.trim(),
                timestamp: timeStr,
                isIncoming: true,
                location
            });
            inboxContact.lastMessage = previewText;
            if (location)
                inboxContact.lastLocation = location;
            await this.saveActorData(target.actorId, targetData);
            return { delivered: true, targetId: target.actorId };
        }
        // Случай 2: получатель — "виртуальный" НПС Мастера без Актёра.
        // Складываем в личный инбокс Мастера, отдельной веткой на пару (отправитель + этот НПС).
        if (target.npcId) {
            const gmData = this.getActorData("gm-admin");
            const threadId = `npc-${target.npcId}__${from.phone}`;
            let thread = gmData.contacts.find(c => c.id === threadId);
            if (!thread) {
                thread = {
                    id: threadId,
                    name: `${from.name} → ${target.name}`,
                    phone: from.phone,
                    avatar: from.avatar,
                    isNPC: false,
                    note: `Переписка от лица НПС "${target.name}"`,
                    lastMessage: ""
                };
                gmData.contacts.push(thread);
            }
            if (!gmData.messages[threadId]) {
                gmData.messages[threadId] = [];
            }
            const now = new Date();
            const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const previewText = location ? `📍 [Геопозиция] ${text.trim()}` : text.trim();
            gmData.messages[threadId].push({
                id: `msg-${Date.now()}`,
                senderId: from.phone,
                senderName: from.name,
                text: text.trim(),
                timestamp: timeStr,
                isIncoming: true,
                location
            });
            thread.lastMessage = previewText;
            if (location)
                thread.lastLocation = location;
            await this.saveActorData("gm-admin", gmData);
            return { delivered: true, targetId: "gm-admin" };
        }
        return { delivered: false };
    }
    /** Получить данные смартфона прямо из флагов Актера (или из флага ГМа для режима "gm-admin") */
    static getActorData(actorId) {
        // Режим "Панель Мастера" без выбранного токена — своё отдельное хранилище во флаге пользователя
        if (actorId === "gm-admin") {
            const user = game.user;
            const flagsData = user?.getFlag(this.MODULE_ID, this.GM_ADMIN_FLAG_KEY);
            return flagsData ? foundry.utils.deepClone(flagsData) : this.emptyData;
        }
        const actor = this.getActorInstance(actorId);
        if (!actor)
            return this.emptyData;
        const flagsData = actor.getFlag(this.MODULE_ID, this.FLAG_KEY);
        return flagsData ? foundry.utils.deepClone(flagsData) : this.defaultData;
    }
    /** Сохранить данные смартфона в флаг Актера (или в флаг ГМа для режима "gm-admin") */
    static async saveActorData(actorId, data) {
        if (actorId === "gm-admin") {
            const user = game.user;
            if (!user) {
                console.error("Phone Module | Не удалось сохранить данные Панели Мастера: нет активного пользователя");
                return;
            }
            await user.setFlag(this.MODULE_ID, this.GM_ADMIN_FLAG_KEY, data);
            return;
        }
        const actor = this.getActorInstance(actorId);
        if (!actor) {
            console.error(`Phone Module | Актер не найден для сохранения ID: ${actorId}`);
            return;
        }
        // Если у пользователя нет прав на прямое редактирование — отправляем сокет ГМу
        if (!actor.isOwner && !game.user?.isGM) {
            game.socket.emit(`module.${this.MODULE_ID}`, {
                type: "UPDATE_PHONE_DATA",
                payload: { targetActorId: actor.id, data }
            });
            return;
        }
        await actor.setFlag(this.MODULE_ID, this.FLAG_KEY, data);
    }
    /** Отправить сообщение от текущего актера конкретному контакту */
    static async sendMessage(ownerActorId, contactId, text, isIncoming = false, location) {
        const actorData = this.getActorData(ownerActorId);
        if (!actorData.messages[contactId]) {
            actorData.messages[contactId] = [];
        }
        const now = new Date();
        const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const newMsg = {
            id: `msg-${Date.now()}`,
            senderId: isIncoming ? contactId : ownerActorId,
            senderName: isIncoming ? "Собеседник" : "Вы",
            text: text.trim(),
            timestamp: timeStr,
            isIncoming,
            location
        };
        actorData.messages[contactId].push(newMsg);
        const contact = actorData.contacts.find(c => c.id === contactId);
        if (contact) {
            contact.lastMessage = location ? `📍 [Геопозиция] ${text.trim()}` : text.trim();
            if (location) {
                contact.lastLocation = location;
            }
        }
        await this.saveActorData(ownerActorId, actorData);
    }
    /** Удобный метод для делиться геопозицией */
    static async shareLocation(ownerActorId, contactId, location, caption = "Моя геопозиция") {
        await this.sendMessage(ownerActorId, contactId, caption, false, location);
    }
    /** Отправить сообщение от GM (NPC) конкретному игроку/актеру */
    static async sendNPCMessage(targetActorId, senderId, senderName, text, avatar = "icons/svg/mystery-man.svg", senderPhone, location) {
        const targetActor = this.getActorInstance(targetActorId);
        const senderActor = this.getActorInstance(senderId);
        if (senderActor && senderActor.hasPlayerOwner) {
            ui.notifications?.warn("Нельзя отправлять сообщения от лица персонажей других игроков!");
            return;
        }
        const actorData = this.getActorData(targetActorId);
        let contact = actorData.contacts.find(c => c.id === senderId || (senderPhone && c.phone === senderPhone));
        const previewText = location ? `📍 [Геопозиция] ${text.trim()}` : text.trim();
        if (!contact) {
            contact = {
                id: senderId,
                name: senderName,
                phone: senderPhone || `555-${Math.floor(1000 + Math.random() * 9000)}`,
                avatar: avatar,
                isNPC: true,
                lastMessage: previewText,
                lastLocation: location
            };
            actorData.contacts.push(contact);
        }
        else {
            contact.lastMessage = previewText;
            if (location)
                contact.lastLocation = location;
        }
        if (!actorData.messages[contact.id]) {
            actorData.messages[contact.id] = [];
        }
        const now = new Date();
        const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        actorData.messages[contact.id].push({
            id: `msg-${Date.now()}`,
            senderId: senderId,
            senderName: senderName,
            text: text.trim(),
            timestamp: timeStr,
            isIncoming: true,
            location
        });
        await this.saveActorData(targetActorId, actorData);
        ui.notifications?.info(`📱 [SMS] Сообщение отправлено для ${targetActor?.name || targetActorId}`);
    }
    /** Добавить новый контакт вручную */
    static async addContact(ownerActorId, name, avatar = "icons/svg/mystery-man.svg", phone, isNPC = false, note) {
        if (!ownerActorId) {
            ui.notifications?.warn("Не удалось определить владельца телефона!");
            return;
        }
        const actorData = this.getActorData(ownerActorId);
        const existing = actorData.contacts.find(c => c.name.toLowerCase() === name.trim().toLowerCase());
        if (existing) {
            ui.notifications?.warn("Контакт с таким именем уже существует!");
            return;
        }
        const generatedPhone = phone && phone.trim()
            ? phone.trim()
            : `555-${Math.floor(1000 + Math.random() * 9000)}`;
        actorData.contacts.push({
            id: `contact-${Date.now()}`,
            name: name.trim(),
            avatar: avatar.trim() || "icons/svg/mystery-man.svg",
            phone: generatedPhone,
            isNPC: isNPC,
            note: note ? note.trim() : "",
            lastMessage: ""
        });
        await this.saveActorData(ownerActorId, actorData);
        ui.notifications?.info(`📇 Контакт "${name}" сохранён!`);
    }
    /** Удалить контакт и переписку */
    static async removeContact(ownerActorId, contactId) {
        const actorData = this.getActorData(ownerActorId);
        const contact = actorData.contacts.find(c => c.id === contactId);
        const contactName = contact ? contact.name : "Контакт";
        actorData.contacts = actorData.contacts.filter(c => c.id !== contactId);
        if (actorData.messages && actorData.messages[contactId]) {
            delete actorData.messages[contactId];
        }
        await this.saveActorData(ownerActorId, actorData);
        ui.notifications?.info(`🗑️ Контакт "${contactName}" удалён.`);
    }
    /** Собирает список всех уникальных NPC из всех доступных актеров мира */
    static getGlobalNPCList() {
        const gm = game.users?.find((u) => u.isGM);
        return gm?.getFlag(this.MODULE_ID, "globalNPCs") || [];
    }
    /** Зарегистрировать нового NPC в базе Мастера */
    static async registerNPC(name, avatar, phone) {
        const gm = game.users?.find((u) => u.isGM);
        if (!gm)
            return;
        const npcs = this.getGlobalNPCList();
        npcs.push({
            id: `npc-${Date.now()}`,
            name: name,
            avatar: avatar,
            phone: phone || `555-${Math.floor(1000 + Math.random() * 9000)}`,
            isNPC: true
        });
        await gm.setFlag(this.MODULE_ID, "globalNPCs", npcs);
    }
}
// Инициализация обработчика Сокетов
Hooks.once("ready", () => {
    game.socket.on(`module.${ChatStore.MODULE_ID}`, async (message) => {
        if (!game.user?.isGM)
            return;
        if (message.type === "UPDATE_PHONE_DATA") {
            const { targetActorId, data } = message.payload;
            const targetActor = ChatStore.getActorInstance(targetActorId);
            if (targetActor) {
                await targetActor.setFlag(ChatStore.MODULE_ID, ChatStore.FLAG_KEY, data);
            }
        }
    });
});
