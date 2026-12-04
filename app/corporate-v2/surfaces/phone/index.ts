/* iPhone surfaces P1 and P2 (Corporate v2 rollout design, section 3).
 * Every surface fills an IPhone's screen and takes its content and its
 * callbacks as props; none carries course wording. */

export { IPhone, StatusBar, PHONE_BASE_W } from "./Device";
export { LockScreen, NotificationCard } from "./LockScreen";
export { Authenticator, type AuthAccount, type AuthRequest } from "./Authenticator";
export { PasskeySheet, SafariPage } from "./Passkey";
export { WhatsAppChat, type WaMessage } from "./WhatsApp";
export { IncomingCall, InCall, LiveCaptions, type Caption } from "./Call";
export { PhoneApp, ContactCard, Dialler, type PhoneTab, type RecentCall, type PhoneContact } from "./PhoneApp";
export { Messages, type SmsThread } from "./Messages";
export { HomeScreen } from "./HomeScreen";
export { AppIcon, Glyph, APP_NAMES } from "./icons";
export { useArrivals } from "./useArrivals";
export * from "./logic";
