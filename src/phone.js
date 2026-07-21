import { PhoneApp } from "./applications/PhoneApp";
let phone;
Hooks.once("ready", () => {
    console.log("[phone-module] Ready");
    phone = new PhoneApp();
    window.phone = phone;
});
