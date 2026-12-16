/**
 * Course auth content: the words and routes behind the course-themed login,
 * signup, forgot-password and reset-password pages. The five original packs
 * are frozen copy (lifted verbatim from the live pages on 2026-11-22 for the
 * auth design lab and ported back unchanged); the AI Cleared, AI Fluent and
 * Cyber Awareness packs and the FLOW strings come from the round 6 lab
 * (2026-11-23). The skins read it, they never add words.
 *
 * Route pages pass a course KEY (a string, server-component safe) and the
 * client-side skin looks its pack up here.
 */

export type CourseAuthKey = "cyberheroes" | "cyberexplorers" | "ops" | "pro" | "desk" | "cleared" | "fluent" | "awareness";

export interface CourseAuthCopy {
  /** Catalog slug, carried through the auth flow for the hub target. */
  slug: string;
  /** Route base: login, signup, forgot-password and reset-password live
   *  under it. Also where "Back to course" points unless `landing` is set. */
  base: string;
  /** Where "Back to course" and the lockup point, when that is not `base`.
   *  AI Cleared, AI Fluent and Cyber Awareness point at their own landing,
   *  which is their base: signed out, it shows the course landing
   *  (CourseLanding, 2026-12-07). Cyber Secured points at /corporate. */
  landing?: string;
  /** Post-login destination for a course the shared course-intent map does
   *  not know (courseHomeFor sends unknown slugs to the catalogue). */
  home?: string;
  courseName: string;
  copy: {
    loginTitle: string;
    loginSub: string;
    signupTitle: string;
    signupSub: string;
    registeredNotice: string;
    submitLogin: string;
    submitSignup: string;
  };
}

export const COURSE_AUTH_CONTENT: Record<CourseAuthKey, CourseAuthCopy> = {
  cyberheroes: {
    slug: "cyber-heroes",
    base: "/cyberheroes",
    courseName: "Cyber Heroes",
    copy: {
      loginTitle: "Welcome back!",
      loginSub: "Log in to continue the adventure with Adam and Layla.",
      signupTitle: "Join Cyber Heroes",
      signupSub: "Create the family account that powers your child's missions.",
      registeredNotice: "Account created! Log in to start the adventure.",
      submitLogin: "Log in",
      submitSignup: "Create account",
    },
  },
  cyberexplorers: {
    slug: "cyberexplorers",
    base: "/cyberexplorers",
    courseName: "Cyber Explorers",
    copy: {
      loginTitle: "AGENT SIGN-IN",
      loginSub: "Re-establish your secure link to ARC.",
      signupTitle: "NEW AGENT INTAKE",
      signupSub: "Create your credentials. ARC is watching the watchers.",
      registeredNotice: "Credentials issued. Sign in to go operational.",
      submitLogin: "Establish link",
      submitSignup: "Issue credentials",
    },
  },
  ops: {
    slug: "cyberstart",
    base: "/ops",
    courseName: "Cyber Ops",
    copy: {
      loginTitle: "OPERATOR SIGN-IN",
      loginSub: "Reconnect to the range. Your engagements are waiting.",
      signupTitle: "ENLIST",
      signupSub: "Create your operator account and step onto the range.",
      registeredNotice: "Operator account created. Sign in to deploy.",
      submitLogin: "Connect",
      submitSignup: "Enlist",
    },
  },
  pro: {
    slug: "cyberstart-pro",
    base: "/pro",
    courseName: "Cyber Pro",
    copy: {
      loginTitle: "Sign in",
      loginSub: "Pick up your modules where you left off, on any device.",
      signupTitle: "Create your account",
      signupSub: "22 modules of career-grade cyber. Your progress follows you.",
      registeredNotice: "Account created. Sign in to open your modules.",
      submitLogin: "Sign in",
      submitSignup: "Create account",
    },
  },
  desk: {
    slug: "desk-ready",
    base: "/desk-ready",
    courseName: "Desk Ready",
    copy: {
      loginTitle: "Welcome back",
      loginSub: "Sign in and pick up where you left off.",
      signupTitle: "Create your account",
      signupSub: "The fundamentals every desk job runs on, one short lesson at a time.",
      registeredNotice: "Account created. Sign in to start your first lesson.",
      submitLogin: "Sign in",
      submitSignup: "Create account",
    },
  },
  cleared: {
    slug: "ai-cleared",
    base: "/ai-cleared",
    landing: "/ai-cleared",
    home: "/ai-cleared/course",
    courseName: "AI Cleared",
    copy: {
      loginTitle: "Welcome back",
      loginSub: "Sign in and pick up where you left off. Your progress is saved.",
      signupTitle: "Create your account",
      signupSub: "Learn the rules for AI at work and practise them in a live sandbox.",
      registeredNotice: "Account created. Sign in to start your first module.",
      submitLogin: "Sign in",
      submitSignup: "Create account",
    },
  },
  fluent: {
    slug: "ai-fluent",
    base: "/ai-fluent",
    landing: "/ai-fluent",
    home: "/ai-fluent/course",
    courseName: "AI Fluent",
    copy: {
      loginTitle: "Welcome back",
      loginSub: "Back to the loop. Your prompts and progress are saved.",
      signupTitle: "Create your account",
      signupSub: "Get real work done with AI, one short module at a time.",
      registeredNotice: "Account created. Sign in to open your first module.",
      submitLogin: "Sign in",
      submitSignup: "Create account",
    },
  },
  awareness: {
    slug: "cyber-awareness",
    base: "/cyber-awareness",
    landing: "/cyber-awareness",
    home: "/cyber-awareness/course",
    courseName: "Cyber Awareness",
    copy: {
      loginTitle: "Sign in",
      loginSub: "Back on watch. Pick up where you left off.",
      signupTitle: "Create your account",
      signupSub: "Spot the scam before it lands. Short modules, real examples.",
      registeredNotice: "Account created. Sign in to start your first module.",
      submitLogin: "Sign in",
      submitSignup: "Create account",
    },
  },
};

/* Cyber Secured: the firm door (landing lab round 8, r8-door.html?c=secured,
 * owner 2026-11-26). Not a course of its own: one seat opens AI Cleared, AI
 * Fluent and Cyber Awareness, and the person lands on /cyber-secured, the
 * firm portal. Sign in only (a seat is claimed through the invite link,
 * which has its own way to create an account), so the signup words are
 * never shown; they are here because every pack carries them. */
export const SECURED_AUTH: CourseAuthCopy = {
  slug: "cyber-secured",
  base: "/cyber-secured",
  landing: "/corporate",
  home: "/cyber-secured",
  courseName: "Cyber Secured",
  copy: {
    loginTitle: "Sign in to your company",
    loginSub: "Use the work email your company invited.",
    signupTitle: "Create your account",
    signupSub: "Use the work email your company invited.",
    registeredNotice: "Account created. Sign in to open your courses.",
    submitLogin: "Sign in",
    submitSignup: "Create account",
  },
};

/** Every auth pack: the courses, plus the Cyber Secured firm door. */
export type AuthPackKey = CourseAuthKey | "secured";

export function authPack(key: AuthPackKey): CourseAuthCopy {
  return key === "secured" ? SECURED_AUTH : COURSE_AUTH_CONTENT[key];
}

/* The strings every course shares: labels, placeholders, the toggle, the
 * forgot row, the switch lines, the busy label and the client error text.
 * Same words on every course. The forgot row goes to the course's own
 * forgot-password page (base + path). */
export const SHARED = {
  /* "preferred" is the optional "What should we call you?" field on the
     workplace sign-up forms (DoorConsole); the course greets the learner
     by it (app/lib/learnerName.ts). */
  labels: { name: "Your name", preferred: "What should we call you?", email: "Email", password: "Password", confirm: "Confirm password" },
  placeholders: {
    name: "Your full name",
    preferred: "Optional, e.g. Jane",
    email: "you@example.com",
    passwordLogin: "Enter your password",
    passwordSignup: "Create a strong password",
    confirm: "Type your password again",
  },
  toggle: { show: "SHOW", hide: "HIDE", ariaShow: "Show password", ariaHide: "Hide password" },
  forgot: { text: "Forgot password?", path: "/forgot-password" },
  back: "Back to",
  busy: "One moment",
  switchLine: {
    login: { lead: "New here?", link: "Create an account" },
    signup: { lead: "Already have an account?", link: "Log in" },
  },
  errors: {
    empty: "Fill in every field to continue.",
    short: "Your password needs at least 8 characters.",
    mismatch: "The two passwords don't match.",
    preferredLong: "Keep the name we call you to 40 characters or fewer.",
    noMatch: "Those details don't match an account.",
    network: "Something went wrong. Check your connection and try again.",
    fallback: "That didn't work. Try again.",
    /* An address that already has an account, on a sign-up page (one
       account, every course; app/lib/existingAccount.ts). Rendered as:
       lead, a Sign in link, "to add <course>", then the reset link. */
    accountExists: {
      lead: "This email already has an AlgorithmX account.",
      signIn: "Sign in",
      toAdd: "to add",
      carryOn: "to carry on",
      or: "or",
      reset: "reset your password",
    },
  },
} as const;

/* The forgot-password and reset-password strings: the live generic pages'
 * own (app/forgot-password, app/reset-password), with the round 6 changes
 * the owner's lab carried: no em-dash in the reset sub, and the family line
 * only on Cyber Heroes (a Cyber Pro or AI Fluent learner has no family
 * account). The server error strings are the live page's. */
export const FLOW = {
  /* The code step of sign-up (owner, 2026-12-14). */
  code: {
    title: "Check your email",
    subBefore: "We sent a 6-digit code to ",
    /* Neutral: the same screen adds a course to an account the address
       already has (owner, 2026-12-16). */
    subAfter: ". Type it here to carry on.",
    label: "6-digit code",
    submit: "Confirm email",
    hint: "It works for 15 minutes. Check your junk folder too.",
    waitLead: "Send a new code in",
    resend: "Send a new code",
    resending: "Sending…",
    resent: "A new code is on its way. The old one no longer works.",
    change: "Change email address",
    errLength: "Type all 6 digits from the email.",
  },
  forgot: {
    title: "Reset your password",
    sub: "Enter your email and we'll send a secure link to set a new one.",
    submit: "Send reset link",
    busy: "Sending…",
    hint: "Enter your email to continue.",
    errInvalid: "Enter a valid email address.",
    fieldErr: "That email doesn't look right.",
    sentTitle: "Check your email",
    sentBefore: "If an account exists for ",
    sentAfter: ", a reset link is on its way.",
    switchLead: "Remembered it?",
    switchLink: "Log in",
  },
  reset: {
    title: "Choose a new password",
    subFamily: "Make it strong. It protects your family's account.",
    sub: "Make it strong. It protects your account.",
    labelPw: "New password",
    rules: ["8+ chars", "Capital", "Special char"],
    rulesAria: "Password requirements",
    submit: "Set new password",
    busy: "Saving…",
    hintPw: "Choose a stronger password.",
    hintConfirm: "Confirm your password.",
    errWeak: "Password needs 8+ characters, a capital and a special character.",
    errMismatch: "Those passwords don't match.",
    fieldMismatch: "Those passwords don't match yet.",
    errServer: "Could not reset your password. Try requesting a new link.",
    errNetwork: "Couldn't reach the server. Please try again.",
    ariaShowC: "Show confirmation password",
    ariaHideC: "Hide confirmation password",
    expiredTitle: "Link expired",
    expiredBody: "This reset link is broken or has expired. Request a fresh one and we'll send it over.",
    expiredBtn: "Request a new link",
    doneTitle: "Password updated",
    doneHead: "You're all set",
    doneBody: "Taking you to log in with your new password…",
    backLead: "Back to",
    backLink: "Log in",
  },
} as const;
