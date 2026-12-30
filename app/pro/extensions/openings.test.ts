import { describe, expect, it } from "vitest";
import { EXTENSIONS } from "./index";
import { markWrite } from "./marking";
import { withOpeningRules } from "./openingRules";
import type { ExtensionManifest, WriteTask } from "./types";

/* The last task's checklist, held to plain English. The task asks for an
 * opening a manager could read, so each point must be ticked when it is made
 * in ordinary words, and left as "worth adding" when it is not made at all. */

const write = (n: number) => {
  const e = EXTENSIONS.get(n)!;
  return e.tasks.find((t) => t.id === e.deliverable.opening) as WriteTask;
};
const checks = (n: number, text: string) => markWrite(write(n), { text, compared: true }).checks;

/* The testers' own sentences from UAT sheet 14, or their words put back into one. */
describe("the testers' own wording (UAT sheet 14)", () => {
  it("Module 7: a phone call before any change of bank details", () => {
    expect(checks(7, "No bank details change until someone phones the supplier on the number in our file.").next).toBe(true);
  });
  it("Module 16: attachments that can no longer start programs", () => {
    expect(checks(16, "Attachments from outside will not be able to start programs from now on.").change).toBe(true);
  });
  it("Module 18: a text that never names the strong password does not tick it", () => {
    const text = "This morning the counter found 4 failed sign-ins, all on the admin account. The password checker showed that only one of the six passwords we tried was strong and the rest were weak or medium.";
    expect(checks(18, text)).toEqual({ count: true, admin: true, strong: false });
    expect(checks(18, text.replace("only one of the six passwords we tried", "only Crusty-Loaf-Oven-7")).strong).toBe(true);
  });
  it("Module 19: copies every few minutes and a second machine ready to go", () => {
    expect(checks(19, "The main fix is to save copies every few minutes and keep a second machine ready to go.").fix).toBe(true);
    expect(checks(19, "We should save copies every few minutes.").fix).toBe(true);
    expect(checks(19, "We should keep a second machine ready to go.").fix).toBe(true);
  });
  it("Module 21: three real pieces, in plain words", () => {
    expect(checks(21, "My work includes a check of my home network, a guide to spotting fake emails and a program that rates passwords.").work).toBe(true);
    for (const one of ["I did a check of my home network.", "I wrote a guide to spotting fake emails.", "I wrote a program that rates passwords."]) expect(checks(21, one).work, one).toBe(true);
  });
  it("Module 22: their own program, and the account locked, the address blocked, password logins stopped", () => {
    const r = checks(22, "The attacker is running their own program. We lock the account, block the address and stop password logins.");
    expect(r.prog).toBe(true);
    expect(r.door).toBe(true);
    for (const one of ["We lock the account.", "We block the address.", "We stop password logins."]) expect(checks(22, one).door, one).toBe(true);
  });
});

/* For every point of every module: plain wordings that make it, and near
 * misses that use its words without making it. */
const CASES: Record<number, Record<string, { yes: string[]; no: string[] }>> = {
  1: {
    top: { yes: ["Everyone at the desk signs in to patient records with the same password.", "The whole practice shares one login."], no: ["The online booking website is old and patients rely on it."] },
    first: { yes: ["Give each person their own account.", "Ask for a code sent to their phone as well."], no: ["Talk to everybody about being careful."] },
    next: { yes: ["Then keep a spare copy of the records offline.", "After that, sort out the back-up."], no: ["Then look at the waiting room Wi-Fi."] },
  },
  2: {
    top: { yes: ["Anyone in the world can try to get into the office server from home.", "Strangers are guessing the password to our server every night."], no: ["The most dangerous door is the car-park camera."] },
    first: { yes: ["Take it off the internet this week.", "Stop anyone outside from reaching it."], no: ["We should talk about it at the next meeting."] },
    next: { yes: ["The old email program is still open too.", "The car park cameras are open and nobody uses them."], no: ["Someone emailed us about it last month."] },
  },
  3: {
    top: { yes: ["Sam uses the same password for his work email.", "Whoever cracks it can open Sam's inbox."], no: ["Sam works on Tuesdays, and our bank login is in a file."] },
    first: { yes: ["Today he picks a new password that he uses nowhere else.", "He turns on a code from his phone."], no: ["His password is easy to guess."] },
    clients: { yes: ["Let every client in the copy know what has happened.", "We ask whether the ICO needs to hear about it."], no: ["They could email clients as him."] },
    next: { yes: ["The list of passwords on the shared drive goes too.", "Tom's login is next."], no: ["Everyone should be more careful after this."] },
  },
  4: {
    top: { yes: ["Someone could copy our key and send out a fake update.", "Phones trust any update made with that key."], no: ["The shop must update how it keeps passwords."] },
    first: { yes: ["Keep the key locked away on a computer only one person uses.", "Move the key somewhere safe."], no: ["We should think about this before the customer signs."] },
    tell: { yes: ["Tell the customers on that list that a thief has their details.", "The ICO has to hear about the stolen laptop."], no: ["Jo's laptop was stolen with the customer list on it."] },
    next: { yes: ["Jo's laptop needs its disk scrambled.", "Then change how the shop keeps passwords."], no: ["Then we carry on with the app."] },
  },
  5: {
    top: { yes: ["The delivery company's page shows other people's addresses.", "Greenway is showing our customers' details."], no: ["Tom guessed two passwords last month."] },
    first: { yes: ["Let Greenway know today, quietly.", "Email the courier about it."], no: ["We should be careful with other people's websites."] },
    ico: { yes: ["We have 72 hours to decide whether we must report it ourselves.", "Ask if the Information Commissioner needs to hear from us."], no: ["Greenway should fix its page."] },
    next: { yes: ["Warn the security guard before Tuesday.", "Nobody tries a system without being given permission."], no: ["Everything else can wait until later."] },
  },
  6: {
    top: { yes: ["Someone, probably a foreign government, is stealing our designs every night.", "Files are being copied from Nadia's computer."], no: ["The reception PC was hit by ransomware last spring."] },
    first: { yes: ["Cut her computer off now.", "Unplug the PC from the network."], no: ["We should watch what happens for a week."] },
    tell: { yes: ["Let Arden know today that its files have gone.", "Report it to the NCSC."], no: ["Block the address in the NCSC advisory about Arden's supplier."] },
    next: { yes: ["Ask for a second check when people work from home.", "Say less in public about who we work for."], no: ["Then we go back to normal."] },
  },
  7: {
    top: { yes: ["Somebody pretending to be our can supplier sent a fake email.", "An email asked us to pay a different account."], no: ["Reception had a strange call this week."] },
    first: { yes: ["Ring Brackwell today on the number we already have.", "Speak to the supplier before doing anything."], no: ["We nearly lost a lot of money."] },
    next: { yes: ["In future we ring the supplier before we pay a new account.", "Every change of bank details gets a phone call first.", "Nobody pays a new account without checking by phone."], no: ["The email asked us to pay every future invoice into a new bank account. Today we phone Brackwell and report it."] },
  },
  8: {
    top: { yes: ["Our computers had not been updated, so it reached all of them.", "Every file was locked on Monday."], no: ["The font pack on Mia's PC was watching her type."] },
    first: { yes: ["Keep one backup away from the network.", "Update every computer this week."], no: ["The attackers want us to pay them."] },
    tell: { yes: ["Let our customers know their artwork was taken.", "Report the attack to the police."], no: ["They threaten to publish our customers' artwork."] },
    next: { yes: ["Mia has to change her passwords.", "Check customers' USB sticks first."], no: ["Then we can start printing again."] },
  },
  9: {
    top: { yes: ["A copy of our customers' details can be downloaded by anyone.", "Anybody can read other people's orders."], no: ["The staff page is easy to find, in order to help staff."] },
    first: { yes: ["Take the file down today.", "Make sure each order belongs to the person who asked."], no: ["This has been open since last spring, and today anyone can still see it."] },
    tell: { yes: ["Let our customers know.", "Find out who has downloaded it since last spring.", "Check whether our customers have to be told.", "We may have to report it to the ICO.", "See if anyone took it."], no: ["Anyone can download our whole customer list."] },
    next: { yes: ["People can also put code in the reviews box.", "The staff page can be opened by anyone."], no: ["In order to sell more, we rebuild the shop."] },
  },
  10: {
    top: { yes: ["Every computer in the office is on the same network.", "Last spring one computer at reception opened the way to everything."], no: ["The venue Wi-Fi is slow and busy."] },
    first: { yes: ["Keep reception apart from the client files.", "Give each team its own network.", "Change all the passwords that got out.", "Tell our clients first."], no: ["This month we talk to the team about it."] },
    tell: { yes: ["Let every client know their list was copied.", "Check whether the ICO has been told.", "Our clients must be told today."], no: ["Last spring someone copied every client's guest list."] },
    next: { yes: ["Fake calls from the bank are the next worry.", "Hotel and train Wi-Fi needs care."], no: ["Then we carry on as before."] },
  },
  11: {
    top: { yes: ["The box that lets staff work from home can be broken into.", "Attackers are using a hole in the VPN."], no: ["The camera PCs are very old."] },
    first: { yes: ["Put the fix on it tonight.", "Shut the box off until it is fixed."], no: ["Today attackers are already using this flaw."] },
    often: { yes: ["The IT company should update everything each month.", "Do not wait for the quarterly visit.", "Updates need to happen more often."], no: ["The IT company only comes once a quarter."] },
    next: { yes: ["The booking website comes next.", "Take the eye camera PCs off the internet."], no: ["Then everything else follows."] },
  },
  12: {
    top: { yes: ["Anyone on the internet can try to sign in to our server.", "Someone who left a year ago can still get in."], no: ["There is only a year left before the council checks."] },
    first: { yes: ["Shut that door at the firewall.", "Turn the old account off."], no: ["This week we will talk about it."] },
    logs: { yes: ["Look at the logs.", "Find out whether anyone got in that way.", "Check if somebody has used it since.", "Someone may already have got in, so we look."], no: ["Someone who left a year ago can still get in."] },
    next: { yes: ["Then install the missing updates.", "Then stop everyone being an administrator."], no: ["Then we send the form back."] },
  },
  13: {
    top: { yes: ["Someone abroad got into the HR manager's account.", "Her email was being sent outside."], no: ["The web shop had a busy night."] },
    did: { yes: ["I passed it to Ravi at once.", "I escalated it."], no: ["I looked at it carefully for a while."] },
    more: { yes: ["Everything else in the queue was normal.", "The Taunton laptop went to him too.", "The failed sign-ins on the shop came to nothing."], no: ["I started at half past six."] },
  },
  14: {
    top: { yes: ["Nobody had changed the password the server came with.", "Someone guessed the password."], no: ["All staff should pick better passwords and lock their screens."] },
    out: { yes: ["About 2 gigabytes of files went to an outside address.", "Some of our drawings were taken."], no: ["Someone was on the server for half an hour."] },
    close: { yes: ["Take the server off the internet.", "Shut off the server from outside today.", "Make sure nobody outside can reach it.", "Close the server to the outside world."], no: ["The server is open to the whole internet.", "Today we change the password."] },
    now: { yes: ["Take the server offline.", "Delete the extra account they made.", "Reset it today."], no: ["The password was never changed, and today we know it."] },
  },
  15: {
    top: { yes: ["They send an email with a link to a fake page.", "A copy of our login page tricks staff."], no: ["They add a new device to an account."] },
    first: { yes: ["We add a warning when someone signs in from abroad.", "Set up new rules for odd sign-ins."], no: ["Today we only block links already on a list."] },
    next: { yes: ["We also need to know when a new phone is added.", "Emails from one colleague to another are not checked."], no: ["We review this every month."] },
  },
  16: {
    top: { yes: ["Someone opened a file in a fake delivery email.", "An email had a file attached that ran a program."], no: ["Files were locked on Wednesday morning."] },
    scope: { yes: ["The folder with everyone's wages was copied.", "They took a copy of the payroll files."], no: ["Files on the shared drive were locked."] },
    change: { yes: ["Emailed files can't open programs any more, because we stop them.", "We now block programs that arrive by email.", "Files from outside can no longer run on our computers."], no: ["The main change is that we will all be more careful.", "We stopped the spread by cutting the laptop off."] },
  },
  18: {
    count: { yes: ["Four people's worth of wrong passwords, that is four failed attempts, came in before eight.", "Someone failed to sign in 4 times."], no: ["Of the six passwords, four were weak."] },
    admin: { yes: ["They were all on the admin account.", "Every one was aimed at the administrator."], no: ["They were all on one account."] },
    strong: { yes: ["Crusty-Loaf-Oven-7 was the only strong one.", "The one about the crusty loaf passed."], no: ["Only one password came out strong."] },
  },
  19: {
    top: { yes: ["Everything runs on one machine in the back office.", "If the server breaks, the whole surgery stops."], no: ["We should buy a spare server."] },
    test: { yes: ["It took nine hours to get everything back.", "Our test showed that recovering takes far too long."], no: ["We should make a plan and stick to it."] },
    fix: { yes: ["Back things up every hour.", "Show someone else how to bring it all back."], no: ["The main fix is to be better prepared."] },
  },
  20: {
    top: { yes: ["Hire someone to read the alerts nobody opens.", "Our first hire is a junior analyst."], no: ["Our first hire should be a manager."] },
    outside: { yes: ["The yearly test stays with an independent tester.", "Another company still does the portal test."], no: ["We do the portal test ourselves."] },
    grow: { yes: ["The accounts supervisor takes a course first.", "She studies for a certificate."], no: ["The accounts supervisor stays in accounts."] },
  },
  21: {
    role: { yes: ["I want a first job as a security analyst.", "I would like to join a security team."], no: ["I want a job in an office with computers."] },
    past: { yes: ["Ten years of looking after hotel guests taught me to stay calm.", "I worked on a front desk."], no: ["I am changing career and I learn fast."] },
    work: { yes: ["I tested my own home Wi-Fi and wrote up what I found.", "I built a tool that scores passwords."], no: ["My portfolio shows how keen I am."] },
  },
  22: {
    top: { yes: ["Someone worked out the password of an old account.", "They got in through the backup account."], no: ["The backup runs every night and nobody checks it."] },
    prog: { yes: ["They left a program running on the server.", "Something is using up the processor."], no: ["Someone guessed a password on the server."] },
    door: { yes: ["We close the old account.", "From now on only keys will work."], no: ["We are watching the server closely."] },
  },
};

describe("every point of every opening, in plain English", () => {
  for (const [n, points] of Object.entries(CASES)) {
    it(`Module ${n}: ticks each point when it is made, and not when it is missing`, () => {
      expect(Object.keys(points).sort()).toEqual(write(Number(n)).checks.map((c) => c.id).sort());
      for (const [id, { yes, no }] of Object.entries(points)) {
        for (const t of yes) expect(checks(Number(n), t)[id], `${id} should tick: ${t}`).toBe(true);
        for (const t of no) expect(checks(Number(n), t)[id], `${id} should not tick: ${t}`).toBe(false);
      }
    });
  }
  it("covers every module but none twice", () => {
    for (const n of EXTENSIONS.keys()) if (n !== 17) expect(CASES[n], `Module ${n}`).toBeDefined();
  });
  it("Module 17: ticks each point when it is made, and not when it is missing", () => {
    expect(checks(17, "The IT company can get into every PC at any time.").top).toBe(true);
    expect(checks(17, "Our labels are printed on an old PC.").top).toBe(false);
    expect(checks(17, "Invoices no longer go through the free website.").avoid).toBe(true);
    expect(checks(17, "We send invoices through the free website.").avoid).toBe(false);
    expect(checks(17, "We send the hotel group screenshots that show the controls are switched on.").proof).toBe(true);
    expect(checks(17, "We send the hotel group our policies.").proof).toBe(false);
  });
  it("leaves a check alone once its label says something new", () => {
    const e = EXTENSIONS.get(14)!;
    const w = write(14);
    const changed = { ...e, tasks: [{ ...w, checks: [{ id: "now", label: "Says the server is closed off", anyOf: ["closed off"] }] }] } as ExtensionManifest;
    const after = withOpeningRules(changed).tasks[0] as WriteTask;
    expect(after.checks[0].match).toBeUndefined();
  });
});
