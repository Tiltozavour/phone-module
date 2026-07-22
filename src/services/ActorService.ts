import { ChatStore } from "./ChatStore";

export interface PhoneOwner {
    actorId: string;
    name: string;
    avatar: string;
    isGM: boolean;
    phone: string;
}

export class ActorService {
    private static selectedByGM: PhoneOwner | null = null;

    /** Получить текущий выбранный шрифт */
    public static getFont(): string {
        try {
            const font = (game as any).user?.getFlag("phone-module", "globalFont");
            return font || "system-ui, sans-serif";
        } catch (e) {
            return "system-ui, sans-serif";
        }
    }

    /** Установить новый шрифт и сохранить его */
    public static async setFont(fontCss: string): Promise<void> {
        try {
            const user = (game as any).user;
            if (user) {
                await user.setFlag("phone-module", "globalFont", fontCss);
            }

            const phoneEl = document.querySelector('.phone-wrapper') as HTMLElement;
            if (phoneEl) {
                phoneEl.style.setProperty('--phone-font', fontCss);
            }
        } catch (e) {
            console.error("Phone Module | Ошибка при сохранении шрифта:", e);
        }
    }

    /** Установить выбранного ГМом персонажа для просмотра */
    public static setGMSelectedActor(actorId: string | null): void {
        if (!actorId || actorId === "gm-admin") {
            this.selectedByGM = null;
            return;
        }

        const actor = (game as any).actors?.get(actorId);
        if (actor) {
            this.selectedByGM = {
                actorId: actor.id,
                name: actor.name,
                avatar: actor.img || "icons/svg/mystery-man.svg",
                isGM: true,
                phone: this.getPhoneNumber(actor)
            };
        }
    }

    /** Получить текущего выбранного ГМом персонажа (если есть) */
    public static getGMSelectedActorId(): string {
        return this.selectedByGM?.actorId || "";
    }

    /** Получить текущего владельца открываемого смартфона */
    public static getCurrentOwner(): PhoneOwner | null {
        const user = (game as any).user;
        const isGM = user?.isGM || false;

        // 1. Приоритет №1 для ГМа: Ручной выбор в Настройках
        if (isGM && this.selectedByGM) {
            return this.selectedByGM;
        }

        // 2. Если ручного выбора нет, но выделен токен на карте
        const controlledToken = (canvas as any)?.tokens?.controlled?.[0];
        if (controlledToken && controlledToken.actor) {
            const actor = controlledToken.actor;
            return {
                actorId: actor.id,
                name: actor.name,
                avatar: actor.img || "icons/svg/mystery-man.svg",
                isGM,
                phone: this.getPhoneNumber(actor)
            };
        }

        // 3. Назначенный персонаж игрока
        if (user?.character) {
            const actor = user.character;
            return {
                actorId: actor.id,
                name: actor.name,
                avatar: actor.img || "icons/svg/mystery-man.svg",
                isGM,
                phone: this.getPhoneNumber(actor)
            };
        }

        // 4. Если это Мастер и ничего не выбрано — возвращаем фейкового владельца
        if (isGM) {
            return {
                actorId: "gm-admin",
                name: "Режим Мастера (GM)",
                avatar: "icons/svg/crown.svg",
                isGM: true,
                phone: "+1 (0-0-0) 0000-000"
            };
        }

        return null;
    }

    /** Список всех персонажей игроков (исключая системных NPC) */
    public static getPlayerActors(): Array<{ id: string; name: string }> {
        const actors = (game as any).actors?.contents || [];
        return actors
            .filter((a: any) => a.hasPlayerOwner && !a.isToken)
            .map((a: any) => ({ id: a.id, name: a.name }));
    }

    /** Получить список всех доступных шрифтов из реестра Foundry */
    public static getAvailableFonts(): Array<{ name: string; font: string }> {
        const configFonts = (CONFIG as any)?.fontDefinitions || {};
        const fontList: Array<{ name: string; font: string }> = [];

        for (const fontName of Object.keys(configFonts)) {
            fontList.push({
                name: fontName,
                font: fontName
            });
        }

        if (fontList.length === 0) {
            fontList.push(
                { name: "System Default", font: "system-ui, sans-serif" },
                { name: "Courier New", font: "Courier New, monospace" }
            );
        }

        return fontList;
    }

    /** Получить список актеров/токенов с текущей сцены для импорта */
    public static getSceneActors(currentOwnerId: string): Array<{ id: string; name: string; avatar: string; phone: string }> {
        const scene = (canvas as any)?.scene;
        if (!scene) return [];

        const tokens = (canvas as any)?.tokens?.placeables || [];
        const uniqueActorsMap = new Map<string, { id: string; name: string; avatar: string; phone: string }>();

        for (const token of tokens) {
            const actor = token.actor;
            if (actor && actor.id !== currentOwnerId) {
                if (!uniqueActorsMap.has(actor.id)) {
                    uniqueActorsMap.set(actor.id, {
                        id: actor.id,
                        name: actor.name,
                        avatar: actor.img || "icons/svg/mystery-man.svg",
                        phone: this.getPhoneNumber(actor)
                    });
                }
            }
        }

        return Array.from(uniqueActorsMap.values());
    }

    /** Генерирует случайный номер по шаблону: +1 (x-x-x) xxxx-xxx */
    private static generateFormattedPhone(): string {
        const rand = () => Math.floor(Math.random() * 10);
        return `+1 (${rand()}-${rand()}-${rand()}) ${rand()}${rand()}${rand()}${rand()}-${rand()}${rand()}${rand()}`;
    }

    /** Получает или генерирует уникальный номер телефона для актера */
    public static getPhoneNumber(actor: any): string {
        if (!actor) return "+1 (0-0-0) 0000-000";

        // Защита для режимов без реального Актера
        if (actor.id === "gm-admin" || typeof actor.getFlag !== "function") {
            return "+1 (0-0-0) 0000-000";
        }

        let phone = actor.getFlag("phone-module", "phoneNumber") as string;
        
        if (!phone) {
            phone = this.generateFormattedPhone();
            
            // Записываем флаг только если есть права на редактирование Документа
            const canEdit = actor.isOwner || (game as any).user?.isGM;
            if (canEdit) {
                actor.setFlag("phone-module", "phoneNumber", phone).catch((err: any) => {
                    console.error(`Phone Module | Не удалось сохранить номер для ${actor.name}:`, err);
                });
            }
        }
        
        return phone;
    }

    /** Поиск Актера в Foundry по его номеру телефона (включая токены на сцене) */
    public static findActorByPhone(phone: string): any | undefined {
        if (!phone) return undefined;

        // 1. Ищем среди базовых актеров в боковой панели (game.actors)
        const globalActor = (game as any).actors?.contents.find((a: any) => {
            return typeof a.getFlag === "function" && a.getFlag("phone-module", "phoneNumber") === phone;
        });

        if (globalActor) return globalActor;

        // 2. Если не нашли, ищем среди токенов на текущей сцене
        const tokens = (canvas as any)?.tokens?.placeables || [];
        for (const token of tokens) {
            const tokenActor = token.actor;
            if (tokenActor && typeof tokenActor.getFlag === "function") {
                const tokenPhone = tokenActor.getFlag("phone-module", "phoneNumber");
                if (tokenPhone === phone) {
                    return tokenActor;
                }
            }
        }

        return undefined;
    }
}