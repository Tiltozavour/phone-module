export class ChatService {
    // Временные тестовые данные для проверки интерфейса
    static contacts = [
        {
            id: "contact-1",
            name: "Джек (Тореадор)",
            avatar: "icons/svg/mystery-man.svg",
            lastMessage: "Встретимся возле убежища в 23:00.",
            unreadCount: 1,
            messages: [
                { id: "m1", sender: "Джек", text: "Привет! Всё готов к встрече?", timestamp: "22:15", isIncoming: true },
                { id: "m2", sender: "Вы", text: "Да, скоро буду.", timestamp: "22:18", isIncoming: false },
                { id: "m3", sender: "Джек", text: "Встретимся возле убежища в 23:00.", timestamp: "22:20", isIncoming: true }
            ]
        },
        {
            id: "contact-2",
            name: "Аноним",
            avatar: "icons/svg/skull.svg",
            lastMessage: "У тебя проблемы с Князем.",
            unreadCount: 0,
            messages: [
                { id: "m4", sender: "Аноним", text: "У тебя проблемы с Князем.", timestamp: "19:00", isIncoming: true }
            ]
        }
    ];
    static getContacts() {
        return this.contacts;
    }
    static getContactById(id) {
        return this.contacts.find(c => c.id === id);
    }
    static sendMessage(contactId, text) {
        const contact = this.getContactById(contactId);
        if (!contact || !text.trim())
            return null;
        const newMessage = {
            id: `msg-${Date.now()}`,
            sender: "Вы",
            text: text.trim(),
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            isIncoming: false
        };
        contact.messages.push(newMessage);
        contact.lastMessage = newMessage.text;
        return newMessage;
    }
}
