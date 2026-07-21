import { PhoneApp } from "./applications/PhoneApp";

let phone: PhoneApp;

Hooks.once("ready", () => {
    console.log("[phone-module] Ready");
    phone = new PhoneApp();
    (window as unknown as Record<string, unknown>).phone = phone;
});