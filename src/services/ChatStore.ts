export interface Message {
    id: string;
    senderId: string;
    senderName: string;
    text: string;
    timestamp: string;
    isIncoming: boolean;
}

export interface Contact {
    id: string;
    name: string;
    avatar: string;
    phone?: string;
    note?: string;
    lastMessage?: string;
}

export interface ActorPhoneData {
    contacts: Contact[];
    messages: Record<string, Message[]>; // Key: contactId
}


export class ChatStore {
    public static SETTING_KEY = "chat-history-v2";

    public static registerSettings(): void {
        (game as any).settings.register("phone-module", this.SETTING_KEY, {
            name: "Phone Data Store",
            scope: "world",
            config: false,
            type: Object,
            default: {} // Формат: { [actorId]: { contacts: [...], messages: {...} } }
        });
    }

    /** Получить данные смартфона для конкретного персонажа */
    public static getActorData(actorId: string): ActorPhoneData {
        const allData = (game as any).settings.get("phone-module", this.SETTING_KEY) || {};
        
        if (!allData[actorId]) {
            // Тестовые данные по умолчанию для нового персонажа
            return {
                contacts: [
                    {
                        id: "jack-toreador",
                        name: "Джек (Тореадор)",
                        avatar: "icons/svg/mystery-man.svg",
                        lastMessage: "Жду тебя возле Клуб Жаннет."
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
                        }
                    ]
                }
            };
        }

        return allData[actorId];
    }

    /** Отправить сообщение от текущего актера конкретному контакту */
    public static async sendMessage(
        ownerActorId: string, 
        contactId: string, 
        text: string, 
        isIncoming: boolean = false
    ): Promise<void> {
        const allData = structuredClone((game as any).settings.get("phone-module", this.SETTING_KEY) || {});

        if (!allData[ownerActorId]) {
            allData[ownerActorId] = this.getActorData(ownerActorId);
        }

        const actorData: ActorPhoneData = allData[ownerActorId];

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
            isIncoming
        };

        actorData.messages[contactId].push(newMsg);

        // Обновляем последнее сообщение в контакте
        const contact = actorData.contacts.find(c => c.id === contactId);
        if (contact) {
            contact.lastMessage = text.trim();
        }

        await (game as any).settings.set("phone-module", this.SETTING_KEY, allData);
    }

    /**
     * Отправить сообщение от GM (НПС) конкретному игроку/актеру
     */
    public static async sendNPCMessage(
        targetActorId: string,
        senderId: string,
        senderName: string,
        text: string,
        avatar: string = "icons/svg/mystery-man.svg"
    ): Promise<void> {
        // Проверка безопасности: нельзя отправлять от имени других игроков
        const targetActor = (game as any).actors?.get(targetActorId);
        const senderActor = (game as any).actors?.get(senderId);

        if (senderActor && senderActor.hasPlayerOwner) {
            ui.notifications?.warn("Нельзя отправлять сообщения от лица персонажей других игроков!");
            return;
        }

        const allData = structuredClone((game as any).settings.get("phone-module", this.SETTING_KEY) || {});

        if (!allData[targetActorId]) {
            allData[targetActorId] = this.getActorData(targetActorId);
        }

        const actorData: ActorPhoneData = allData[targetActorId];

        // 1. Проверяем, есть ли такой контакт у игрока, если нет — создаем
        let contact = actorData.contacts.find(c => c.id === senderId);
        if (!contact) {
            contact = {
                id: senderId,
                name: senderName,
                avatar: avatar,
                lastMessage: text
            };
            actorData.contacts.push(contact);
        } else {
            contact.lastMessage = text;
        }

        // 2. Добавляем входящее сообщение в чат
        if (!actorData.messages[senderId]) {
            actorData.messages[senderId] = [];
        }

        const now = new Date();
        const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        actorData.messages[senderId].push({
            id: `msg-${Date.now()}`,
            senderId: senderId,
            senderName: senderName,
            text: text.trim(),
            timestamp: timeStr,
            isIncoming: true
        });

        await (game as any).settings.set("phone-module", this.SETTING_KEY, allData);

        // Уведомление в интерфейсе Foundry
        ui.notifications?.info(`📱 [SMS] Сообщение отправлено для ${targetActor?.name || targetActorId}`);
    }

    /**
     * Добавить новый контакт вручную персонажу
     */
   /**
     * Добавить новый контакт вручную персонажу
     */
    public static async addContact(
        ownerActorId: string, 
        name: string, 
        avatar: string = "icons/svg/mystery-man.svg",
        phone?: string,
        note?: string
    ): Promise<void> {
        const allData = structuredClone((game as any).settings.get("phone-module", this.SETTING_KEY) || {});

        if (!allData[ownerActorId]) {
            allData[ownerActorId] = this.getActorData(ownerActorId);
        }

        const actorData: ActorPhoneData = allData[ownerActorId];

        // Генерируем уникальный ID
        const contactId = `contact-${Date.now()}`;

        // Проверяем на дубликаты
        const existing = actorData.contacts.find(c => c.name.toLowerCase() === name.toLowerCase());
        if (existing) {
            ui.notifications?.warn("Контакт с таким именем уже существует!");
            return;
        }

        // Автогенерация случайного номера вида 555-0192, если не указан
        const generatedPhone = phone && phone.trim() 
            ? phone.trim() 
            : `555-${Math.floor(1000 + Math.random() * 9000)}`;

        actorData.contacts.push({
            id: contactId,
            name: name.trim(),
            avatar: avatar.trim() || "icons/svg/mystery-man.svg",
            phone: generatedPhone,
            note: note ? note.trim() : "",
            lastMessage: ""
        });

        await (game as any).settings.set("phone-module", this.SETTING_KEY, allData);
        ui.notifications?.info(`📇 Контакт "${name}" сохранён!`);
    }

    /**
     * Удалить контакт и переписку с ним
     */
    public static async removeContact(ownerActorId: string, contactId: string): Promise<void> {
        const allData = structuredClone((game as any).settings.get("phone-module", this.SETTING_KEY) || {});
        if (!allData[ownerActorId]) return;

        const actorData: ActorPhoneData = allData[ownerActorId];

        // Находим контакт для уведомления
        const contact = actorData.contacts.find(c => c.id === contactId);
        const contactName = contact ? contact.name : "Контакт";

        // Удаляем из списка контактов
        actorData.contacts = actorData.contacts.filter(c => c.id !== contactId);

        // По желанию: очищаем сообщения с этим контактом
        if (actorData.messages && actorData.messages[contactId]) {
            delete actorData.messages[contactId];
        }

        await (game as any).settings.set("phone-module", this.SETTING_KEY, allData);
        ui.notifications?.info(`🗑️ Контакт "${contactName}" удалён.`);
    }

}

Hooks.once("init", () => {
    // Регистрируем настройки модуля при старте
    ChatStore.registerSettings();
});



