/* What a course is called on the staff console.
 *
 * The production Product rows still carry names from before the courses
 * were renamed: "CyberStart" is Cyber Ops, "CyberStart Pro" is Cyber Pro and
 * "Cyber Heroes Academy" is Cyber Heroes. The database is left alone; the
 * console corrects the name at the moment it is shown, here and only here.
 *
 * Every place /admin shows a product name goes through this, including the
 * course filter on the Individuals list and the colour lookup, so a filter
 * chosen by its displayed name still finds the rows underneath it. A name
 * that is already right, or one this does not know, comes back unchanged. */

const RENAMED: Record<string, string> = {
  cyberstart: "Cyber Ops",
  "cyberstart pro": "Cyber Pro",
  "cyber heroes academy": "Cyber Heroes",
};

/** Lower case, single spaces, no padding: "CyberStart  Pro " matches too. */
function key(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

export function displayCourseName(name: string): string {
  return RENAMED[key(name)] ?? name;
}
