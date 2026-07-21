import { ChatStore } from "./ChatStore";

export interface PhoneOwner {
    actorId: string;
    name: string;
    avatar: string;
    isGM: boolean;
}

export class ActorService {
    private static selectedByGM: PhoneOwner | null = null;
    private static currentFont: string = "system-ui, -apple-system, sans-serif";
    

   /** Получить текущий выбранный шрифт (с безопасной проверкой) */
    public static getFont(): string {
        try {
            const allData = (game as any).settings?.get("phone-module", ChatStore.SETTING_KEY) || {};
            return allData["_globalFont"] || "system-ui, sans-serif";
        } catch (e) {
            // Если настройки еще не зарегистрированы на этапе инициализации
            return "system-ui, sans-serif";
        }
    }

   /** Установить новый шрифт и сохранить его */
    public static async setFont(fontCss: string): Promise<void> {
        try {
            const allData = structuredClone((game as any).settings.get("phone-module", ChatStore.SETTING_KEY) || {});
            allData["_globalFont"] = fontCss;

            await (game as any).settings.set("phone-module", ChatStore.SETTING_KEY, allData);

            // Применяем к интерфейсу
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
                isGM: true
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
        const isGM = user.isGM;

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
                isGM
            };
        }

        // 3. Назначенный персонаж игрока
        if (user.character) {
            const actor = user.character;
            return {
                actorId: actor.id,
                name: actor.name,
                avatar: actor.img || "icons/svg/mystery-man.svg",
                isGM
            };
        }

        // 4. Если это Мастер и ничего не выбрано — режим ГМа по умолчанию
        if (isGM) {
            return {
                actorId: "gm-admin",
                name: "Режим Мастера (GM)",
                avatar: "icons/svg/crown.svg",
                isGM: true
            };
        }

        return null;
    }

    /** Список всех персонажей игроков */
    public static getPlayerActors(): Array<{ id: string; name: string }> {
        const actors = (game as any).actors || [];
        return actors
            .filter((a: any) => a.hasPlayerOwner)
            .map((a: any) => ({ id: a.id, name: a.name }));
    }

    /** Получить список всех доступных шрифтов из реестра Foundry */
    public static getAvailableFonts(): Array<{ name: string; font: string }> {
        const configFonts = (CONFIG as any)?.fontDefinitions || {};
        const fontList: Array<{ name: string; font: string }> = [];

        // Перебираем все шрифты, зарегистрированные в Foundry
        for (const fontName of Object.keys(configFonts)) {
            fontList.push({
                name: fontName,
                font: fontName
            });
        }

        // Если по какой-то причине список пуст, добавим базовые фолбэки
        if (fontList.length === 0) {
            fontList.push(
                { name: "System Default", font: "system-ui, sans-serif" },
                { name: "Courier New", font: "Courier New, monospace" }
            );
        }

        return fontList;
    }

    /** Получить список актеров/токенов с текущей сцены для импорта */
    public static getSceneActors(currentOwnerId: string): Array<{ id: string; name: string; avatar: string }> {
        const scene = (canvas as any)?.scene;
        if (!scene) return [];

        const tokens = (canvas as any)?.tokens?.placeables || [];
        const uniqueActorsMap = new Map<string, { id: string; name: string; avatar: string }>();

        for (const token of tokens) {
            const actor = token.actor;
            if (actor && actor.id !== currentOwnerId) {
                if (!uniqueActorsMap.has(actor.id)) {
                    uniqueActorsMap.set(actor.id, {
                        id: actor.id,
                        name: actor.name,
                        avatar: actor.img || "icons/svg/mystery-man.svg"
                    });
                }
            }
        }

        return Array.from(uniqueActorsMap.values());
    }

    
}