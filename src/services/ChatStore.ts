export interface LocationData {
    latitude: number;
    longitude: number;
    label?: string;      // Например: "Клуб Жаннет", "Кладбище Мон-Руаяль"
    address?: string;
}

export interface Message {
    id: string;
    senderId: string;
    senderName: string;
    text: string;
    timestamp: string;
    isIncoming: boolean;
    location?: LocationData; // Геопозиция, если прикреплена к сообщению
}

export interface Contact {
    id: string;          // Уникальный ID контакта
    name: string;        // Имя контакта
    phone: string;       // Уникальный номер телефона (например: "555-0192")
    avatar: string;      // Ссылка на аватарку
    isNPC?: boolean;     // Флаг: NPC это или игрок
    note?: string;       // Заметка к контакту
    lastMessage?: string;// Последнее сообщение для превью
    actorId?: string;    // ID актера в Foundry
    lastLocation?: LocationData; // Последнее известное гео контакта
    unreadCount?: number; // Сколько непрочитанных сообщений в этом чате
}

export interface ActorPhoneData {
    contacts: Contact[];
    messages: Record<string, Message[]>; // Key: contactId
}

/** Единый "паспорт" любого отправителя/получателя — привязан к номеру, а не к имени актёра */
export interface Identity {
    phone: string;
    name: string;
    avatar: string;
    actorId?: string;   // есть, если за номером стоит настоящий Актёр Foundry
    npcId?: string;     // есть, если за номером стоит "виртуальный" НПС Мастера без актёра
}

/**
 * Сигнал звонка. ВАЖНО: каждый сигнал пишется на СВОЙ СОБСТВЕННЫЙ актёр того, кто его
 * посылает (звонящий пишет "incoming" себе, отвечающий пишет "response" себе и т.д.) —
 * благодаря этому для сигналов звонков никогда не нужны чужие права на запись, а другие
 * клиенты просто слушают изменения ЛЮБОГО актёра через стандартный хук Foundry (тот же
 * механизм, что уже надёжно работает для сообщений) и сверяют, относится ли сигнал к ним,
 * по callId и полям адресата — а не пытаются писать друг другу напрямую через сокет
 * (тот, как выяснилось, у части пользователей вообще не долетает до других клиентов).
 */
export interface CallSignal {
    callId: string;
    type: 'incoming' | 'response' | 'end';
    timestamp: number;
    callerName?: string;
    callerAvatar?: string;
    targetActorId?: string | null; // для 'incoming': кому реально звонят (настоящий актёр)
    isNpcTarget?: boolean;          // для 'incoming': звонок безактёрному НПС (адресован ГМу)
    npcContextName?: string;        // для 'incoming' + isNpcTarget: имя этого НПС
    accepted?: boolean;             // для 'response'
}

export class ChatStore {
    public static readonly MODULE_ID = "phone-module";
    public static readonly FLAG_KEY = "phoneData";

    /** Ключ флага для отдельного, не привязанного к актёру хранилища ГМа (режим "gm-admin") */
    public static readonly GM_ADMIN_FLAG_KEY = "gmAdminPhoneData";

    /** Генерирует номер в том же формате, что и у настоящих актёров: +1 (x-x-x) xxxx-xxx */
    private static generateFormattedPhone(): string {
        const rand = () => Math.floor(Math.random() * 10);
        return `+1 (${rand()}-${rand()}-${rand()}) ${rand()}${rand()}${rand()}${rand()}-${rand()}${rand()}${rand()}`;
    }

    /**
     * Приводит номер телефона к "голым цифрам" для сравнения — так "+1 (2-3-4) 5678-901"
     * и "12345678901" считаются одним и тем же номером. Без этого игрок, введший номер
     * вручную не в том формате, что был показан, просто не найдётся при доставке.
     */
    public static normalizePhone(phone: string | undefined | null): string {
        return (phone || "").replace(/\D/g, "");
    }

    /**
     * Приводит вручную введённый номер к единому виду "+1 (x-x-x) xxxx-xxx", если это похоже
     * на американский номер (10 цифр, или 11 с кодом страны "1"). Если формат не распознан
     * (например, явно нестандартный/международный номер) — возвращает как есть, без изменений.
     */
    public static formatPhoneDisplay(raw: string): string {
        let digits = this.normalizePhone(raw);
        if (digits.length === 10) digits = "1" + digits;
        if (digits.length !== 11) return raw.trim();

        const cc = digits[0];
        const a = digits[1], b = digits[2], c = digits[3];
        const rest = digits.slice(4);
        return `+${cc} (${a}-${b}-${c}) ${rest.slice(0, 4)}-${rest.slice(4)}`;
    }

    /** Данные по умолчанию для новых актеров */
    private static get defaultData(): ActorPhoneData {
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
    private static get emptyData(): ActorPhoneData {
        return { contacts: [], messages: {} };
    }

    /** Универсальный поиск Актера (работает с вкладкой Actors и токенами на сцене) */
    public static getActorInstance(actorId: string): any | null {
        if (!actorId || actorId === "gm-admin") return null;

        // 1. Ищем в глобальном списке актеров
        let actor = (game as any).actors?.get(actorId);

        // 2. Если не нашли, ищем среди токенов на активной сцене
        if (!actor && (canvas as any)?.tokens) {
            const tokens = (canvas as any).tokens.placeables || [];
            const token = tokens.find((t: any) => t.actor?.id === actorId || t.id === actorId);
            if (token) actor = token.actor;
        }

        return actor || null;
    }

    /** Внутренний поиск настоящего Актёра по флагу с номером телефона */
    private static findActorByPhoneNumber(phone: string): any | undefined {
        const target = this.normalizePhone(phone);
        const globalActor = (game as any).actors?.contents.find((a: any) =>
            typeof a.getFlag === "function" && this.normalizePhone(a.getFlag(this.MODULE_ID, "phoneNumber")) === target
        );
        if (globalActor) return globalActor;

        const tokens = (canvas as any)?.tokens?.placeables || [];
        for (const token of tokens) {
            const tokenActor = token.actor;
            if (tokenActor && typeof tokenActor.getFlag === "function" && this.normalizePhone(tokenActor.getFlag(this.MODULE_ID, "phoneNumber")) === target) {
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
    public static resolveIdentityByPhone(phone: string): Identity | null {
        if (!phone) return null;

        const target = this.normalizePhone(phone);
        const npc = this.getGlobalNPCList().find((n: any) => this.normalizePhone(n.phone) === target);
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
    public static async deliverMessage(
        from: Identity,
        toPhone: string,
        text: string,
        location?: LocationData
    ): Promise<{ delivered: boolean; targetId?: string }> {
        const target = this.resolveIdentityByPhone(toPhone);
        if (!target) {
            return { delivered: false };
        }

        // Случай 1: получатель — настоящий Актёр (игрок или НПС-документ)
        if (target.actorId) {
            const targetData = this.getActorData(target.actorId);
            let inboxContact = targetData.contacts.find(c => this.normalizePhone(c.phone) === this.normalizePhone(from.phone));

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
            if (location) inboxContact.lastLocation = location;
            inboxContact.unreadCount = (inboxContact.unreadCount || 0) + 1;

            await this.saveActorData(target.actorId, targetData);
            return { delivered: true, targetId: target.actorId };
        }

        // Случай 2: получатель — "виртуальный" НПС Мастера без Актёра.
        // Тут НЕ нужно никуда ничего "доставлять" — сообщение уже надёжно лежит
        // в собственных данных игрока (это его локальная переписка с этим контактом,
        // она сохранилась, когда игрок писал — он ведь владелец своего актёра).
        // Мастер видит все такие переписки через отдельный экран "Ответы НПС",
        // который сам собирает их у всех игроков (для этого Мастеру не нужно
        // никаких особых прав — он и так может читать любого актёра).
        // Тут только отправляем всплывающее уведомление, если Мастер сейчас онлайн.
        if (target.npcId) {
            (game as any).socket.emit(`module.${this.MODULE_ID}`, {
                type: "NPC_INBOX_NOTIFY",
                payload: { npcName: target.name, playerName: from.name, text }
            });
            return { delivered: true };
        }

        return { delivered: false };
    }

    /** Получить данные смартфона прямо из флагов Актера (или из флага ГМа для режима "gm-admin") */
    public static getActorData(actorId: string): ActorPhoneData {
        // Режим "Панель Мастера" без выбранного токена — своё отдельное хранилище во флаге
        // пользователя-ГМа. Этот режим используется только самим Мастером, поэтому пересылка
        // тут не нужна — читаем сразу из флага пользователя с ролью ГМа.
        if (actorId === "gm-admin") {
            const gmUser = (game as any).users?.find((u: any) => u.isGM);
            const flagsData = gmUser?.getFlag(this.MODULE_ID, this.GM_ADMIN_FLAG_KEY) as ActorPhoneData | undefined;
            return flagsData ? foundry.utils.deepClone(flagsData) : this.emptyData;
        }

        const actor = this.getActorInstance(actorId);
        if (!actor) return this.emptyData;

        const flagsData = actor.getFlag(this.MODULE_ID, this.FLAG_KEY) as ActorPhoneData | undefined;
        return flagsData ? foundry.utils.deepClone(flagsData) : this.defaultData;
    }

    /** Сохранить данные смартфона в флаг Актера (или в флаг ГМа для режима "gm-admin") */
    public static async saveActorData(actorId: string, data: ActorPhoneData): Promise<void> {
        if (actorId === "gm-admin") {
            // Этот режим существует только для самого Мастера — пишем прямо в его флаг
            const user = (game as any).user;
            if (user?.isGM) {
                await user.setFlag(this.MODULE_ID, this.GM_ADMIN_FLAG_KEY, data);
            }
            return;
        }

        const actor = this.getActorInstance(actorId);
        if (!actor) {
            console.error(`Phone Module | Актер не найден для сохранения ID: ${actorId}`);
            return;
        }

        // Если у пользователя нет прав на прямое редактирование — отправляем сокет ГМу
        if (!actor.isOwner && !(game as any).user?.isGM) {
            (game as any).socket.emit(`module.${this.MODULE_ID}`, {
                type: "UPDATE_PHONE_DATA",
                payload: { targetActorId: actor.id, data }
            });
            return;
        }

        await actor.setFlag(this.MODULE_ID, this.FLAG_KEY, data);
    }

    /**
     * Отправить сигнал звонка. Пишем ВСЕГДА в свой собственный флаг (ownerActorId — это
     * актёр/режим ТЕКУЩЕГО пользователя), поэтому чужие права на запись никогда не нужны.
     * Другие клиенты реагируют через хук updateActor/updateUser — тот же надёжный механизм,
     * что уже используется для доставки сообщений (в отличие от кастомного сокет-канала,
     * который, как выяснилось, не у всех доходит до других клиентов).
     */
    public static async sendCallSignal(ownerActorId: string, signal: CallSignal): Promise<void> {
        if (ownerActorId === "gm-admin") {
            const user = (game as any).user;
            if (user?.isGM) {
                await user.setFlag(this.MODULE_ID, "callSignal", signal);
            }
            return;
        }

        const actor = this.getActorInstance(ownerActorId);
        if (!actor) return;

        // Это всегда СВОЙ собственный актёр текущего пользователя, поэтому прав на запись
        // достаточно практически всегда — но на всякий случай, если вдруг нет (например,
        // очень нестандартная настройка), тихо пробуем через обычный setFlag и не мучаемся
        // с пересылкой ради простого сигнального флага.
        await actor.setFlag(this.MODULE_ID, "callSignal", signal);
    }


    /** Отправить сообщение от текущего актера конкретному контакту */
    public static async sendMessage(
        ownerActorId: string, 
        contactId: string, 
        text: string, 
        isIncoming: boolean = false,
        location?: LocationData
    ): Promise<void> {
        const actorData = this.getActorData(ownerActorId);

        if (!actorData.messages[contactId]) {
            actorData.messages[contactId] = [];
        }

        const now = new Date();
        const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        const newMsg: Message = {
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
    public static async shareLocation(
        ownerActorId: string,
        contactId: string,
        location: LocationData,
        caption: string = "Моя геопозиция"
    ): Promise<void> {
        await this.sendMessage(ownerActorId, contactId, caption, false, location);
    }

    /** Отправить сообщение от GM (NPC) конкретному игроку/актеру */
    public static async sendNPCMessage(
        targetActorId: string,
        senderId: string,
        senderName: string,
        text: string,
        avatar: string = "icons/svg/mystery-man.svg",
        senderPhone?: string,
        location?: LocationData
    ): Promise<void> {
        const targetActor = this.getActorInstance(targetActorId);
        const senderActor = this.getActorInstance(senderId);

        if (senderActor && senderActor.hasPlayerOwner) {
            ui.notifications?.warn("Нельзя отправлять сообщения от лица персонажей других игроков!");
            return;
        }

        const actorData = this.getActorData(targetActorId);

        let contact = actorData.contacts.find(c => c.id === senderId || (senderPhone && this.normalizePhone(c.phone) === this.normalizePhone(senderPhone)));
        const previewText = location ? `📍 [Геопозиция] ${text.trim()}` : text.trim();

        if (!contact) {
            contact = {
                id: senderId,
                name: senderName,
                phone: senderPhone || this.generateFormattedPhone(),
                avatar: avatar,
                isNPC: true,
                lastMessage: previewText,
                lastLocation: location,
                unreadCount: 1
            };
            actorData.contacts.push(contact);
        } else {
            contact.lastMessage = previewText;
            if (location) contact.lastLocation = location;
            contact.unreadCount = (contact.unreadCount || 0) + 1;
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
    public static async addContact(
        ownerActorId: string, 
        name: string, 
        avatar: string = "icons/svg/mystery-man.svg",
        phone?: string,
        isNPC: boolean = false,
        note?: string
    ): Promise<void> {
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
            : this.generateFormattedPhone();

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
    public static async removeContact(ownerActorId: string, contactId: string): Promise<void> {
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
        const gm = (game as any).users?.find((u: any) => u.isGM);
        return gm?.getFlag(this.MODULE_ID, "globalNPCs") || [];
    }


    /** Зарегистрировать нового NPC в базе Мастера */
    static async registerNPC(name: string, avatar: string, phone?: string) {
        const gm = (game as any).users?.find((u: any) => u.isGM);
        if (!gm) return;
        
        const npcs = this.getGlobalNPCList();
        npcs.push({
            id: `npc-${Date.now()}`,
            name: name,
            avatar: avatar,
            phone: phone || this.generateFormattedPhone(),
            isNPC: true
        });
        
        await gm.setFlag(this.MODULE_ID, "globalNPCs", npcs);
    }
}

// Инициализация обработчика Сокетов
Hooks.once("ready", () => {
    (game as any).socket.on(`module.${ChatStore.MODULE_ID}`, async (message: any) => {
        if (!(game as any).user?.isGM) return;

        if (message.type === "UPDATE_PHONE_DATA") {
            const { targetActorId, data } = message.payload;
            const targetActor = ChatStore.getActorInstance(targetActorId);
            if (targetActor) {
                await targetActor.setFlag(ChatStore.MODULE_ID, ChatStore.FLAG_KEY, data);
            }
        }
    });
});