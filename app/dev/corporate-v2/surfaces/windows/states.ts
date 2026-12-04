/* Every state the surfaces review page can show, by id (?s=<id>). */

export const STATES = [
  { id: "call-video", group: "Teams", label: "Incoming video call" },
  { id: "call-voice", group: "Teams", label: "Incoming voice call" },
  { id: "meet-video", group: "Teams", label: "Video call, captions" },
  { id: "meet-people", group: "Teams", label: "Video call, people" },
  { id: "meet-genuine", group: "Teams", label: "Genuine video call" },
  { id: "audio-call", group: "Teams", label: "1:1 audio call" },
  { id: "notetaker", group: "Teams", label: "Note-taker on a client call" },
  { id: "lobby", group: "Teams", label: "Note-taker in the lobby" },
  { id: "toast", group: "Windows", label: "Notification toast" },
  { id: "restart-toast", group: "Windows", label: "Restart toast" },
  { id: "restart-soon", group: "Windows", label: "Restart dialog" },
  { id: "restart-required", group: "Windows", label: "Restart required dialog" },
  { id: "wu-restart", group: "Windows", label: "Windows Update: restart" },
  { id: "wu-paused", group: "Windows", label: "Windows Update: paused" },
  { id: "vpn-on", group: "Windows", label: "VPN connected" },
  { id: "vpn-off", group: "Windows", label: "VPN disconnected" },
  { id: "portal-home", group: "Windows", label: "Company Portal: home" },
  { id: "portal-updates", group: "Windows", label: "Company Portal: updates" },
  { id: "laptop", group: "Windows", label: "The laptop at 14:12" },
] as const;
export type StateId = (typeof STATES)[number]["id"];
