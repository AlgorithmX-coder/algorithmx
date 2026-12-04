/* The review states of the ChatGPT iPhone page, shared by the server page
 * (to read ?state=) and the client gallery. */
export type IosState = "empty" | "plus" | "camera" | "review" | "attached" | "reply";
export const IOS_STATES: { id: IosState; label: string }[] = [
  { id: "empty", label: "Empty" },
  { id: "plus", label: "Plus menu" },
  { id: "camera", label: "Camera" },
  { id: "review", label: "Photo taken" },
  { id: "attached", label: "Photo attached" },
  { id: "reply", label: "With a reply" },
];
