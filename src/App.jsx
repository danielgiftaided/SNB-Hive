import AdminAddMember from "./AdminAddMember.jsx";
import ReferralScheme from "./ReferralScheme.jsx";
import { captureReferralCode, clearReferralCode, normaliseReferralCode, referralAccess, clearReferralAccess } from "./referrals.js";
import MixMatchRenewals from "./MixMatchRenewals.jsx";
import MixMatchDates from "./MixMatchDates.jsx";
import { MIX_MATCH_AMOUNT, MIX_MATCH_PLAN, MIX_MATCH_CLASS_IDS, isMixMatchPlan, mixMatchMonths, mixMatchDates, mixMatchSelectionIssue } from "../supabase/functions/_shared/mix-match.ts";
import MarketingPreferences, { MarketingChoices, WhatsAppInvitation, marketingSnapshot } from "./MarketingPreferences.jsx";
import { emailMarketingEligible } from "./marketing.js";
import { SELF_DEFENCE_CAPACITY, selfDefenceQuote } from "../supabase/functions/_shared/self-defence.ts";
import { useCheckoutPolicy } from "./use-checkout-policy.jsx";
import TermsContent from "./TermsContent.jsx";
import { useState, useEffect, useRef, useMemo } from "react";
import {
  Calendar, MapPin, Clock, Check, X, ArrowRight, ChevronLeft,
  Loader2, Sparkles, RotateCcw, Music2, Flame, Dumbbell, Flower2,
  ShieldCheck, Search, ArrowUpRight, Lock, Download, Eye, EyeOff, LogOut,
  Banknote, Hourglass, Ban, Undo2, LayoutDashboard, Mail, Send, Bell,
  Paintbrush, UserPlus, Trash2, Info
} from "lucide-react";
import storage, { supabase } from "./storage.js";
import { useBookings } from "./use-bookings.js";
import { useBookingDay, useBookingTime } from "./use-booking-day.js";
import { useTasterEligibility } from "./use-taster-eligibility.js";
import { bookingIsActive, customerBookingIsVisible, bookingPlaceCount, bookingIsUpcoming, bookingIsClassRegistration, bookingBelongsToUser, classPaymentIsPending, classUsesGoCardless, bookingSyncIds, bookingSyncIssue, bookingMatchesClassDate, classBookingDates, UNDATED_BOOKING, isTasterBooking, isGoCardlessTaster, isGoCardlessCourse, userHasBookedRegularClass, userTasterBooking, tasterBookingUsed } from "./booking-utils.js";
import { isClassMembershipPlan, MEMBERSHIP_MONTHLY_AMOUNT, proratedMembershipAmount } from "../supabase/functions/_shared/membership.ts";
import { membershipDatesFrom } from "../supabase/functions/_shared/membership-bookings.ts";
import { checkoutErrorDetail, singleMembershipBooking } from "./checkout.js";
import { downloadCSV, plainDashes } from "./csv.js";
import { CLASS_PAYMENTS, classTimeLabel, CLASS_TASTERS, PAYG_AMOUNT, TASTER_AMOUNT, SELF_DEFENCE_DATES, SELF_DEFENCE_PRICE, CLASS_BANK_ACCOUNT, classPaymentConfig, classDatesInMonth, classBookingSchedule, upcomingBookingDates, bookingToday } from "../supabase/functions/_shared/class-config.ts";

/* =====================================================================
   CONFIG — edit these to customise the app.
   Class payments are created server-side through GoCardless.
   Admin login now uses real email+password+MFA (see AdminPage) rather
   than a hardcoded passcode — set up your admin account via
   generate-admin-hash.mjs, see the accompanying setup notes.
   ===================================================================== */

const BRAND = {
  name: "SNB Hive",
  tagline: "Women's Fitness and Wellness Classes & Retreats",
};

// ── Studio Open Day ──────────────────────────────────────────────
// Shown as a one-time popup after login (once per browser session) and as
// a persistent banner on the dashboard, both linking through to the
// existing Studio Hire enquiry form. Set ENABLED to false to turn off
// both the popup and the banner once the event has passed.
const OPEN_DAY = {
  enabled: false, // event has passed — flip back to true and update details for a future one
  title: "Studio Open Day",
  dates: "15th August 2026, 13:00–16:00",
  blurb: "Thinking about hiring our studio? Come see the space for yourself — we're opening our doors to instructors and practitioners.",
};

// ── Workshops ────────────────────────────────────────────────────────────
// Each workshop is a one-off event (not recurring like classes). Set
// enabled to false once the event has passed, same pattern as OPEN_DAY.
const WORKSHOPS = [];

const DEFAULT_CLASSES = [
  { id:"zumba",    name:"Zumba",                  tagline:"High-energy dance cardio",  day:"Fridays", time:classTimeLabel("zumba"), capacity:12, icon:"music",   color:"#C99A4B",
    venue:"Hackney Central",              venueMap:"https://www.google.com/maps/search/?api=1&query=Hackney+Central+London",
    whatToBring:"Wear comfortable clothes and grip socks", icsStart:"20260925T110000", icsEnd:"20260925T114500", description:"Zumba is about much more than fitness. It's about community, confidence, and feeling good. Dance has been shown to support memory, coordination, and emotional wellbeing, and music and dance can help get through some of the most challenging times in life.\n\nIt has the power to bring people together, lift spirits, and remind us that exercise doesn't have to feel like a chore — it can be something you genuinely look forward to.\n\nZumba is based on repetitive movements throughout each song, so you don't need to be an experienced dancer or technically advanced to join in. It's all about having fun while getting fit.\n\nThe routines are repeated for about 6 weeks, which allows people to learn the moves and build their confidence and then new routines are introduced gradually over time. That repetition helps build confidence because your body begins to associate the movements with the music, allowing you to learn naturally without pressure. It's a welcoming, supportive environment." },
  { id:"somatic",  name:"Somatic",                 tagline:"Move, breathe, reconnect",  day:"TBC", time:"TBC", capacity:20, icon:"flower",  color:"#7C9885", tasterStatus:"tbc",
    venue:"Hackney Central",              venueMap:"https://www.google.com/maps/search/?api=1&query=Hackney+Central+London",
    whatToBring:"Loose comfortable clothing and grip socks. Bring a water bottle.", icsStart:"20260922T110000", icsEnd:"20260922T114500", description:"Modern life places enormous demands on women. Many spend their days caring for others, managing households, working, raising children and carrying responsibilities that leave little time for themselves.\n\nThis class offers a gentle opportunity to slow down, reconnect with the body and create space for rest, reflection and renewal.\n\nThrough gentle movement, stretching, breathing exercises and guided relaxation, participants are supported in releasing physical tension and calming the nervous system.\n\nBenefits include:\n• Reduced stress and feelings of overwhelm\n• Improved sleep quality\n• Relief from physical tension and tightness\n• Improved body awareness\n• Support for emotional wellbeing\n• A greater sense of calm and balance\n• Time to pause and reconnect with oneself\n• Improved ability to manage the demands of everyday life\n\nSessions may also include gentle reminders around gratitude, self-care, reflection and caring for the body.\n\nFor many women, this class becomes a rare opportunity to simply pause, breathe and be present without expectation or pressure.\n\nSuitable for all ages, abilities and fitness levels.\n\nBecause when women are supported, strengthened and given space to care for themselves, they are better able to care for those around them." },
  { id:"strength", name:"Strength & Conditioning", tagline:"Build strength, build power", day:"TBC", time:"TBC", capacity:20, icon:"dumbbell",color:"#1F4A42", tasterStatus:"tbc", 
    venue:"Hackney Central", venueMap:"https://www.google.com/maps/search/?api=1&query=Hackney+Central+London",
    whatToBring:"Gym clothes and trainers and bring a water bottle.", icsStart:"20260924T110000", icsEnd:"20260924T114500", description:"Strength training is one of the most beneficial forms of exercise for women, particularly as we navigate the demands of motherhood, work and daily life.\n\nThis class focuses on building functional strength, improving mobility and helping women feel stronger and more capable in their everyday activities.\n\nUsing bodyweight exercises, resistance bands and light equipment, sessions are designed to be accessible while still providing an effective workout.\n\nBenefits include:\n• Increased muscle tone and strength\n• Support with sustainable fat loss and body composition goals\n• Improved posture and reduced aches and pains\n• Better balance and stability\n• Increased energy levels\n• Stronger bones and joints\n• Improved confidence in daily movement\n• Support for healthy ageing and long-term wellbeing\n\nRather than focusing on appearance alone, this class encourages women to appreciate what their bodies can do and develop strength that carries into everyday life.\n\nSuitable for all fitness levels and can be adapted to individual needs." },
  { id: "boxfit", name: "BoxFit", tagline: "Cardio, conditioning & pad work", day: "Thursdays", time: classTimeLabel("boxfit"), capacity: 18, icon: "flame", color: "#D06B4F",
    venue: "Hackney Central", venueMap: "https://www.google.com/maps/search/?api=1&query=Hackney+Central+London", whatToBring: "Bring boxing gloves and pads if you have them. Wear comfortable workout clothes and trainers. Bring a water bottle", description: "A high-energy boxing-inspired fitness class combining cardio, conditioning and boxing drills. Suitable for beginners and all fitness levels."},
  { id:"self_defence", name:"Self Defence", tagline:"Build confidence and self-defence skills", day:"3-week course", time:"Wednesdays, 12:00–14:00", capacity:SELF_DEFENCE_CAPACITY, icon:"shield", color:"#6F596E", bookingKind:"gocardless_course", price:SELF_DEFENCE_PRICE, courseDates:SELF_DEFENCE_DATES,
    venue:"Hackney Central", venueMap:"https://www.google.com/maps/search/?api=1&query=Hackney+Central+London",
    details:[...SELF_DEFENCE_DATES.map(formatCourseDate), "2-hour session each week for 3 weeks"], description:"A three-week Self Defence course aimed at building practical self-defence skills in an empowering and accessible course designed to help women feel safer, stronger and more confident. You will learn useful techniques while developing awareness, discipline and self-belief" },
];

// Paid weekly classes share one monthly membership tier.
const PILATES_BASE = {
  name: "Reformer Pilates", tagline: "Strength, Core, Balance",
  color: "#9b7ecb",
  scheduleNote: "Exact taster and weekly session dates will be sent by email.",
  venue: "6 Dispensary Lane, London E8 1FT",
  venueMap: "https://www.google.com/maps/search/?api=1&query=6+Dispensary+Lane+London+E8+1FT",
  whatToBring: "Wear comfortable clothes and grip socks",
};
const PILATES_SESSIONS = [
  { id:"pilates_taster" },
];

// One catalogue fixes the position of each card in both customer and admin views.
const CLASS_CATALOGUE = [
  DEFAULT_CLASSES.find(cls => cls.id === "zumba"),
  DEFAULT_CLASSES.find(cls => cls.id === "boxfit"),
  { id: "tasters" },
  DEFAULT_CLASSES.find(cls => cls.id === "self_defence"),
  { ...PILATES_BASE, ...PILATES_SESSIONS[0], icon: "sparkles" },
  DEFAULT_CLASSES.find(cls => cls.id === "somatic"),
  DEFAULT_CLASSES.find(cls => cls.id === "strength"),
];

const MEMBERSHIP_TIERS = [{ activities: 1, price: MEMBERSHIP_MONTHLY_AMOUNT / 100 }];

const PAYG_PRICE = PAYG_AMOUNT / 100;

const DEFAULT_RETREATS = [
  { id: "retreat-1", name: "Women's Wellness Retreat", location: "Surrey Hills", dates: "Fri 18 – Sun 20 Sept", price: 950, deposit: 300, capacity: 15 },
];

// BoxFit and Zumba share pricing, checkout and membership handling.
const PAID_CLASS_IDS = new Set(Object.keys(CLASS_PAYMENTS));
const TASTER_CLASSES = Object.keys(CLASS_TASTERS).map(id => DEFAULT_CLASSES.find(cls => cls.id === id));

// Retreat payments continue to use bank transfer. Replace these
// with your real account details before going live — knowing an account
// number/sort code only lets someone SEND you money, not take it, so
// there's no security risk in these being visible in the app's source.
const BANK_TRANSFER_DETAILS = {
  accountName: "REPLACE_WITH_ACCOUNT_NAME",
  sortCode:    "00-00-00",
  accountNumber: "00000000",
};

// Admin login is now real email+password+MFA, verified server-side by the
// admin-auth Edge Function — see AdminPage below. Nothing admin-related is
// ever stored as a client-exposed VITE_ env var, since those are readable by
// anyone viewing the site's JavaScript.

// ── TASTER MODE ───────────────────────────────────────────────────────
// true  = simple "Book taster" flow, no pricing or payments shown
// false = full booking with PAYG / membership / GoCardless payment
// Change this one line to switch between the two modes.
const TASTER_MODE = false;
// Legacy free/bank-transfer taster flows stay closed. The live £5 GoCardless
// card is configured separately through CLASS_TASTERS.
const TASTERS_CLOSED = true;

/* ===================================================================== */

const INK  = "#2B2E2C";
const TEAL = "#4B5D4E";
const GOLD = "#C99A4B";
const BG   = "#EDE7DD";

const ICONS = { music: Music2, flame: Flame, flower: Flower2, dumbbell: Dumbbell, paintbrush: Paintbrush, shield: ShieldCheck };
// Local copies of the homepage assets keep the app independent of the website.
const LOGO  = "/logo-pink-gold.png";

function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function formatBookingDate(date) {
  if (!date) return "";
  return new Intl.DateTimeFormat("en-GB", { weekday:"long", day:"numeric", month:"long", year:"numeric", timeZone:"UTC" })
    .format(new Date(`${date}T12:00:00Z`));
}

function formatCourseDate(date) {
  const day = Number(date.slice(8, 10));
  const suffix = day >= 11 && day <= 13 ? "th" : ({ 1:"st", 2:"nd", 3:"rd" }[day % 10] || "th");
  const weekday = new Intl.DateTimeFormat("en-GB", { weekday:"long", timeZone:"UTC" }).format(new Date(`${date}T12:00:00Z`));
  const month = new Intl.DateTimeFormat("en-GB", { month:"long", timeZone:"UTC" }).format(new Date(`${date}T12:00:00Z`));
  return `${weekday} ${day}${suffix} ${month}`;
}

function ClassSchedule({ cls, children }) {
  if (cls.scheduleNote) return <p className="ff-body text-sm text-stone-500 leading-relaxed">{cls.scheduleNote}</p>;
  return <div className="flex flex-wrap gap-2">
    <Pill icon={Calendar}>{cls.day}</Pill>
    <Pill icon={Clock}>{cls.time}</Pill>
    {children}
  </div>;
}

function ClassDetails({ cls, today }) {
  if (!cls.details) return null;
  return <ul className="ff-body text-sm text-stone-600 space-y-1">
    {cls.details.filter((_, index) => !cls.courseDates?.[index] || cls.courseDates[index] >= today)
      .map(detail => <li key={detail}>• {detail}</li>)}
  </ul>;
}

// ── Supabase Edge Function caller ─────────────────────────────────────────────
// Calls the send-email function deployed on Supabase.
// Requires VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Vercel env vars.
async function callEdgeFunction(name, data) {
  let url = "", key = "";
  try {
    url = import.meta.env.VITE_SUPABASE_URL || "";
    key = import.meta.env.VITE_SUPABASE_ANON_KEY || "";
  } catch {}
  if (!url || !key) throw new Error("EDGE_NOT_CONFIGURED");
  const res = await fetch(url + "/functions/v1/" + name, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "apikey": key,
      "Authorization": "Bearer " + key,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    let detail = "";
    try {
      const payload = JSON.parse(errText);
      detail = payload?.error || payload?.message || payload?.code || "";
    } catch {
      detail = errText;
    }
    throw new Error(detail || `${name} returned ${res.status}`);
  }
  return res.json();
}

function isEdgeFunctionMissing(error) {
  const message = String(error?.message || error || "").toLowerCase();
  return message.includes("edge_not_configured") || message.includes("404") ||
    message.includes("function not found") || message.includes("not_found");
}

function emailDeliveryError(error, action = "sign-in code") {
  const message = String(error?.message || error || "").toLowerCase();
  if (isEdgeFunctionMissing(error)) {
    return "The email service isn't connected to this site. Please contact shams@snbhive.com for help.";
  }
  if (message.includes("resend_api_key") || message.includes("resend 401") ||
      message.includes("resend 403") || message.includes("invalid_api_key") ||
      message.includes("invalid api key")) {
    return "The email service credentials need updating. Please contact shams@snbhive.com for help.";
  }
  if (message.includes("resend 422") || message.includes("domain") ||
      message.includes("sender") || message.includes("from address")) {
    return "The sign-in email sender isn't verified yet. Please contact shams@snbhive.com for help.";
  }
  if (message.includes("resend 429") || message.includes("rate limit") || message.includes("too many requests")) {
    return `We couldn't send your ${action} because the email service is busy. Please wait a minute and try again.`;
  }
  return `We couldn't send your ${action}. Please try again in a moment or contact shams@snbhive.com.`;
}

function genCode() { return Math.floor(100000 + Math.random() * 900000).toString(); }

// ── Salted password hashing ───────────────────────────────────────────────
function generateSalt() {
  const a = new Uint8Array(16); crypto.getRandomValues(a);
  return Array.from(a).map(b => b.toString(16).padStart(2,"0")).join("");
}
async function hashPassword(pw, salt = "") {
  try {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + pw));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2,"0")).join("");
  } catch { return btoa(salt + pw); }
}

// ── Password strength ──────────────────────────────────────────────────────
// Requires 10+ characters with at least one letter and one number — enough
// to rule out the weakest passwords without being so strict people give up
// or resort to writing it down somewhere insecure.
function isStrongPassword(pw) {
  return pw.length >= 10 && /[a-zA-Z]/.test(pw) && /[0-9]/.test(pw);
}
const PASSWORD_RULE_MSG = "Password must be at least 10 characters and include both letters and numbers.";

function PasswordRequirements() {
  const [open, setOpen] = useState(false);
  const trigger = useRef(null);
  return <span className="relative inline-flex"
    onMouseEnter={() => setOpen(true)}
    onMouseLeave={() => { if (document.activeElement !== trigger.current) setOpen(false); }}>
    <button ref={trigger} type="button" aria-label="Password requirements"
      aria-expanded={open} aria-describedby={open ? "signup-password-help" : undefined}
      onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onClick={() => setOpen(true)}
      onKeyDown={event => { if (event.key === "Escape") setOpen(false); }}
      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-stone-500 hover:text-stone-700 focus-visible:outline-none focus-visible:ring-2">
      <Info size={16} aria-hidden="true"/>
    </button>
    {open && <span id="signup-password-help" role="tooltip"
      className="absolute bottom-full right-0 z-20 w-56 max-w-[calc(100vw-2rem)] pb-2">
      <span className="ff-body block rounded-lg bg-stone-800 p-3 text-xs font-normal leading-relaxed text-white shadow-lg">
        {PASSWORD_RULE_MSG} Capital letters and symbols are optional.
      </span>
    </span>}
  </span>;
}

// ── Session length ──────────────────────────────────────────────────────────
// How long a "remember me" login stays valid before requiring a fresh sign
// in, independent of the 30-minute inactivity auto-logout above. Shortened
// from 30 days to 7 for better security while still avoiding daily logins.
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

// ── Login lockout (5 failures = 10 min lock, stored in localStorage) ─────
function getAttempts(email) {
  try { return JSON.parse(localStorage.getItem("la_"+email) || '{"n":0,"until":0}'); }
  catch { return {n:0,until:0}; }
}
function recordFailure(email) {
  const a = getAttempts(email); a.n++;
  if (a.n >= 5) { a.until = Date.now() + 600000; a.n = 0; }
  localStorage.setItem("la_"+email, JSON.stringify(a));
}
function clearAttempts(email) { localStorage.removeItem("la_"+email); }
function lockMsg(email) {
  const a = getAttempts(email);
  if (a.until <= Date.now()) return null;
  const m = Math.ceil((a.until - Date.now())/60000);
  return `Too many failed attempts. Try again in ${m} minute${m!==1?"s":""}.`;
}

// ── Inactivity auto-logout ─────────────────────────────────────────────────
// Signs the user out after `minutes` of no mouse/keyboard/touch/scroll
// activity. Used for both the regular member session and the admin
// dashboard — `active` should be true only while there's a live session to
// protect, so the timers don't run (and get cleaned up) once signed out.
function useIdleLogout(active, onTimeout, minutes = 30) {
  const timerRef = useRef(null);
  const onTimeoutRef = useRef(onTimeout);
  useEffect(() => { onTimeoutRef.current = onTimeout; }, [onTimeout]);

  useEffect(() => {
    if (!active) return;
    function reset() {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => onTimeoutRef.current(), minutes * 60 * 1000);
    }
    const events = ["mousedown", "keydown", "scroll", "touchstart"];
    events.forEach(ev => window.addEventListener(ev, reset));
    reset();
    return () => {
      events.forEach(ev => window.removeEventListener(ev, reset));
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [active, minutes]);
}

function exportCSV(bookings) {
  const headers = ["Name","Email","Phone","Session","Lesson date","Type","Plan","Amount (£)","Status","Booked at"];
  const rows = bookings.map(b => [b.name,b.email,b.phone,b.sessionName,b.bookingDate,b.type,b.plan,b.amount,b.status,b.createdAt]);
  downloadCSV(headers, rows, `snb-bookings-${new Date().toISOString().slice(0,10)}.csv`, { textColumns: [2] });
}

const STATUS_META = {
  paid:            { label: "Paid",             bg: TEAL, fg: BG, icon: Banknote },
  confirmed:       { label: "Booked",           bg: TEAL, fg: BG, icon: Check },
  waitlisted:      { label: "Waitlisted",       bg: "#FBF3E3", fg: "#9A7426", icon: Hourglass },
  pending_checkout:{ label: "Checkout not completed", bg: "#F5F5F4", fg: "#78716C", icon: Hourglass },
  pending_payment: { label: "Awaiting payment", bg: "#FBF3E3", fg: "#9A7426", icon: Hourglass },
  cancelled:       { label: "Cancelled",        bg: "#F3E7E5", fg: "#9B3A2E", icon: Ban },
};

/* ---- shared UI primitives ---- */

function Pill({ children, icon: Icon }) {
  return (
    <span className="ff-body inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-stone-100 text-stone-600">
      {Icon && <Icon size={12} />}{children}
    </span>
  );
}

function StatusBadge({ status }) {
  const m = STATUS_META[status] || STATUS_META.pending_payment;
  return (
    <span className="ff-body inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full" style={{ backgroundColor:m.bg, color:m.fg }}>
      <m.icon size={11} /> {m.label}
    </span>
  );
}

function BookingLoadNotice({ error, onRetry }) {
  if (!error) return null;
  return <div role="alert" className="ff-body rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
    <p>{error}</p>
    <button onClick={onRetry} className="mt-2 font-semibold underline">Retry bookings</button>
  </div>;
}

function AdminBookingStatus({ booking }) {
  return <div className="flex flex-col gap-1">
    <StatusBadge status={booking.status}/>
    {classPaymentIsPending(booking) && !bookingIsActive(booking) &&
      <p className="ff-body text-xs text-amber-800">Payment setup needs checking</p>}
  </div>;
}

function BookingActions({ booking, onStatusChange }) {
  const isCancelled = booking.status === "cancelled";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isReferral = booking.plan === "Referral reward";
  if (booking.type === "referral_credit") return <p className="text-xs text-stone-500">Managed through Referral Scheme.</p>;
  if (isReferral && isCancelled) return <p className="text-xs text-stone-500">Rebook returned credits in Referral Scheme.</p>;

  return (
    <div className="flex flex-col gap-1">
    <select
      aria-label={`Actions for ${booking.name || "booking"}`}
      value=""
      disabled={busy}
      onChange={async event => {
        const status = event.target.value;
        if (!status) return;
        setBusy(true); setError("");
        try { await onStatusChange(booking.id, status); }
        catch (error) { setError(error.message || "Couldn't update this booking."); }
        finally { setBusy(false); }
      }}
      className="ff-body rounded-lg border border-stone-200 bg-white px-2 py-1.5 text-xs text-stone-600 focus:outline-none focus:ring-2"
      style={{ "--tw-ring-color": TEAL }}
    >
      <option value="" disabled>Actions</option>
      {isCancelled ? (
        <option value={isTasterBooking(booking) ? (booking.gocardlessPaymentId ? "paid" : "confirmed") : "pending_payment"}>Restore</option>
      ) : (
        <>
          {classPaymentIsPending(booking) && <option value="check_payment">Check original payment</option>}
          {!isReferral && <option value="paid" disabled={booking.status === "paid" || classPaymentIsPending(booking)}>Paid</option>}
          <option value="cancelled">Cancelled</option>
        </>
      )}
    </select>
    {error && <p role="alert" className="max-w-xs text-xs text-red-600">{error}</p>}
    </div>
  );
}

function CapacityRing({ booked, capacity, color }) {
  const pct = Math.min(1, capacity ? booked / capacity : 0);
  const r = 22, c = 2 * Math.PI * r;
  const full = pct >= 1;
  return (
    <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
      <svg viewBox="0 0 56 56" className="w-14 h-14 -rotate-90">
        <circle cx="28" cy="28" r={r} fill="none" stroke="#E3DFD3" strokeWidth="5" />
        <circle cx="28" cy="28" r={r} fill="none" stroke={full?"#B3261E":color}
          strokeWidth="5" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c*(1-pct)}
          style={{ transition:"stroke-dashoffset 0.4s ease" }} />
      </svg>
      <div className="absolute text-center leading-none">
        <div className="ff-body font-semibold text-xs" style={{ color:full?"#B3261E":INK }}>{Math.max(capacity-booked,0)}</div>
        <div className="ff-body text-[9px] text-stone-500">left</div>
      </div>
    </div>
  );
}

/* ---- AUTH SCREEN ---- */

function AuthScreen({ onAuth }) {
  const [referralCode, setReferralCode] = useState(captureReferralCode);
  const [mode, setMode]           = useState(() => referralCode ? "register" : "login"); // register | login | forgot | verify | new_password
  const [resetMode, setResetMode] = useState(false);      // true = verify is for password reset
  const [loginMfaMode, setLoginMfaMode] = useState(false); // true = verify is a post-password login MFA step, not signup
  const [verifyEmail, setVEmail]  = useState("");
  const [code, setCode]           = useState("");
  const [form, setForm]           = useState({ firstName:"", lastName:"", email:"", phone:"", password:"", confirm:"" });
  const [showPw, setShowPw]       = useState(false);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState("");
  const [success, setSuccess]     = useState("");
  const [agreed, setAgreed]       = useState(false);
  const [marketingChoices, setMarketingChoices] = useState({ email:false, whatsapp:false });

  function f(k, v) { setForm(p => ({...p, [k]:v})); setError(""); setSuccess(""); }
  function switchMode(m) { setMode(m); setError(""); setSuccess(""); setCode(""); setAgreed(false); if (m === "register") setMarketingChoices({ email:false, whatsapp:false }); }

  async function getUsers() { return (await storage.get("snb_users")) || []; }

  async function handleRegister() {
    if (!form.firstName.trim()) return setError("Please enter your first name.");
    if (!form.lastName.trim()) return setError("Please enter your last name.");
    if (!/\S+@\S+\.\S+/.test(form.email)) return setError("Please enter a valid email address.");
    if (form.phone.replace(/\D/g,"").length < 10) return setError("Please enter a valid mobile number.");
    if (!isStrongPassword(form.password)) return setError(PASSWORD_RULE_MSG);
    if (form.password !== form.confirm) return setError("Passwords do not match.");
    if (!agreed) return setError("Please agree to the Privacy Policy and Terms & Conditions to continue.");
    setLoading(true);
    try {
      const users = await getUsers();
      if (users.find(u => u.email.toLowerCase() === form.email.trim().toLowerCase()))
        return setError("An account with that email already exists — please sign in.");
      const salt = generateSalt();
      const passwordHash = await hashPassword(form.password, salt);
      const user = { id:uid(), name:`${form.firstName.trim()} ${form.lastName.trim()}`, email:form.email.trim().toLowerCase(), phone:form.phone.trim(), passwordHash, salt, createdAt:new Date().toISOString() };
      await storage.createUser(user, marketingChoices, normaliseReferralCode(referralCode));
      clearReferralCode();
      // Send verification code — required before login is granted
      try {
        const code = genCode();
        await storage.set("vc_" + user.email, { code, exp: Date.now() + 900000 }); // 15 min expiry
        await callEdgeFunction("send-email", { type:"verify", to_email:user.email, to_name:user.name, code });
        // Notify admin (non-blocking — failure here doesn't prevent signup)
        callEdgeFunction("send-email", { type:"admin", user_name:user.name, user_email:user.email, user_phone:user.phone, signup_time:new Date().toLocaleString("en-GB") })
          .then(() => console.log("[SNB] Admin notified of new signup"))
          .catch(e => console.error("[SNB admin notify FAILED]:", e.message));
        setVEmail(user.email);
        setResetMode(false);
        switchMode("verify");
      } catch(e) {
        // Email send failed — show a clear message, do NOT log user in without verification
        const isConfig = e.message.includes("EDGE_NOT_CONFIGURED") || e.message.includes("404");
        setError(isConfig
          ? "Email service not set up yet. Please contact shams@snbhive.com to complete your registration."
          : "Couldn't send your verification email — please try again in a moment.");
      }
    } catch(e) { setError(e.message || "Something went wrong — please try again."); }
    finally { setLoading(false); }
  }

  async function handleLogin() {
    if (!/\S+@\S+\.\S+/.test(form.email)) return setError("Please enter a valid email address.");
    if (!form.password) return setError("Please enter your password.");
    const email = form.email.trim().toLowerCase();
    const lock = lockMsg(email);
    if (lock) return setError(lock);
    setLoading(true);
    try {
      const users = await getUsers();
      const user = users.find(u => u.email.toLowerCase() === email);
      if (!user) { recordFailure(email); return setError("No account found with that email address."); }
      const hash = await hashPassword(form.password, user.salt || "");
      if (user.passwordHash !== hash) { recordFailure(email); return setError("Incorrect password — please try again."); }
      clearAttempts(email);
      // Silently upgrade to salted hash on first login if old account
      if (!user.salt) {
        const ns = generateSalt(); const nh = await hashPassword(form.password, ns);
        await storage.set("snb_users", users.map(u => u.email===email ? {...u, salt:ns, passwordHash:nh} : u)).catch(()=>{});
      }
      // Password correct — require a fresh emailed code before granting
      // access, every time, for every account (not just new signups).
      const mfaCode = genCode();
      await storage.set("vc_" + user.email, { code: mfaCode, exp: Date.now() + 900000 });
      await callEdgeFunction("send-email", { type:"login_mfa", to_email:user.email, to_name:user.name, code:mfaCode });
      setVEmail(user.email);
      setResetMode(false);
      setLoginMfaMode(true);
      switchMode("verify");
    } catch (e) { setError(emailDeliveryError(e)); }
    finally { setLoading(false); }
  }

  async function handleForgot() {
    if (!/\S+@\S+\.\S+/.test(form.email)) return setError("Please enter a valid email address.");
    setLoading(true);
    try {
      const email = form.email.trim().toLowerCase();
      const code = genCode();
      await storage.set("vc_" + email, { code, exp: Date.now() + 900000 });
      // Send reset code to the entered email.
      // Security is enforced by the verification step — only the person
      // who receives the email can enter the correct code.
      await callEdgeFunction("send-email", { type:"reset", to_email:email, code });
      setVEmail(email);
      setResetMode(true);
      switchMode("verify");
    } catch(e) {
      const isConfig = e.message.includes("EDGE_NOT_CONFIGURED") || e.message.includes("404");
      setError(isConfig
        ? "Password reset emails are not set up yet. Contact shams@snbhive.com for help."
        : "Couldn't send reset email — please try again.");
    }
    finally { setLoading(false); }
  }

  async function handleVerify() {
    if (!code || code.length !== 6) return setError("Please enter the 6-digit code from your email.");
    setLoading(true);
    try {
      const stored = await storage.get("vc_" + verifyEmail);
      if (!stored || !stored.code) return setError("Code not found — please request a new one.");
      if (stored.exp < Date.now()) return setError("Code expired — please request a new one.");
      if (stored.code !== code) return setError("Incorrect code. Please try again.");
      await storage.remove("vc_" + verifyEmail);
      if (resetMode) {
        setResetMode(false);
        switchMode("new_password");
      } else if (loginMfaMode) {
        setLoginMfaMode(false);
        const users = await getUsers();
        const user = users.find(u => u.email === verifyEmail);
        if (user) {
          let verified = user;
          if (user.marketingEmailOptIn === true && !user.marketingEmailConfirmedAt) {
            try { verified = await storage.updateMarketingPreferences(user.id, { marketingEmailConfirmedAt:new Date().toISOString() }); }
            catch { console.error("[SNB] Marketing email activation deferred; account verification succeeded."); }
          }
          await storage.set("snb_welcome_pending", { email:user.email, code, expiresAt:Date.now() + 23 * 60 * 60 * 1000 });
          const s = { id:user.id, name:user.name, email:user.email, phone:user.phone, ...marketingSnapshot(verified), expiresAt: Date.now() + SESSION_DURATION_MS };
          await storage.set("snb_session", s); onAuth(s);
        }
      } else {
        const users = await getUsers();
        const user = users.find(u => u.email === verifyEmail);
        if (user) {
          let verified = user;
          if (user.marketingEmailOptIn === true && !user.marketingEmailConfirmedAt) {
            try { verified = await storage.updateMarketingPreferences(user.id, { marketingEmailConfirmedAt:new Date().toISOString() }); }
            catch { console.error("[SNB] Marketing email activation deferred; account verification succeeded."); }
          }
          await storage.set("snb_welcome_pending", { email:user.email, code, expiresAt:Date.now() + 23 * 60 * 60 * 1000 });
          const s = { id:user.id, name:user.name, email:user.email, phone:user.phone, ...marketingSnapshot(verified), expiresAt: Date.now() + SESSION_DURATION_MS };
          await storage.set("snb_session", s); onAuth(s);
        }
      }
    } catch(e) { if (!e.message.includes("code")) setError("Something went wrong — please try again."); }
    finally { setLoading(false); }
  }

  async function handleNewPassword() {
    if (!form.password || !isStrongPassword(form.password)) return setError(PASSWORD_RULE_MSG);
    if (form.password !== form.confirm) return setError("Passwords don\'t match.");
    setLoading(true);
    try {
      const users = await getUsers();
      const ns = generateSalt();
      const hash = await hashPassword(form.password, ns);
      await storage.set("snb_users", users.map(u => u.email===verifyEmail ? {...u, passwordHash:hash, salt:ns} : u));
      setSuccess("Password updated! Please sign in.");
      setForm(p => ({...p, email:verifyEmail, password:"", confirm:""}));
      switchMode("login");
    } catch { setError("Something went wrong — please try again."); }
    finally { setLoading(false); }
  }

  async function handleResendCode() {
    setLoading(true); setError("");
    try {
      const newCode = genCode();
      await storage.set("vc_" + verifyEmail, { code: newCode, exp: Date.now() + 900000 });
      const users = await getUsers();
      const user  = users.find(u => u.email === verifyEmail);
      if (resetMode) {
        await callEdgeFunction("send-email", { type:"reset", to_email:verifyEmail, code:newCode });
      } else if (loginMfaMode) {
        await callEdgeFunction("send-email", { type:"login_mfa", to_email:verifyEmail, to_name:user?.name||"", code:newCode });
      } else {
        await callEdgeFunction("send-email", { type:"verify", to_email:verifyEmail, to_name:user?.name||"", code:newCode });
      }
      setSuccess("New code sent — check your email.");
    } catch { setError("Could not resend. Make sure EmailJS is configured."); }
    finally { setLoading(false); }
  }

  return (
    <div className="snb-auth-screen flex flex-1 w-full flex-col items-center justify-center px-4 py-10">
      <div className="snb-auth-content w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center px-6 py-4 mb-3">
            <img className="snb-logo" src={LOGO} alt="SNB Hive" style={{ height:"160px" }} onError={e => { e.target.style.display = "none"; }}/>
          </div>
          <p className="ff-body text-sm text-stone-700">{BRAND.tagline}</p>
        </div>

        <div className="snb-auth-panel bg-white rounded-2xl border border-stone-200 p-6">

          {/* register / login */}
          {(mode==="register" || mode==="login") && (<>
            <h2 className="ff-display text-2xl font-semibold text-center mb-6" style={{ color:INK }}>
              {mode==="login" ? "Sign in" : "Create account"}
            </h2>
            <div className="flex flex-col gap-4">
              {mode==="register" && (
                <>
                  <div>
                    <label htmlFor="signup-first-name" className="ff-body text-sm font-medium text-stone-700">First Name <span style={{color:"#B3261E",marginLeft:"2px"}}>*</span></label>
                    <input id="signup-first-name" name="firstName" value={form.firstName} onChange={e=>f("firstName",e.target.value)} required
                      className="ff-body mt-1 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2"
                      autoComplete="given-name"/>
                  </div>
                  <div>
                    <label htmlFor="signup-last-name" className="ff-body text-sm font-medium text-stone-700">Last Name <span style={{color:"#B3261E",marginLeft:"2px"}}>*</span></label>
                    <input id="signup-last-name" name="lastName" value={form.lastName} onChange={e=>f("lastName",e.target.value)} required
                      className="ff-body mt-1 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2"
                      autoComplete="family-name"/>
                  </div>
                </>
              )}
              <div>
                <label htmlFor="auth-email" className="ff-body text-sm font-medium text-stone-700">
                  Email address<span style={{color:"#B3261E",marginLeft:"2px"}}>*</span>
                </label>
                <input id="auth-email" name="email" value={form.email} onChange={e=>f("email",e.target.value)} type="email"
                  className="ff-body mt-1 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2"
                  autoComplete="email"/>
              </div>
              {mode==="register" && (
                <div>
                  <label htmlFor="signup-phone" className="ff-body text-sm font-medium text-stone-700">Mobile number <span style={{color:"#B3261E",marginLeft:"2px"}}>*</span></label>
                  <input id="signup-phone" name="phone" value={form.phone} onChange={e=>f("phone",e.target.value)} type="tel" required
                    className="ff-body mt-1 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2"
                    autoComplete="tel"/>
                </div>
              )}
              <div>
                <label htmlFor="auth-password" className="ff-body text-sm font-medium text-stone-700">Password <span style={{color:"#B3261E",marginLeft:"2px"}}>*</span></label>
                <div className="relative mt-1">
                  <input id="auth-password" name="password" value={form.password} onChange={e=>f("password",e.target.value)} type={showPw?"text":"password"}
                    className={`ff-body w-full rounded-xl border border-stone-200 px-3 py-2.5 ${mode==="register" ? "pr-20" : "pr-10"} text-sm focus:outline-none focus:ring-2`}
                    autoComplete={mode==="register"?"new-password":"current-password"}
                    onKeyDown={e=>{if(e.key==="Enter"&&mode==="login")handleLogin();}}/>
                  <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    {mode==="register" && <PasswordRequirements/>}
                    <button type="button" onClick={()=>setShowPw(!showPw)} aria-label={showPw ? "Hide password" : "Show password"}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-stone-400 focus-visible:outline-none focus-visible:ring-2">
                      {showPw?<EyeOff size={16}/>:<Eye size={16}/>}
                    </button>
                  </div>
                </div>
              </div>
              {mode==="register" && (
                <div>
                  <label htmlFor="signup-confirm-password" className="ff-body text-sm font-medium text-stone-700">Confirm password <span style={{color:"#B3261E",marginLeft:"2px"}}>*</span></label>
                  <input id="signup-confirm-password" name="confirmPassword" value={form.confirm} onChange={e=>f("confirm",e.target.value)} type={showPw?"text":"password"} required
                    className="ff-body mt-1 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2"
                    autoComplete="new-password"/>
                </div>
              )}
              {mode==="register" && (
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)}
                    className="mt-0.5 rounded shrink-0"/>
                  <span className="ff-body text-xs text-stone-600 leading-relaxed">
                    I agree to the{" "}
                    <a href="/terms" target="_blank" className="underline hover:text-stone-800">Terms & Conditions</a>
                    {" "}and{" "}
                    <a href="/privacy" target="_blank" className="underline hover:text-stone-800">Privacy Policy</a>.
                    {" "}<span style={{color:"#B3261E"}}>*</span>
                  </span>
                </label>
              )}
              {mode === "register" && <div>
                <label htmlFor="signup-referral-code" className="ff-body text-sm font-medium text-stone-700">Referral code</label>
                <input id="signup-referral-code" value={referralCode} onChange={e=>{setReferralCode(e.target.value.toUpperCase());setError("");}} maxLength={30} autoCapitalize="characters" autoComplete="off"
                  className="ff-body mt-1 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm"/>
                <p className="ff-body mt-1 text-xs text-stone-500">Have a friend’s code? Add it here and you both earn a credit after your first monthly membership payment is confirmed. Leave blank if you don’t have one.</p>
              </div>}
              {mode === "register" && <MarketingChoices registration choices={marketingChoices} onChange={setMarketingChoices} disabled={loading}/>}
              {error   && <div className="ff-body text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</div>}
              {success && <div className="ff-body text-xs text-green-700 bg-green-50 rounded-lg px-3 py-2">{success}</div>}
              <button onClick={mode==="register"?handleRegister:handleLogin} disabled={loading}
                className="ff-body inline-flex items-center justify-center gap-2 font-semibold text-sm py-3 rounded-full transition disabled:opacity-50"
                style={{ backgroundColor:TEAL, color:"#fff" }}>
                {loading?<Loader2 size={15} className="animate-spin"/>:mode==="register"?"Create my account":"Sign in"}
                {!loading&&<ArrowRight size={15}/>}
              </button>
              {mode==="login" && (
                <button onClick={()=>switchMode("forgot")} className="ff-body text-xs text-stone-400 hover:text-stone-600 text-center mt-1">
                  Forgot your password?
                </button>
              )}
              <p className="ff-body text-sm text-stone-600 text-center">
                {mode==="login" ? "New to SNB Hive? " : "Already have an account? "}
                <button type="button" onClick={() => switchMode(mode==="login" ? "register" : "login")}
                  className="inline-flex min-h-11 items-center px-1 font-semibold underline underline-offset-2 rounded focus-visible:outline-none focus-visible:ring-2"
                  style={{ color:TEAL }}>
                  {mode==="login" ? "Register" : "Sign in"}
                </button>
              </p>
            </div>
          </>)}

          {/* forgot password */}
          {mode==="forgot" && (
            <div className="flex flex-col gap-4">
              <div className="text-center mb-1">
                <h3 className="ff-display font-semibold" style={{color:INK}}>Reset your password</h3>
                <p className="ff-body text-xs text-stone-500 mt-1">Enter your email and we'll send a reset code</p>
              </div>
              <div>
                <label htmlFor="reset-email" className="ff-body text-sm font-medium text-stone-700">Email address</label>
                <input id="reset-email" name="email" value={form.email} onChange={e=>f("email",e.target.value)} type="email"
                  className="ff-body mt-1 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2"
                  autoComplete="email"/>
              </div>
              {error   && <div className="ff-body text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</div>}
              {success && <div className="ff-body text-xs text-green-700 bg-green-50 rounded-lg px-3 py-2">{success}</div>}
              <button onClick={handleForgot} disabled={loading}
                className="ff-body inline-flex items-center justify-center gap-2 font-semibold text-sm py-3 rounded-full transition disabled:opacity-50"
                style={{ backgroundColor:TEAL, color:"#fff" }}>
                {loading?<Loader2 size={15} className="animate-spin"/>:<>Send reset code <ArrowRight size={15}/></>}
              </button>
              <button onClick={()=>switchMode("login")} className="ff-body text-xs text-stone-400 hover:text-stone-600 text-center">
                Back to sign in
              </button>
            </div>
          )}

          {/* verify email — signup or reset */}
          {mode==="verify" && (
            <div className="flex flex-col gap-4">
              <div className="text-center mb-1">
                <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3" style={{backgroundColor:"#E9F1EC"}}>
                  <Mail size={20} style={{color:TEAL}}/>
                </div>
                <h3 className="ff-display font-semibold" style={{color:INK}}>Check your email</h3>
                <p className="ff-body text-xs text-stone-500 mt-1">
                  We sent a 6-digit code to<br/><strong>{verifyEmail}</strong>
                </p>
              </div>
              <div>
                <label className="ff-body text-sm font-medium text-stone-700">Verification code</label>
                <input value={code} onChange={e=>{setCode(e.target.value.replace(/\D/g,"").slice(0,6));setError("");}}
                  type="text" inputMode="numeric" maxLength={6}
                  className="ff-body mt-1 w-full rounded-xl border border-stone-200 px-3 py-3 text-center tracking-[0.5em] text-lg font-semibold focus:outline-none focus:ring-2"
                  placeholder="000000"/>
              </div>
              {error   && <div className="ff-body text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</div>}
              {success && <div className="ff-body text-xs text-green-700 bg-green-50 rounded-lg px-3 py-2">{success}</div>}
              <button onClick={handleVerify} disabled={loading||code.length!==6}
                className="ff-body inline-flex items-center justify-center gap-2 font-semibold text-sm py-3 rounded-full transition disabled:opacity-50"
                style={{ backgroundColor:TEAL, color:"#fff" }}>
                {loading?<Loader2 size={15} className="animate-spin"/>:<>Verify <Check size={15}/></>}
              </button>
              <div className="flex items-center justify-between">
                <button onClick={handleResendCode} disabled={loading} className="ff-body text-xs text-stone-400 hover:text-stone-600">
                  Resend code
                </button>
                <button onClick={()=>{ setLoginMfaMode(false); switchMode(resetMode?"forgot":loginMfaMode?"login":"register"); }} className="ff-body text-xs text-stone-400 hover:text-stone-600">
                  Go back
                </button>
              </div>
            </div>
          )}

          {/* new password after reset */}
          {mode==="new_password" && (
            <div className="flex flex-col gap-4">
              <div className="text-center mb-1">
                <h3 className="ff-display font-semibold" style={{color:INK}}>Set a new password</h3>
              </div>
              <div>
                <label className="ff-body text-sm font-medium text-stone-700">New password</label>
                <div className="relative mt-1">
                  <input value={form.password} onChange={e=>f("password",e.target.value)} type={showPw?"text":"password"}
                    className="ff-body w-full rounded-xl border border-stone-200 px-3 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2"
                    placeholder="At least 10 characters, incl. a letter and a number" autoComplete="new-password"/>
                  <button onClick={()=>setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400">
                    {showPw?<EyeOff size={16}/>:<Eye size={16}/>}
                  </button>
                </div>
              </div>
              <div>
                <label className="ff-body text-sm font-medium text-stone-700">Confirm new password</label>
                <input value={form.confirm} onChange={e=>f("confirm",e.target.value)} type={showPw?"text":"password"}
                  className="ff-body mt-1 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2"
                  placeholder="Repeat password" autoComplete="new-password"/>
              </div>
              {error && <div className="ff-body text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</div>}
              <button onClick={handleNewPassword} disabled={loading}
                className="ff-body inline-flex items-center justify-center gap-2 font-semibold text-sm py-3 rounded-full transition disabled:opacity-50"
                style={{ backgroundColor:TEAL, color:"#fff" }}>
                {loading?<Loader2 size={15} className="animate-spin"/>:<>Update password <Check size={15}/></>}
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

/* ---- CLASS CARD
   - No pricing shown
   - Remaining capacity is kept private from regular users
   ---- */

function ClassCard({ cls, booked, onBook, bookingType, onWaitlist, tasterUsed = false, tasterIneligible = false, openingPayment = false }) {
  const Icon = ICONS[cls.icon] || Sparkles;
  const full = booked >= cls.capacity;
  const isMember = bookingType === "membership";
  const today = useBookingDay();
  const courseClosed = !!cls.courseDates && !upcomingBookingDates(cls.courseDates, today).length;
  const isWaitlist = cls.bookingKind === "waitlist";
  const isTaster = TASTER_MODE || ["taster", "paid_taster"].includes(cls.bookingKind);
  const isTbc = cls.tasterStatus === "tbc";
  const isBooked = !!bookingType;
  const canBookAnotherPayg = bookingType === "payg" || bookingType === "mix_match";
  const paymentsAvailable = isTaster || PAID_CLASS_IDS.has(cls.id) || isWaitlist || ["bank_transfer", "gocardless_course"].includes(cls.bookingKind);
  const isClosed =
    isTaster &&
    TASTERS_CLOSED &&
    !isBooked;

  const disabled =
    openingPayment || courseClosed || cls.bookingPaused || tasterUsed || tasterIneligible ||
    isTbc ||
    !paymentsAvailable ||
    (isBooked && !canBookAnotherPayg) ||
    (
      !isWaitlist &&
      (
        (full && !PAID_CLASS_IDS.has(cls.id)) ||
        isMember ||
        isClosed
      )
    );

  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-col gap-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
            style={{
              backgroundColor: cls.color + "1A",
            }}
          >
            <Icon
              size={20}
              style={{ color: cls.color }}
            />
          </div>

          <div>
            <h3
              className="ff-display text-lg font-semibold"
              style={{ color: INK }}
            >
              {cls.name}
            </h3>

            <p className="ff-body text-sm text-stone-500">
              {cls.tagline}
            </p>
          </div>
        </div>
      </div>

      <ClassSchedule cls={cls}>
        {isMember && !isTaster && (
          <Pill icon={Check}>
            <span style={{ color: TEAL }}>
              Member
            </span>
          </Pill>
        )}
      </ClassSchedule>

      {bookingType === "mix_match" && <Pill icon={Check}>Mix &amp; Match</Pill>}
      {cls.venue && (
        <a
          href={cls.venueMap}
          target="_blank"
          rel="noopener noreferrer"
          className="ff-body inline-flex items-center gap-1.5 text-xs text-stone-400 hover:text-stone-600 transition -mt-1"
        >
          <MapPin size={11}/>
          {cls.venue}
        </a>
      )}

      {cls.bookingKind !== "gocardless_course" && <ClassDetails cls={cls} today={today}/>}

      <div className="flex items-center justify-end pt-2 border-t border-stone-100 mt-auto">
        <button
          onClick={() => {
            if (isWaitlist) {
              onWaitlist(cls);
            } else {
              onBook(cls);
            }
          }}
          disabled={disabled}
          title={tasterIneligible ? "Zumba tasters are only for people who have not booked a PAYG or monthly Zumba class." : undefined}
          className="ff-body inline-flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-full transition disabled:cursor-not-allowed"
          style={{
            backgroundColor: courseClosed || cls.bookingPaused || tasterUsed || tasterIneligible || isTbc
              ? "#E3DFD3"
              : isBooked && !canBookAnotherPayg
                ? "#D4EBD9"
                : !isWaitlist && ((full && !PAID_CLASS_IDS.has(cls.id)) || isClosed)
                  ? "#E3DFD3"
                  : TEAL,
            color: courseClosed || cls.bookingPaused || tasterUsed || tasterIneligible || isTbc
              ? "#8A8478"
              : isBooked && !canBookAnotherPayg
                ? "#2D6B40"
                : !isWaitlist && ((full && !PAID_CLASS_IDS.has(cls.id)) || isClosed)
                  ? "#8A8478"
                  : "#FFF",
            opacity: disabled ? 0.85 : 1,
          }}
        >
          {openingPayment ? "Opening payment…" : courseClosed ? "Course finished" : cls.bookingPaused ? "Book" : tasterUsed ? "Taster already booked" : !paymentsAvailable
            ? "Coming soon"
            : isTbc
            ? "TBC"
            : isBooked && !canBookAnotherPayg
              ? isWaitlist
                ? "On waiting list"
                : "Booked"
              : !isWaitlist && full && !PAID_CLASS_IDS.has(cls.id)
                ? "Full"
                : isClosed
                  ? "Tasters closed"
                  : isWaitlist
                    ? "Join October waiting list"
                    : canBookAnotherPayg
                      ? "Book another lesson"
                    : isTaster
                      ? "Book taster"
                      : "Book"}

          {!disabled && (
            <ArrowRight size={14}/>
          )}
        </button>
      </div>
    </div>
  );
}

async function openSinglePaymentCheckout(booking, date = booking.bookingDate) {
  const result = await callEdgeFunction("gocardless-checkout", {
    booking_id: booking.id, session_id: booking.sessionId, plan: isGoCardlessCourse(booking) ? "course" : "taster",
    booking_date: date,
    return_url: `${window.location.origin}/payment-complete?booking_id=${encodeURIComponent(booking.id)}`,
    exit_url: `${window.location.origin}/`,
  });
  if (!result?.authorisation_url) throw new Error("Checkout URL was not returned");
  if (isGoCardlessTaster(booking) && date !== booking.bookingDate && result.booking_date !== date) {
    throw new Error("Your new lesson date could not be confirmed. Please refresh and retry before continuing to payment.");
  }
  window.location.assign(result.authorisation_url);
}

function TasterCard({ classes, bookings, onBook, admin = false, currentUser, bookingForm = false, busy = false, onAddMember }) {
  const now = useBookingTime();
  const today = bookingToday(now);
  const [classId, setClassId] = useState(classes[0]?.id);
  const [date, setDate] = useState("");
  const cls = classes.find(item => item.id === classId) || classes[0];
  if (!cls) return null;
  const dates = classBookingSchedule(cls, now);
  const previous = currentUser ? userTasterBooking(bookings, currentUser, cls.id) : null;
  const preferredDate = previous && !tasterBookingUsed(previous) && dates.includes(previous.bookingDate) ? previous.bookingDate : dates[0];
  const selectedDate = dates.includes(date) ? date : preferredDate;
  const prefix = admin ? "admin-taster" : "taster";
  const registrations = bookings.filter(booking => booking.sessionId === cls.id && isTasterBooking(booking) &&
    booking.status !== "cancelled" && bookingMatchesClassDate(booking, selectedDate));
  const full = dates.length > 0 && bookings.filter(booking => booking.sessionId === cls.id &&
    bookingIsClassRegistration(booking) && bookingMatchesClassDate(booking, selectedDate)).length >= cls.capacity;
  if (!admin && !bookingForm) return (
    <section aria-label="Tasters" className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-col gap-4 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: "#FBF3E3" }}>
          <Sparkles size={20} style={{ color: GOLD }}/>
        </div>
        <div>
          <h3 className="ff-display text-lg font-semibold" style={{ color: INK }}>Tasters</h3>
          <p className="ff-body text-sm text-stone-500">Discover a new class</p>
        </div>
      </div>
      <p className="ff-body text-sm text-stone-600">Try something new with a one-off taster session.</p>
      <a href={cls.venueMap} target="_blank" rel="noopener noreferrer" className="ff-body text-xs text-stone-400">{cls.venue}</a>
      <div className="flex justify-end pt-2 border-t border-stone-100 mt-auto">
        <button onClick={() => onBook()} className="ff-body inline-flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-full" style={{ backgroundColor: TEAL, color: "#fff" }}>
          Book<ArrowRight size={14}/>
        </button>
      </div>
    </section>
  );
  return (
    <section aria-label="Tasters" className={bookingForm ? "flex flex-col gap-4" : "bg-white rounded-2xl border border-stone-200 p-5 flex flex-col gap-4 shadow-sm"}>
      <div className="flex items-start gap-3">
        <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: "#FBF3E3" }}>
          <Sparkles size={20} style={{ color: GOLD }}/>
        </div>
        <div>
          <h3 className="ff-display text-lg font-semibold" style={{ color: INK }}>Tasters</h3>
          <p className="ff-body text-sm text-stone-500">Try a class for £5</p>
        </div>
      </div>
      <p className="ff-body text-sm text-stone-600">Pay as you go. One taster per class, even after cancellation.</p>
      <label className="ff-body text-sm font-medium text-stone-700" htmlFor={`${prefix}-class`}>Taster class
        <select id={`${prefix}-class`} disabled={busy} value={cls.id} onChange={event => { setClassId(event.target.value); setDate(""); }}
          className="mt-1.5 block w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm font-normal">
          {classes.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <ClassSchedule cls={cls}/>
      <p className="ff-body text-sm text-stone-600">{cls.venue}</p>
      {admin ? (
        <label className="ff-body text-sm font-medium text-stone-700" htmlFor={`${prefix}-date`}>Taster date
          <select id={`${prefix}-date`} value={selectedDate || ""} onChange={event => setDate(event.target.value)}
            className="mt-1.5 block w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm font-normal">
            {dates.map(value => <option key={value} value={value}>{formatBookingDate(value)}</option>)}
          </select>
        </label>
      ) : (
        <fieldset className="rounded-xl border border-stone-200 p-3.5">
          <legend className="ff-body px-1 text-sm font-medium text-stone-700">Choose your taster date</legend>
          <div className="flex flex-col gap-2">
            {dates.map(value => <label key={value} className="ff-body flex items-center gap-2.5 rounded-lg bg-stone-50 px-3 py-2 text-sm cursor-pointer">
              <input disabled={busy} type="radio" name="taster-card-date" value={value} checked={selectedDate === value} onChange={() => setDate(value)}/>
              <span>{formatBookingDate(value)}</span>
            </label>)}
          </div>
        </fieldset>
      )}
      {admin ? (
        <div className="ff-body border-t border-stone-100 pt-3 text-sm">
          <button disabled={busy || full || !selectedDate} onClick={() => onAddMember({ session:cls, date:selectedDate, kind:"taster" })} className="mb-3 rounded-full bg-[#1F4A42] text-white px-4 py-2 text-sm disabled:opacity-50">{full ? "Class full" : "Add member"}</button>
          <p className="font-semibold text-stone-600 mb-2">Taster registrations ({registrations.length})</p>
          {registrations.length === 0 ? <p className="text-stone-400">No taster bookings for this date.</p> :
            registrations.map(booking => <div key={booking.id} className="flex flex-wrap items-center justify-between gap-2 py-2 border-t border-stone-100">
              <div><p style={{ color: INK }}>{booking.name}</p><p className="text-xs text-stone-400 break-all">{booking.email}</p></div>
              <StatusBadge status={booking.status}/>
            </div>)}
        </div>
      ) : (
        <div className="flex items-center justify-between pt-2 border-t border-stone-100 mt-auto">
          <p className="ff-body text-sm font-semibold" style={{ color: INK }}>£5.00 per taster</p>
          <button disabled={busy || !selectedDate || full} onClick={() => onBook(cls, selectedDate)}
            className="ff-body inline-flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-full disabled:opacity-50"
            style={{ backgroundColor: TEAL, color: "#fff" }}>
            {busy ? "Opening secure payment…" : full ? "Class full" : "Continue to payment"}<ArrowRight size={14}/>
          </button>
        </div>
      )}
    </section>
  );
}

function SelfDefenceBookingModal({ session, booked, busy, error, onBook, onClose }) {
  const dialog = useRef(null);
  const [places, setPlaces] = useState("1");
  const now = useBookingTime();
  const quote = selfDefenceQuote(Number(places), now);
  const earlyBird = selfDefenceQuote(1, now).earlyBird;
  const remaining = Math.max(0, Math.min(SELF_DEFENCE_CAPACITY, session.capacity - booked));
  const validPlaces = !!quote && Number(places) <= remaining;
  const available = validPlaces && classBookingSchedule(session, now).length > 0;
  useEffect(() => {
    const element = dialog.current;
    const trigger = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    element.showModal();
    return () => {
      element.close();
      document.body.style.overflow = overflow;
      requestAnimationFrame(() => { if (trigger?.isConnected) trigger.focus(); });
    };
  }, []);
  return (
    <dialog ref={dialog} aria-labelledby="self-defence-booking-title"
      onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}
      className="ff-body m-auto w-[calc(100%-2rem)] max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl border border-stone-200 bg-white p-5 shadow-xl backdrop:bg-black/40">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 id="self-defence-booking-title" className="ff-display text-xl font-semibold" style={{ color: INK }}>Book Self Defence</h2>
        <button type="button" aria-label="Close Self Defence booking" onClick={onClose} disabled={busy} className="text-stone-400 disabled:opacity-50"><X size={20}/></button>
      </div>
      <div className="flex flex-col gap-4">
        <p className="text-sm text-stone-600">{session.description}</p>
        <ClassSchedule cls={session}/>
        <a href={session.venueMap} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs text-stone-500">
          <MapPin size={12}/>{session.venue}
        </a>
        <ClassDetails cls={session} today={bookingToday(now)}/>
        <label className="text-sm font-medium text-stone-700">Places
          <input type="number" inputMode="numeric" min="1" max={remaining} step="1" required
            aria-label="Self Defence places" aria-invalid={!validPlaces}
            value={places} onChange={event => setPlaces(event.target.value)} disabled={busy || !remaining}
            className="mt-1 block w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm"/>
        </label>
        <p aria-live="polite" className="text-sm font-semibold" style={{ color: INK }}>{validPlaces ? `£${(quote.amount / 100).toFixed(2)} total` : "Enter a valid number of places to see the total."}</p>
        {earlyBird ? <div className="text-xs text-stone-500 space-y-1">
          <p>Early bird: £80 for 1 place or £150 for 2. Offer ends 31 October 2026.</p>
        </div> : <p className="text-xs text-stone-500">£90 per place for the full three-week course.</p>}
        {!available && <p role="alert" className="text-sm text-red-600">{remaining ? "Please enter a valid number of places and check the course dates." : "This course is full."}</p>}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button type="button" onClick={() => { if (available) onBook(session, Number(places), quote.amount); }} disabled={busy || !available}
          className="inline-flex items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-semibold text-white disabled:opacity-50" style={{ backgroundColor: TEAL }}>
          {busy ? "Opening payment…" : "Continue to payment"}<ArrowRight size={14}/>
        </button>
      </div>
    </dialog>
  );
}

function TasterBookingModal({ classes, bookings, currentUser, onConfirm, onClose }) {
  const attempts = useRef(new Map());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const { requestPolicy, policyDialog } = useCheckoutPolicy();
  async function confirm(session, date) {
    if (saving) return;
    setSaving(true); setError("");
    let booking = attempts.current.get(session.id) || userTasterBooking(bookings, currentUser, session.id);
    try {
      if (!await requestPolicy()) return;
      if (!classBookingSchedule(session).includes(date)) throw new Error("This date is no longer available. Choose an upcoming date.");
      if (tasterBookingUsed(booking)) throw new Error("You have already booked a taster for this class.");
      if (!booking) {
        const id = uid();
        booking = { id, paymentGroupId: id, type: "class", sessionId: session.id,
          sessionName: `${session.name} Taster`, bookingDate: date,
          userId: currentUser.id, name: currentUser.name, email: currentUser.email, phone: currentUser.phone,
          plan: "Taster (GoCardless)", amount: TASTER_AMOUNT / 100, status: "pending_payment", createdAt: new Date().toISOString() };
        await onConfirm(booking);
        attempts.current.set(session.id, booking);
      }
      await openSinglePaymentCheckout(booking, date);
    } catch (error) {
      setError(`${checkoutErrorDetail(error)} Please retry here to complete payment. Your place has not been confirmed.`);
    } finally { setSaving(false); }
  }
  return (
    <div data-app-update-block className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="taster-booking-title" className="ff-body bg-white rounded-t-3xl sm:rounded-3xl w-full sm:max-w-md max-h-[92vh] overflow-y-auto p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <h4 id="taster-booking-title" className="ff-display text-xl font-semibold" style={{ color: INK }}>Book a taster</h4>
          <button aria-label="Close taster booking" onClick={onClose} disabled={saving} className="text-stone-400"><X size={20}/></button>
        </div>
        <TasterCard classes={classes} bookings={bookings} currentUser={currentUser} bookingForm busy={saving} onBook={confirm}/>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {policyDialog}
      </div>
    </div>
  );
}

/* ---- WAITLIST CONFIRMATION MODAL ---- */

function WaitlistConfirmationModal({ session, onClose }) {
  return (
    <div data-app-update-block className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4">
      <div className="ff-body bg-white rounded-t-3xl sm:rounded-3xl w-full sm:max-w-md max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-100">
          <div className="w-5"/>
          <h4 className="font-semibold text-sm text-stone-700">{session.name}</h4>
          <button onClick={onClose} className="text-stone-400" aria-label="Close confirmation">
            <X size={20}/>
          </button>
        </div>

        <div className="p-5 flex flex-col items-center text-center gap-4 py-8">
          <div className="w-14 h-14 rounded-full flex items-center justify-center" style={{ backgroundColor:"#E9F1EC" }}>
            <Check size={26} style={{ color:TEAL }}/>
          </div>
          <div>
            <h4 className="ff-display text-xl font-semibold" style={{ color:INK }}>You're on the waiting list!</h4>
            <p className="ff-body text-sm text-stone-500 mt-1">
              Your place has been registered for <strong>{session.name}</strong>.
            </p>
          </div>
          <div className="w-full rounded-xl bg-stone-50 px-4 py-3 text-sm text-stone-600 text-left">
            <p><span className="font-medium">Class:</span> {session.name}</p>
            <p className="mt-1"><span className="font-medium">When:</span> {session.day} · {session.time}</p>
            {session.venue && (
              <p className="mt-1">
                <span className="font-medium">Venue:</span>{" "}
                <a href={session.venueMap} target="_blank" rel="noopener noreferrer"
                  className="underline hover:text-stone-800">{session.venue}</a>
              </p>
            )}
          </div>
          <p className="text-xs text-stone-400">We'll contact you when booking opens or if a place becomes available.</p>
          <button onClick={onClose}
            className="w-full inline-flex items-center justify-center font-semibold text-sm py-3 rounded-full"
            style={{ backgroundColor:TEAL, color:"#fff" }}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
/* ---- RETREAT CARD — same capacity ring logic ---- */

function RetreatCard({ retreat, booked, onBook, isSignedUp }) {
  const full = booked >= retreat.capacity;
  const spotsLeft = Math.max(retreat.capacity - booked, 0);
  const showRing = !isSignedUp && spotsLeft <= 5;

  return (
    <div className="rounded-2xl p-6 flex flex-col gap-4 shadow-sm text-white relative overflow-hidden" style={{ backgroundColor:TEAL }}>
      <svg aria-hidden="true" className="absolute inset-0 opacity-[0.07]" width="100%" height="100%" preserveAspectRatio="none">
        <defs>
          <pattern id="lattice" width="34" height="34" patternUnits="userSpaceOnUse">
            <path d="M17 0 L34 17 L17 34 L0 17 Z" fill="none" stroke="white" strokeWidth="1"/>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#lattice)"/>
      </svg>

      <div className="relative flex items-start justify-between gap-3">
        <div>
          <Pill icon={Sparkles}><span className="text-stone-600">Retreat</span></Pill>
          <h3 className="ff-display text-2xl font-semibold mt-2">{retreat.name}</h3>
        </div>
        {showRing && <CapacityRing booked={booked} capacity={retreat.capacity} color={GOLD}/>}
      </div>

      <div className="relative flex flex-wrap gap-2">
        <Pill icon={MapPin}><span className="text-stone-600">{retreat.location}</span></Pill>
        <Pill icon={Calendar}><span className="text-stone-600">{retreat.dates}</span></Pill>
        {isSignedUp && <Pill icon={Check}><span style={{ color:TEAL }}>You're booked</span></Pill>}
      </div>

      <div className="relative flex items-center justify-between pt-3 border-t border-white/15">
        <div className="ff-body text-sm text-white/85">
          <span className="font-semibold text-white">£{retreat.price}</span> total · £{retreat.deposit} deposit to secure
        </div>
        <button onClick={() => onBook(retreat)} disabled={full}
          className="ff-body inline-flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-full transition disabled:opacity-50"
          style={{ backgroundColor:full?"rgba(255,255,255,0.2)":GOLD, color:full?"#fff":INK }}>
          {full ? "Full" : "Reserve a spot"}{!full && <ArrowRight size={14}/>}
        </button>
      </div>
    </div>
  );
}

/* ---- BOOKING MODAL
   - Details pre-filled from logged-in user
   - Zumba / BoxFit monthly membership
   - PAYG £10
   - 5-minute hold (not 30)
   ---- */

function BookingModal({ session, type, currentUser, bookings, onClose, onConfirm, onPaymentFailure }) {
  const { requestPolicy, policyDialog } = useCheckoutPolicy();
  const isPaidTaster = session.bookingKind === "paid_taster";
  const isBankTransfer = isPaidTaster || session.bookingKind === "bank_transfer";
  const isTaster = !isPaidTaster && !isBankTransfer && type === "class" && (TASTER_MODE || session.bookingKind === "taster");
  const previousTaster = isPaidTaster ? userTasterBooking(bookings, currentUser, session.id) : null;
  const [step, setStep]           = useState(1);
  const [plan, setPlan]           = useState(type==="class" ? "payg" : "deposit");
  const [activities, setAct]      = useState(1);
  const [selectedClasses, setSel] = useState([session.id]);
  const [saving, setSaving]       = useState(false);
  const [bankRef, setBankRef]     = useState("");
  const [error, setError]         = useState("");
  const [emailNotice, setEmailNotice] = useState("");
  const now = useBookingTime();
  const today = bookingToday(now);
  const availableDates = classBookingSchedule(session, now);
  const [mixMonth, setMixMonth] = useState(() => mixMatchMonths(now)[0] || "");
  const [mixSelection, setMixSelection] = useState({ zumba:[], boxfit:[] });
  const isMixMatch = plan === "mix_match";
  const mixIssue = mixMatchSelectionIssue(mixSelection, mixMonth, now);

  function changeMixMonth(month) { setMixMonth(month); setMixSelection({ zumba:[], boxfit:[] }); }
  useEffect(() => {
    if (!mixMatchMonths(now).includes(mixMonth)) { changeMixMonth(mixMatchMonths(now)[0] || ""); return; }
    setMixSelection(previous => Object.fromEntries(MIX_MATCH_CLASS_IDS.map(id =>
      [id, previous[id].filter(date => mixMatchDates(id, mixMonth, now).includes(date))])));
  }, [now, mixMonth]);
  const [selectedDates, setSelectedDates] = useState([previousTaster?.bookingDate && availableDates.includes(previousTaster.bookingDate) ? previousTaster.bookingDate : availableDates[0]]);

  useEffect(() => {
    setSelectedDates(current => {
      const remaining = current.filter(date => availableDates.includes(date));
      return remaining.length ? remaining : availableDates.slice(0, 1);
    });
  }, [now, session.id]);

  function toggleDate(date) {
    setSelectedDates(current => current.includes(date)
      ? (current.length === 1 ? current : current.filter(value => value !== date))
      : [...current, date]);
  }

  function toggleClass(id) {
    if (id === session.id) return; // primary class always stays selected
    setSel(prev => prev.includes(id)
      ? prev.filter(x => x !== id)
      : prev.length < activities ? [...prev, id] : prev
    );
  }

  // Reset selected classes when activity count changes
  function changeActivities(n) {
    setAct(n);
    setSel([session.id]); // keep primary, clear extras
  }

  const needsClassPicker = plan === "membership" && activities === 2;
  const pickerReady      = !needsClassPicker || selectedClasses.length === 2;

  const monthlyMembershipAmount = MEMBERSHIP_TIERS.find(t=>t.activities===activities)?.price;
  const membershipStartDate = new Date(`${selectedDates[0]}T12:00:00Z`);
  const firstMembershipAmount = proratedMembershipAmount(membershipStartDate, monthlyMembershipAmount * 100) / 100;
  const amount = isPaidTaster ? TASTER_AMOUNT / 100 : isBankTransfer ? session.price : type==="class"
    ? (plan==="payg" ? PAYG_PRICE * selectedDates.length : isMixMatch ? MIX_MATCH_AMOUNT / 100 : firstMembershipAmount)
    : (plan==="deposit" ? session.deposit : session.price);

  const bankBookingDates = isPaidTaster ? selectedDates : upcomingBookingDates(session.courseDates || [], today);

  async function handleConfirm() {
    let pendingBookingId = null;
    if (saving) return;
    if (isPaidTaster && TASTERS_CLOSED) return setError("Zumba tasters are no longer available.");
    if (session.bookingPaused) return setError("Booking opens when dates and times are confirmed.");
    if (isPaidTaster && tasterBookingUsed(previousTaster)) return setError("You have already booked your Zumba taster. Only one taster is available per class, even after cancellation.");
    if (isPaidTaster && userHasBookedRegularClass(bookings, currentUser, session.id)) return setError("Zumba tasters are only for people who have not booked a PAYG or monthly Zumba class.");
    if (isMixMatch && mixMatchSelectionIssue(mixSelection, mixMonth)) return setError(mixMatchSelectionIssue(mixSelection, mixMonth));
    const currentDates = classPaymentConfig(session.id)?.dates || availableDates;
    if (type === "class" && !isMixMatch && !isTaster && (!isBankTransfer || isPaidTaster) &&
        (!selectedDates.length || selectedDates.some(date => !currentDates.includes(date)))) {
      return setError("Please choose an available lesson date.");
    }
    if (isBankTransfer && !bankBookingDates.length) return setError("There are no upcoming course dates available.");
    if (type === "class" && !isBankTransfer && !isTaster) {
      if (!await requestPolicy()) return;
      if (isMixMatch ? mixMatchSelectionIssue(mixSelection, mixMonth) : selectedDates.some(date => !classBookingSchedule(session).includes(date))) {
        return setError("Please choose an available lesson date.");
      }
    }
    if (isBankTransfer) {
      setSaving(true); setError("");
      try {
        const bookingId = uid();
        const bankPlan = isPaidTaster ? "Taster (bank transfer)" : "Course (bank transfer)";
        await onConfirm({ id:bookingId, sessionId:session.id, sessionName:session.name, type:"class",
          userId:currentUser.id, name:currentUser.name, email:currentUser.email, phone:currentUser.phone,
          plan:bankPlan, amount, status:"pending_payment",
          bookingDate:bankBookingDates[0], createdAt:new Date().toISOString() });
        try {
          await callEdgeFunction("send-email", { type:"bank_transfer_booking", booking_id:bookingId,
            to_email:currentUser.email, to_name:currentUser.name, user_name:currentUser.name,
            user_email:currentUser.email, user_phone:currentUser.phone, session_name:session.name,
            plan:bankPlan, amount, status:"Awaiting bank transfer",
            booking_dates:bankBookingDates.map(formatBookingDate).join(", "), time:session.time, venue:session.venue });
        } catch {
          setEmailNotice("Your booking is saved, but we couldn't send the emails. Please contact Shams@snbhive.com for confirmation.");
        }
        setStep(2);
      } catch (error) {
        const message = String(error?.message || "");
        setError(message.includes("Zumba tasters are only") || message.includes("Only one lifetime taster") ? message : "Couldn't save your booking — please try again.");
      }
      finally { setSaving(false); }
      return;
    }
    // ── TASTER MODE — no payment, instant confirmation ──
    if (isTaster) {
      setSaving(true); setError("");
      try {
        await onConfirm({
          id: uid(), sessionId: session.id, sessionName: session.name, type,
          userId: currentUser.id, name: currentUser.name,
          email: currentUser.email, phone: currentUser.phone,
          plan: "Taster", amount: 0,
          status: "confirmed", createdAt: new Date().toISOString(),
        });
        // Send confirmation email with calendar invite (non-blocking)
        callEdgeFunction("send-email", {
          type: "confirm_taster", session_id:session.id,
          to_email: currentUser.email, to_name: currentUser.name,
          session_name: session.name, day: session.day, time: session.time,
          venue: session.venue || "", what_to_bring: session.whatToBring || "",
          ics_start: session.icsStart, ics_end: session.icsEnd,
        }).catch(() => {});
        callEdgeFunction("send-email", {
          type: "admin_booking",
          user_name: currentUser.name, user_email: currentUser.email,
          user_phone: currentUser.phone, session_name: session.name,
          plan: "Free taster", amount: "0", status: "confirmed",
          booked_at: new Date().toLocaleString("en-GB"),
        }).catch(error => console.error("[SNB booking admin notify FAILED]:", error.message));
        setStep(2);
      } catch { setError("Couldn't save your booking — please try again."); }
      finally { setSaving(false); }
      return;
    }

    // ── FULL BOOKING MODE ──────────────────────────────────────────────
    if (needsClassPicker && selectedClasses.length < 2) {
      return setError("Please choose your second class before continuing.");
    }
    setSaving(true); setError("");
    try {
      const planLabel = type==="class"
        ? (plan==="payg" ? "Pay as you go" : isMixMatch ? MIX_MATCH_PLAN : `Membership — ${activities} class${activities>1?"es":""}`)
        : (plan==="deposit" ? "Deposit (bank transfer)" : "Paid in full (bank transfer)");

      const base = {
        type, userId: currentUser.id, name: currentUser.name,
        email: currentUser.email, phone: currentUser.phone,
        // Keep the pre-authorisation status compatible with checkout functions
        // deployed before pending_checkout was introduced. The row is still
        // hidden until the webhook attaches a GoCardless payment reference.
        plan: planLabel, status: "pending_payment", createdAt: new Date().toISOString(),
      };

      let bookingId = null;
      if (isMixMatch) {
        const paymentGroupId = uid();
        bookingId = paymentGroupId; pendingBookingId = paymentGroupId;
        const chosen = [session.id, ...MIX_MATCH_CLASS_IDS.filter(id => id !== session.id)].flatMap(id =>
          [...mixSelection[id]].sort().map(bookingDate => ({ id, bookingDate })));
        await onConfirm(chosen.map(({ id, bookingDate }, index) => ({
          ...base, id:index === 0 ? paymentGroupId : uid(), paymentGroupId, bookingDate,
          sessionId:id, sessionName:classPaymentConfig(id).name, amount:index === 0 ? amount : 0,
        })));
      } else if (plan === "membership" && activities === 2) {
        const classes = DEFAULT_CLASSES.filter(c => selectedClasses.includes(c.id));
        const paymentGroupId = uid();
        bookingId = paymentGroupId;
        pendingBookingId = paymentGroupId;
        for (let i = 0; i < classes.length; i++) {
          const cls = classes[i];
          await onConfirm({
            ...base, id: i === 0 ? paymentGroupId : uid(), paymentGroupId,
            sessionId: cls.id, sessionName: cls.name,
            amount: cls.id === session.id ? amount : 0,
          });
        }
      } else if (type === "class" && plan === "payg") {
        const paymentGroupId = uid();
        bookingId = paymentGroupId;
        pendingBookingId = paymentGroupId;
        await onConfirm(selectedDates.map((bookingDate, index) => ({
          ...base,
          id: index === 0 ? paymentGroupId : uid(),
          sessionId: session.id,
          sessionName: session.name,
          bookingDate,
          paymentGroupId,
          amount: PAYG_PRICE,
        })));
      } else {
        bookingId = uid();
        pendingBookingId = bookingId;
        // Use the same payment-group contract as PAYG for memberships. This
        // lets checkout and the webhook find the provisional row consistently,
        // while bookingIsActive waits for completed payment setup.
        const paymentGroupId = type === "class" ? bookingId : null;
        // A short, unique reference the person includes on their bank
        // transfer, so it can be matched back to this booking manually.
        const ref = type === "retreat" ? bookingId.slice(0, 8).toUpperCase() : null;
        const membershipDates = membershipDatesFrom(selectedDates[0], classDatesInMonth(session.id, selectedDates[0]));
        await onConfirm(type === "class" && plan === "membership"
          ? membershipDates.map((bookingDate, index) => singleMembershipBooking({
              base,
              bookingId: index === 0 ? bookingId : uid(),
              session,
              amount: index === 0 ? amount : 0,
              bookingDate,
              paymentGroupId: bookingId,
            }))
          : {
              ...base, id: bookingId,
              sessionId: session.id, sessionName: session.name,
              amount,
              ...(type === "class" ? { bookingDate: selectedDates[0], paymentGroupId } : {}),
              ...(ref ? { bankRef: ref } : {}),
            });
        if (ref) setBankRef(ref);
      }

      if (type === "class") {
        const checkout = await callEdgeFunction("gocardless-checkout", {
          booking_id: bookingId,
          plan,
          session_id: session.id,
          return_url: `${window.location.origin}/payment-complete?booking_id=${encodeURIComponent(bookingId)}`,
          exit_url: `${window.location.origin}/`,
        });
        if (!checkout?.authorisation_url) throw new Error("Checkout URL was not returned");
        window.location.assign(checkout.authorisation_url);
        return;
      }
      setStep(2);
    } catch (err) {
      if (pendingBookingId) {
        try { await onPaymentFailure?.(pendingBookingId); }
        catch (cleanupError) { console.error("[checkout cleanup FAILED]:", cleanupError.message); }
      }
      const detail = checkoutErrorDetail(err);
      setError(`Couldn't start GoCardless checkout. No payment was taken — ${detail}`);
    }
    finally { setSaving(false); }
  }

  return (
    <div data-app-update-block className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4">
      {policyDialog}
      <div className="ff-body bg-white rounded-t-3xl sm:rounded-3xl w-full sm:max-w-md max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 bg-white flex items-center justify-between px-5 py-4 border-b border-stone-100">
          {step > 1 && step < 2
            ? <button onClick={() => setStep(s=>s-1)} className="text-stone-400"><ChevronLeft size={20}/></button>
            : <div className="w-5"/>}
          <h4 className="font-semibold text-sm text-stone-700">{session.name}</h4>
          <button onClick={onClose} className="text-stone-400" aria-label="Close booking"><X size={20}/></button>
        </div>

        <div className="p-5">
          {step === 1 && isTaster && (
            <div className="flex flex-col gap-5">
              <div className="rounded-xl border border-stone-100 p-4 flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: (ICONS[DEFAULT_CLASSES.find(c=>c.id===session.id)?.icon] ? DEFAULT_CLASSES.find(c=>c.id===session.id)?.color : TEAL) + "1A" }}>
                  <Sparkles size={16} style={{ color: TEAL }}/>
                </div>
                <div>
                  <p className="font-semibold text-sm" style={{ color:INK }}>{session.name}</p>
                  <p className="text-xs text-stone-500 mt-0.5">{session.day} · {session.time}</p>
                  <p className="text-xs text-stone-400 mt-1">Free taster session — come and give it a try</p>
                </div>
              </div>
              {error && <p className="text-xs text-red-600">{error}</p>}
              <button onClick={handleConfirm} disabled={saving}
                className="inline-flex items-center justify-center gap-1.5 font-semibold text-sm py-3 rounded-full transition"
                style={{ backgroundColor:TEAL, color:"#fff" }}>
                {saving ? <Loader2 size={15} className="animate-spin"/> : <>Confirm taster booking <Check size={15}/></>}
              </button>
            </div>
          )}

          {step === 1 && !isTaster && !isBankTransfer && (
            <div className="flex flex-col gap-4">
              {type==="class" ? (<>
                <label className="text-sm font-medium text-stone-700">Choose your {session.name} payment option</label>
                <button onClick={() => setPlan("payg")} className="text-left rounded-xl border-2 p-3.5 transition"
                  style={{ borderColor:plan==="payg"?TEAL:"#E7E2D5" }}>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">Pay as you go</span>
                    {plan==="payg" && <Check size={16} style={{ color:TEAL }}/>}
                  </div>
                  <p className="text-xs text-stone-500 mt-0.5">£{PAYG_PRICE.toFixed(2)} per session</p>
                </button>
                {plan==="payg" && (
                  <fieldset className="rounded-xl border border-stone-200 p-3.5">
                    <legend className="px-1 text-sm font-medium text-stone-700">Choose one or more lesson dates</legend>
                    <div className="flex flex-col gap-2">
                      {availableDates.map(date => (
                        <label key={date} className="flex items-center gap-2.5 rounded-lg bg-stone-50 px-3 py-2 text-sm cursor-pointer">
                          <input type="checkbox" value={date} checked={selectedDates.includes(date)} onChange={() => toggleDate(date)}/>
                          <span>{formatBookingDate(date)}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}
                <button onClick={() => setPlan("membership")} className="text-left rounded-xl border-2 p-3.5 transition"
                  style={{ borderColor:plan==="membership"?TEAL:"#E7E2D5" }}>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">Monthly membership</span>
                    {plan==="membership" && <Check size={16} style={{ color:TEAL }}/>}
                  </div>
                  <p className="text-xs text-stone-500 mt-0.5">£{monthlyMembershipAmount.toFixed(2)}/month for one weekly {session.name} class</p>
                </button>
                {plan==="membership" && (<>
                  <fieldset className="rounded-xl border border-stone-200 p-3.5">
                    <legend className="px-1 text-sm font-medium text-stone-700">Choose your first lesson date</legend>
                    <div className="flex flex-col gap-2">
                      {availableDates.map(date => (
                        <label key={date} className="flex items-center gap-2.5 rounded-lg bg-stone-50 px-3 py-2 text-sm cursor-pointer">
                          <input type="radio" name="membership-start-date" value={date} checked={selectedDates[0] === date}
                            onChange={() => setSelectedDates([date])}/>
                          <span>{formatBookingDate(date)}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <p className="text-xs text-stone-500 px-1">
                    Your first payment covers the weekly lessons remaining in your first month. After that, £{monthlyMembershipAmount.toFixed(2)} is collected on the 1st of each month.
                  </p>

                  {activities === 2 && (
                    <div className="rounded-xl border border-stone-200 p-3.5">
                      <p className="text-xs font-semibold text-stone-700 mb-2.5">
                        Choose your 2 classes — pick one more to go with <strong>{session.name}</strong>
                      </p>
                      <div className="flex flex-col gap-2">
                        {DEFAULT_CLASSES.map(cls => {
                          const isPrimary  = cls.id === session.id;
                          const isSelected = selectedClasses.includes(cls.id);
                          return (
                            <button key={cls.id} onClick={() => toggleClass(cls.id)}
                              disabled={isPrimary}
                              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-left transition disabled:cursor-default"
                              style={{
                                backgroundColor: isSelected ? "#E9F1EC" : "#F8F7F4",
                                border: `1.5px solid ${isSelected ? TEAL : "#E3DFD3"}`,
                              }}>
                              <div className="w-5 h-5 rounded flex items-center justify-center shrink-0"
                                style={{ backgroundColor: isSelected ? TEAL : "#E3DFD3" }}>
                                {isSelected && <Check size={12} color="white"/>}
                              </div>
                              <div className="flex-1">
                                <span className="font-medium" style={{ color: INK }}>{cls.name}</span>
                                <span className="text-stone-400 text-xs"> · {cls.day}</span>
                              </div>
                              {isPrimary && <span className="text-xs text-stone-400">Current</span>}
                            </button>
                          );
                        })}
                      </div>
                      {selectedClasses.length < 2 && (
                        <p className="text-xs text-amber-600 mt-2">Select 1 more class to continue</p>
                      )}
                    </div>
                  )}
                </>)}
                <button onClick={() => setPlan("mix_match")} className="text-left rounded-xl border-2 p-3.5 transition"
                  style={{ borderColor:isMixMatch?TEAL:"#E7E2D5" }}>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">Mix &amp; Match membership</span>
                    {isMixMatch && <Check size={16} style={{ color:TEAL }}/>}
                  </div>
                  <p className="text-xs text-stone-500 mt-0.5">£35 for 2 Zumba and 2 BoxFit classes in one month</p>
                </button>
                {isMixMatch && <>
                  <MixMatchDates month={mixMonth} selection={mixSelection} now={now} onMonthChange={changeMixMonth} onSelectionChange={setMixSelection}/>
                  <p className="text-xs text-stone-500 px-1">£35 covers your four selected classes. Your membership renews automatically at £35 on the 1st of each month, starting the month after your selected classes. Choose two new dates for each class in My bookings after each renewal. Contact Shams to manage your membership.</p>
                </>}
              </>) : (<>
                <label className="text-sm font-medium text-stone-700">How would you like to pay?</label>
                <button onClick={() => setPlan("deposit")} className="text-left rounded-xl border-2 p-3.5 transition"
                  style={{ borderColor:plan==="deposit"?TEAL:"#E7E2D5" }}>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">Pay deposit now</span>
                    {plan==="deposit" && <Check size={16} style={{ color:TEAL }}/>}
                  </div>
                  <p className="text-xs text-stone-500 mt-0.5">£{session.deposit} now — balance due closer to the date</p>
                </button>
                <button onClick={() => setPlan("full")} className="text-left rounded-xl border-2 p-3.5 transition"
                  style={{ borderColor:plan==="full"?TEAL:"#E7E2D5" }}>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">Pay in full</span>
                    {plan==="full" && <Check size={16} style={{ color:TEAL }}/>}
                  </div>
                  <p className="text-xs text-stone-500 mt-0.5">£{session.price} total, nothing more to pay</p>
                </button>
              </>)}

              <div className="flex items-center justify-between rounded-xl bg-stone-50 px-4 py-3 mt-1">
                <span className="text-sm text-stone-600">{plan === "membership" ? "Prorated first payment" : "Due now"}</span>
                <span className="font-semibold text-base" style={{ color:INK }}>
                  £{typeof amount==="number" ? amount.toFixed(2) : amount}
                </span>
              </div>

              {error && <p className="text-xs text-red-600">{error}</p>}

              <button onClick={handleConfirm} disabled={saving || (isMixMatch && !!mixIssue)}
                className="inline-flex items-center justify-center gap-1.5 font-semibold text-sm py-3 rounded-full transition disabled:opacity-50"
                style={{ backgroundColor:TEAL, color:"#fff" }}>
                {saving ? <><Loader2 size={15} className="animate-spin"/> Opening secure payment…</> : <>Continue to payment <ArrowRight size={15}/></>}
              </button>
            </div>
          )}

          {isBankTransfer && (
            <div className="flex flex-col gap-4">
              <h4 className="ff-display text-xl font-semibold" style={{ color:INK }}>{step === 2 ? "Booking saved — awaiting payment" : "Pay by bank transfer"}</h4>
              {isPaidTaster && step === 1 && (<>
                <p className="text-sm text-stone-600">Try one Zumba session for £5, half the usual price. Tasters are for people who have not booked a PAYG or monthly Zumba class. You can book one taster per class in total, even if you cancel it.</p>
                <fieldset className="rounded-xl border border-stone-200 p-3.5">
                  <legend className="px-1 text-sm font-medium text-stone-700">Choose your taster date</legend>
                  <div className="flex flex-col gap-2">
                    {availableDates.map(date => <label key={date} className="flex items-center gap-2.5 rounded-lg bg-stone-50 px-3 py-2 text-sm cursor-pointer">
                      <input type="radio" name="taster-date" checked={selectedDates[0] === date} onChange={() => setSelectedDates([date])}/>
                      <span>{formatBookingDate(date)}</span>
                    </label>)}
                  </div>
                </fieldset>
              </>)}

              <p className="text-sm text-stone-600">£{amount.toFixed(2)} for {isPaidTaster ? "one Zumba taster session" : "the full three-week Self Defence course"}, {session.time}.</p>
              <ul className="text-sm text-stone-600 space-y-1">{bankBookingDates.map(date => <li key={date}>{formatBookingDate(date)}</li>)}</ul>
              <div className="rounded-xl bg-stone-50 p-4 text-sm space-y-2">
                <p><strong>Account name:</strong> {CLASS_BANK_ACCOUNT.accountName}</p>
                <p><strong>Account number:</strong> {CLASS_BANK_ACCOUNT.accountNumber}</p>
                <p><strong>Sort code:</strong> {CLASS_BANK_ACCOUNT.sortCode}</p>
                <p><strong>Reference:</strong> {currentUser.name}</p>
              </div>
              <p className="text-xs text-stone-500">Use your name as the payment reference. Your booking will show as awaiting payment until we receive your transfer.</p>
              {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
              {emailNotice && <p role="status" className="text-xs text-amber-700">{emailNotice}</p>}
              <button onClick={step === 2 ? onClose : handleConfirm} disabled={saving}
                className="inline-flex items-center justify-center gap-1.5 font-semibold text-sm py-3 rounded-full disabled:opacity-50" style={{ backgroundColor:TEAL, color:"#fff" }}>
                {saving ? <Loader2 size={15} className="animate-spin"/> : step === 2 ? "Got it, thank you" : "Reserve my place"}
              </button>
            </div>
          )}

          {step === 2 && isTaster && (
            <div className="flex flex-col items-center text-center gap-4 py-4">
              <div className="w-14 h-14 rounded-full flex items-center justify-center" style={{ backgroundColor:"#E9F1EC" }}>
                <Check size={26} style={{ color:TEAL }}/>
              </div>

              <>
                  <div>
                    <h4 className="ff-display text-xl font-semibold" style={{ color:INK }}>Booked!</h4>
                    <p className="ff-body text-sm text-stone-500 mt-1">
                      You're coming to <strong>{session.name}</strong>
                    </p>
                  </div>
                  <div className="w-full rounded-xl bg-stone-50 px-4 py-3 text-sm text-stone-600 text-left">
                    <p><span className="font-medium">Session:</span> {session.name}</p>
                    <p className="mt-1"><span className="font-medium">When:</span> {session.day} · {session.time}</p>
                    {session.venue && (
                      <p className="mt-1">
                        <span className="font-medium">Venue:</span>{" "}
                        <a href={session.venueMap} target="_blank" rel="noopener noreferrer"
                          className="underline hover:text-stone-800">{session.venue}</a>
                      </p>
                    )}
                  </div>
                  {session.description && (
                    <div className="w-full text-left">
                      <p className="ff-body text-xs font-semibold text-stone-500 uppercase tracking-wide mb-2">About this class</p>
                      <div className="max-h-48 overflow-y-auto rounded-xl bg-stone-50 px-4 py-3 flex flex-col gap-1.5">
                        {session.description.split("\n").filter(l => l.trim()).map((line, i) => (
                          line.startsWith("•")
                            ? <div key={i} className="flex items-start gap-2">
                                <span className="ff-body text-xs shrink-0 mt-0.5" style={{color:TEAL}}>•</span>
                                <span className="ff-body text-xs text-stone-600">{line.slice(1).trim()}</span>
                              </div>
                            : <p key={i} className="ff-body text-xs text-stone-600 leading-relaxed">{line}</p>
                        ))}
                      </div>
                    </div>
                  )}
                  <p className="text-xs text-stone-400">We'll be in touch with everything you need to know before your first session.</p>
                  <button onClick={onClose}
                    className="w-full inline-flex items-center justify-center font-semibold text-sm py-3 rounded-full"
                    style={{ backgroundColor:TEAL, color:"#fff" }}>
                    Great, see you there!
                  </button>
              </>
            </div>
          )}

          {step === 2 && !isTaster && type === "retreat" && (
            <div className="flex flex-col items-center text-center gap-3 py-4">
              <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ backgroundColor:"#E9F1EC" }}>
                <Banknote size={24} style={{ color:TEAL }}/>
              </div>
              <h4 className="ff-display text-lg font-semibold" style={{ color:INK }}>Almost there — pay by bank transfer</h4>
              <p className="text-sm text-stone-500 leading-relaxed">
                Your spot is reserved. Transfer <strong>£{typeof amount==="number" ? amount.toFixed(2) : amount}</strong> using
                the details below, making sure to include your reference — this is how we match your payment to your booking.
              </p>
              <div className="w-full rounded-xl bg-stone-50 px-4 py-3 text-sm text-stone-700 text-left flex flex-col gap-1.5">
                <p><span className="font-medium text-stone-500">Account name:</span> {BANK_TRANSFER_DETAILS.accountName}</p>
                <p><span className="font-medium text-stone-500">Sort code:</span> {BANK_TRANSFER_DETAILS.sortCode}</p>
                <p><span className="font-medium text-stone-500">Account number:</span> {BANK_TRANSFER_DETAILS.accountNumber}</p>
              </div>
              <div className="w-full rounded-xl px-4 py-3" style={{ backgroundColor:"#FBF3E3", border:"1px solid #C99A4B" }}>
                <p className="ff-body text-xs font-semibold uppercase tracking-wide" style={{ color:"#7A5C20" }}>Payment reference</p>
                <p className="ff-display text-xl font-bold tracking-wider mt-1" style={{ color:"#7A5C20" }}>{bankRef}</p>
              </div>
              <p className="text-xs text-stone-400">
                Once we receive your transfer, we'll confirm your booking by email — usually within 1–2 working days.
              </p>
              <button onClick={onClose}
                className="w-full inline-flex items-center justify-center font-semibold text-sm py-3 rounded-full mt-1"
                style={{ backgroundColor:TEAL, color:"#fff" }}>
                Got it, thank you
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---- WORKSHOP CARD ---- */

function WorkshopCard({ workshop, booked, isBooked, onBook }) {
  const Icon = ICONS[workshop.icon] || Paintbrush;
  const full = booked >= workshop.capacity;
  const spotsLeft = Math.max(workshop.capacity - booked, 0);
  const disabled = full || isBooked;

  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-col gap-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor:workshop.color+"1A" }}>
            <Icon size={20} style={{ color:workshop.color }}/>
          </div>
          <div>
            <p className="ff-body text-xs font-semibold uppercase tracking-wider mb-0.5" style={{ color:workshop.color }}>Workshop</p>
            <h3 className="ff-display text-lg font-semibold" style={{ color:INK }}>{workshop.name}</h3>
            <p className="ff-body text-sm text-stone-500">{workshop.tagline}</p>
          </div>
        </div>
        {showRing && <CapacityRing booked={booked} capacity={workshop.capacity} color={workshop.color}/>}
      </div>

      <div className="flex flex-wrap gap-2">
        <Pill icon={Calendar}>{workshop.date}</Pill>
        <Pill icon={Clock}>{workshop.time}</Pill>
        <Pill icon={Banknote}>£{workshop.price}</Pill>
      </div>

      {workshop.venue && (
        <a href={workshop.venueMap} target="_blank" rel="noopener noreferrer"
          className="ff-body inline-flex items-center gap-1.5 text-xs text-stone-400 hover:text-stone-600 transition -mt-1">
          <MapPin size={11}/> {workshop.venue}
        </a>
      )}

      <p className="ff-body text-sm text-stone-500 leading-relaxed">{workshop.description}</p>

      <div className="flex items-center justify-end pt-2 border-t border-stone-100 mt-auto">
        <button onClick={() => onBook(workshop)} disabled={disabled}
          className="ff-body inline-flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-full transition disabled:cursor-not-allowed"
          style={{
            backgroundColor: isBooked ? "#D4EBD9" : full ? "#E3DFD3" : TEAL,
            color: isBooked ? "#2D6B40" : full ? "#8A8478" : "#FFF",
            opacity: disabled ? 0.85 : 1
          }}>
          {full ? "Full" : isBooked ? "Booked ✓" : "Book now"}
          {!disabled && <ArrowRight size={14}/>}
        </button>
      </div>
    </div>
  );
}

/* ---- WORKSHOP BOOKING MODAL ---- */

function WorkshopBookingModal({ workshop, currentUser, onClose, onConfirm }) {
  const [guests, setGuests] = useState([]);
  const [saving, setSaving] = useState(false);
  const [done, setDone]     = useState(false);
  const [error, setError]   = useState("");

  const totalPeople = 1 + guests.length;
  const totalPrice  = totalPeople * workshop.price;

  function addGuest() {
    if (guests.length >= (workshop.maxGuests || 3)) return;
    setGuests([...guests, { name:"", email:"", phone:"" }]);
  }
  function removeGuest(i) { setGuests(guests.filter((_,idx) => idx !== i)); }
  function updateGuest(i, field, value) {
    setGuests(guests.map((g,idx) => idx === i ? {...g, [field]:value} : g));
  }

  async function handleConfirm() {
    // Validate guests
    for (let i = 0; i < guests.length; i++) {
      const g = guests[i];
      if (!g.name.trim()) return setError(`Please enter a name for guest ${i+1}.`);
      if (!/\S+@\S+\.\S+/.test(g.email)) return setError(`Please enter a valid email for guest ${i+1}.`);
      if (g.phone.replace(/\D/g,"").length < 10) return setError(`Please enter a valid phone number for guest ${i+1}.`);
    }
    setSaving(true); setError("");
    try {
      const booking = {
        id: uid(), sessionId: workshop.id, sessionName: workshop.name, type: "workshop",
        userId: currentUser.id, name: currentUser.name,
        email: currentUser.email, phone: currentUser.phone,
        plan: "Workshop", amount: totalPrice, numPeople: totalPeople,
        guests: guests.length > 0 ? guests.map(g => ({ name:g.name.trim(), email:g.email.trim(), phone:g.phone.trim() })) : null,
        status: "confirmed", createdAt: new Date().toISOString(),
      };
      await onConfirm(booking);
      // Workshop confirmation email with payment instructions (non-blocking)
      callEdgeFunction("send-email", {
        type: "confirm_workshop",
        to_email: currentUser.email, to_name: currentUser.name,
        session_name: workshop.name, day: workshop.date, time: workshop.time,
        venue: workshop.venue || "", what_to_bring: workshop.whatToBring || "",
        price: String(totalPrice), num_people: String(totalPeople),
        guests: guests.length > 0 ? guests.map(g => g.name.trim()).join(", ") : "",
        ics_start: workshop.icsStart, ics_end: workshop.icsEnd,
      }).catch(() => {});
      setDone(true);
    } catch(err) { console.error("[Workshop booking error]:", err); setError("Couldn't save your booking — please try again."); }
    finally { setSaving(false); }
  }

  if (done) {
    return (
      <div data-app-update-block className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4">
        <div className="ff-body bg-white rounded-t-3xl sm:rounded-3xl w-full sm:max-w-md p-6 text-center">
          <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4" style={{ backgroundColor:"#D4EBD9" }}>
            <Check size={26} style={{ color:TEAL }}/>
          </div>
          <h3 className="ff-display text-xl font-semibold mb-2" style={{ color:INK }}>You're in! 🎨</h3>
          <p className="ff-body text-sm text-stone-600 mb-1">
            {workshop.name} — {workshop.date}, {workshop.time}
          </p>
          {guests.length > 0 && (
            <p className="ff-body text-sm text-stone-500 mb-2">
              + {guests.length} guest{guests.length > 1 ? "s" : ""} ({totalPeople} people total)
            </p>
          )}
          <div className="rounded-xl px-4 py-4 mt-3 text-left" style={{ backgroundColor:"#FBF3E3", border:"1px solid #C99A4B" }}>
            <p className="ff-body text-sm font-semibold mb-1.5" style={{ color:"#7A5C20" }}>
              Keep an eye on your inbox 📬
            </p>
            <p className="ff-body text-sm leading-relaxed" style={{ color:"#9A7426" }}>
              We've just sent a confirmation email to <strong>{currentUser.email}</strong> with
              all the details and payment instructions. If you don't see it in a few minutes,
              check your spam folder — and if you have any questions at all, just reply to the email
              or drop us a message at shams@snbhive.com.
            </p>
          </div>
          <p className="ff-body text-xs text-stone-400 mt-4">We can't wait to see you there!</p>
          <button onClick={onClose}
            className="mt-4 w-full py-3 rounded-full font-semibold text-sm text-white transition"
            style={{ backgroundColor:TEAL }}>Lovely, see you there!</button>
        </div>
      </div>
    );
  }

  return (
    <div data-app-update-block className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4">
      <div className="ff-body bg-white rounded-t-3xl sm:rounded-3xl w-full sm:max-w-md p-6 flex flex-col gap-4 max-h-[85vh] overflow-y-auto">
        <div className="flex justify-between items-center">
          <h3 className="ff-display text-xl font-semibold" style={{ color:INK }}>{workshop.name}</h3>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600"><X size={20}/></button>
        </div>

        <div className="flex flex-wrap gap-2">
          <Pill icon={Calendar}>{workshop.date}</Pill>
          <Pill icon={Clock}>{workshop.time}</Pill>
        </div>

        <div className="bg-stone-50 rounded-xl p-4">
          <p className="ff-body text-sm text-stone-600"><strong>Your booking</strong></p>
          <p className="ff-body text-sm text-stone-500 mt-1">{currentUser.name} — {currentUser.email}</p>
        </div>

        {/* Guest management */}
        {workshop.allowGuests && (
          <div className="border-t border-stone-100 pt-4">
            <div className="flex items-center justify-between mb-3">
              <p className="ff-body text-sm font-semibold text-stone-700">Bring a friend?</p>
              {guests.length < (workshop.maxGuests || 3) && (
                <button onClick={addGuest}
                  className="ff-body inline-flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-full transition"
                  style={{ backgroundColor:workshop.color+"1A", color:workshop.color }}>
                  <UserPlus size={13}/> Add guest
                </button>
              )}
            </div>

            {guests.map((g, i) => (
              <div key={i} className="bg-stone-50 rounded-xl p-4 mb-3 relative">
                <div className="flex items-center justify-between mb-3">
                  <p className="ff-body text-xs font-semibold text-stone-500 uppercase tracking-wider">Guest {i+1}</p>
                  <button onClick={() => removeGuest(i)} className="text-stone-400 hover:text-red-500 transition"><Trash2 size={14}/></button>
                </div>
                <div className="flex flex-col gap-2">
                  <input value={g.name} onChange={e => updateGuest(i, "name", e.target.value)}
                    placeholder="Full name *" type="text"
                    className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-stone-400"/>
                  <input value={g.email} onChange={e => updateGuest(i, "email", e.target.value)}
                    placeholder="Email address *" type="email"
                    className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-stone-400"/>
                  <input value={g.phone} onChange={e => updateGuest(i, "phone", e.target.value)}
                    placeholder="Phone number *" type="tel"
                    className="w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-stone-400"/>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Price summary */}
        <div className="bg-stone-50 rounded-xl p-4">
          <div className="flex justify-between items-center">
            <p className="ff-body text-sm text-stone-600">
              {totalPeople} {totalPeople === 1 ? "person" : "people"} × £{workshop.price}
            </p>
            <p className="ff-display text-xl font-semibold" style={{ color:INK }}>£{totalPrice}</p>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border-l-2 border-red-400 text-red-700 px-4 py-2 rounded text-sm">{error}</div>
        )}

        <button onClick={handleConfirm} disabled={saving}
          className="w-full py-3 rounded-full font-semibold text-sm text-white transition disabled:opacity-60"
          style={{ backgroundColor:TEAL }}>
          {saving ? "Booking…" : `Confirm booking — £${totalPrice}`}
        </button>
      </div>
    </div>
  );
}

/* ---- OPEN DAY POPUP ---- */

function OpenDayModal({ onClose, onRegister }) {
  return (
    <div data-app-update-block className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4">
      <div className="ff-body bg-white rounded-t-3xl sm:rounded-3xl w-full sm:max-w-sm p-6 flex flex-col items-center text-center gap-4">
        <button onClick={onClose} className="self-end -mt-2 -mr-2 text-stone-400"><X size={20}/></button>
        <div className="w-14 h-14 rounded-full flex items-center justify-center -mt-6" style={{ backgroundColor:"#E9F1EC" }}>
          <Calendar size={26} style={{ color:TEAL }}/>
        </div>
        <div>
          <h3 className="ff-display text-xl font-semibold" style={{ color:INK }}>{OPEN_DAY.title}</h3>
          <p className="ff-body text-sm font-semibold mt-1" style={{ color:TEAL }}>{OPEN_DAY.dates}</p>
        </div>
        <p className="ff-body text-sm text-stone-500 leading-relaxed">{OPEN_DAY.blurb}</p>
        <button onClick={onRegister}
          className="w-full inline-flex items-center justify-center gap-1.5 font-semibold text-sm py-3 rounded-full transition"
          style={{ backgroundColor:TEAL, color:"#fff" }}>
          Register my interest
        </button>
        <button onClick={onClose} className="text-xs text-stone-400 underline">Maybe later</button>
      </div>
    </div>
  );
}

/* ---- MY BOOKINGS ---- */

// Resolves display info (day, time, venue, icon, colour) for any sessionId —
// covers both regular classes (DEFAULT_CLASSES) and Pilates sessions, which
// live in a separate PILATES_SESSIONS/PILATES_BASE structure.
function getSessionInfo(sessionId) {
  const cls = DEFAULT_CLASSES.find(c => c.id === sessionId);
  if (cls) return cls;
  const pilatesSession = PILATES_SESSIONS.find(p => p.id === sessionId);
  if (pilatesSession) return { ...PILATES_BASE, ...pilatesSession, icon: "sparkles" };
  return null;
}

function cancellationEmail(booking, fallback = {}) {
  const session = getSessionInfo(booking.sessionId);
  return {
    type:"booking_cancelled", to_email:booking.email || fallback.email, to_name:booking.name || fallback.name,
    user_name:booking.name || fallback.name, user_email:booking.email || fallback.email, user_phone:booking.phone || fallback.phone,
    session_id:booking.sessionId, session_name:booking.sessionName, num_people: booking.sessionId === "self_defence" ? bookingPlaceCount(booking) : undefined,
    booking_date:session?.courseDates ? session.courseDates.map(formatBookingDate).join(", ") : booking.bookingDate ? formatBookingDate(booking.bookingDate) : [session?.day, session?.time].filter(Boolean).join(" · ") || "Not specified",
    cancelled_at:new Date().toLocaleString("en-GB"),
  };
}

function referralViewKey(bookings,user) {
  return bookings.filter(booking=>bookingBelongsToUser(booking,user)).map(booking=>`${booking.id}:${booking.status}:${booking.gocardlessPaymentId||""}`).sort().join("|");
}

function MyBookings({ bookings, currentUser, onCancel, onDatesSaved }) {
  const [confirmCancel, setConfirmCancel] = useState(null);
  const [cancelling, setCancelling] = useState(null);
  const [cancelNotice, setCancelNotice] = useState("");
  const attemptedRecovery = useRef(false);
  const today = useBookingDay();
  const isUpcoming = b => bookingIsUpcoming(b, today, getSessionInfo(b.sessionId)?.courseDates);
  const mine = bookings
    .filter(b => bookingBelongsToUser(b, currentUser))
    .filter(customerBookingIsVisible)
    .filter(booking => booking.sessionId !== "mix_match" && booking.type !== "referral_credit")
    .filter(isUpcoming);
  const recoveryIds = bookingSyncIds(bookings.filter(b => bookingBelongsToUser(b, currentUser) && isUpcoming(b)));
  async function recoverPendingPayments() {
    let allocated = false;
    for (const id of recoveryIds) {
      try { const result = await callEdgeFunction("gocardless-sync", { booking_id: id }); allocated ||= !!result.allocated; }
      catch { /* An unverified attempt stays invisible; admin recovery can retry. */ }
    }
    if (allocated) window.dispatchEvent(new Event("focus"));
  }
  useEffect(() => {
    if (recoveryIds.length && !attemptedRecovery.current) {
      attemptedRecovery.current = true;
      recoverPendingPayments();
    }
  }, [recoveryIds.length]);
  return (
    <div className="max-w-md mx-auto flex flex-col gap-3">
      {bookings.some(b=>b.type==="referral_credit" && bookingBelongsToUser(b,currentUser)) && <ReferralScheme creditsOnly refreshKey={referralViewKey(bookings,currentUser)} user={currentUser} invoke={callEdgeFunction} onBooked={onDatesSaved}/>}
      <MixMatchRenewals user={currentUser} bookings={bookings} invoke={callEdgeFunction} onSaved={onDatesSaved}/>
      {mine.length===0
        ? <div className="text-center py-12">
            <p className="text-sm text-stone-500">No upcoming bookings.</p>
          </div>
        : mine.slice().sort((a, b) => String(a.bookingDate || a.createdAt || "").localeCompare(String(b.bookingDate || b.createdAt || ""))).map(b => {
          const cls = getSessionInfo(b.sessionId);
          const Icon = cls ? (ICONS[cls.icon] || Sparkles) : Sparkles;
          const isTaster = (b.plan || "").toLowerCase().includes("taster");
          return (
            <div key={b.id} className="bg-white rounded-xl border border-stone-200 p-4 flex gap-3 items-start">
              {cls && (
                <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                  style={{ backgroundColor: cls.color + "1A" }}>
                  <Icon size={16} style={{ color: cls.color }}/>
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-sm" style={{ color: INK }}>{b.sessionName}</span>
                  <StatusBadge status={b.status}/>
                </div>
                {cls?.day && cls?.time && <p className="text-xs text-stone-500 mt-1">{cls.courseDates ? upcomingBookingDates(cls.courseDates, today).map(formatBookingDate).join(" · ") : b.bookingDate ? formatBookingDate(b.bookingDate) : cls.day} · {cls.time}</p>}
                {b.plan === "Referral reward" && <p className="text-xs text-stone-500 mt-1">Referral reward · Free lesson</p>}
                {isMixMatchPlan(b.plan) && <p className="text-xs text-stone-500 mt-1">{MIX_MATCH_PLAN}</p>}
                {b.sessionId === "self_defence" && <p className="text-xs text-stone-500 mt-1">{bookingPlaceCount(b)} {bookingPlaceCount(b) === 1 ? "place" : "places"} · £{Number(b.amount).toFixed(2)}</p>}
                {cls?.venue && (
                  <a href={cls.venueMap} target="_blank" rel="noopener noreferrer"
                    className="ff-body flex w-fit items-center gap-1 text-xs text-stone-400 hover:text-stone-600 hover:underline mt-1 transition">
                    <MapPin size={10}/> {cls.venue}
                  </a>
                )}
                {confirmCancel === b.id ? (
                  <div className="mt-2 flex items-center gap-2">
                    <p className="text-xs text-stone-500">Cancel this {isTaster ? "taster" : "class"}?</p>
                    <button onClick={async () => {
                      setCancelling(b.id);
                      const emailSent = await onCancel(b.id);
                      setCancelNotice(emailSent
                        ? "Booking cancelled. Confirmation emails have been sent."
                        : "Booking cancelled, but we couldn't send the confirmation email. Please contact Shams if you need confirmation.");
                      setCancelling(null);
                      setConfirmCancel(null);
                    }} disabled={cancelling === b.id}
                      className="ff-body text-xs font-semibold text-red-600 hover:underline disabled:opacity-50">{cancelling === b.id ? "Cancelling…" : "Yes"}</button>
                    <button onClick={() => setConfirmCancel(null)} disabled={cancelling === b.id}
                      className="ff-body text-xs text-stone-400 hover:underline">No</button>
                  </div>
                ) : (
                  <button onClick={() => setConfirmCancel(b.id)}
                    className="ff-body mt-2 text-xs text-stone-400 hover:text-red-500 hover:underline transition">
                    Cancel {isTaster ? "taster" : "class"}
                  </button>
                )}
              </div>
            </div>
          );
        })
      }
      {cancelNotice && <p role="status" className="text-center text-xs text-stone-500">{cancelNotice}</p>}
    </div>
  );
}

/* ---- ADMIN DASHBOARD ---- */

function AdminDashboard({ bookings, onMarkPaid, onMarkPending, onCancel, onRestore, onClose }) {
  const [statusFilter, setFilter]   = useState("all");
  const [query, setQuery]           = useState("");
  const [notifSubject, setNSubject] = useState("");
  const [notifMessage, setNMessage] = useState("");
  const [notifStatus, setNStatus]   = useState("idle"); // idle | sending | sent | error

  async function handleSendBlast() {
    if (!notifSubject.trim() || !notifMessage.trim()) return;
    setNStatus("sending");
    try {
      const users = ((await storage.get("snb_users")) || []).filter(emailMarketingEligible);
      let sent = 0;
      for (const u of users) {
        await callEdgeFunction("send-email", { type:"blast", to_email:u.email, to_name:u.name, subject:notifSubject, message:notifMessage });
        sent++;
        setNStatus(`sending_${sent}_${users.length}`);
        await new Promise(r => setTimeout(r, 200)); // small delay between sends
      }
      setNStatus("sent");
      setTimeout(() => setNStatus("idle"), 5000);
    } catch(e) {
      setNStatus(e.message==="EDGE_NOT_CONFIGURED" ? "not_configured" : "error");
      setTimeout(() => setNStatus("idle"), 5000);
    }
  }

  // Keep the complete audit history visible; only active rows reserve places.
  const visibleBookings = bookings;
  const filtered = visibleBookings.filter(b => {
    if (statusFilter!=="all" && b.status!==statusFilter) return false;
    if (query && !(`${b.name} ${b.email} ${b.sessionName}`.toLowerCase().includes(query.toLowerCase()))) return false;
    return true;
  }).slice().reverse();

  const active       = bookings.filter(bookingIsActive);
  const totalPaid    = active.filter(b=>b.status==="paid").reduce((s,b)=>s+Number(b.amount||0),0);
  const totalPending = active.filter(b=>b.status==="pending_payment").reduce((s,b)=>s+Number(b.amount||0),0);
  const classCount   = active.filter(b=>b.type==="class").length;
  const retreatCount = active.filter(b=>b.type==="retreat").length;

  return (
    <div data-app-update-block className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-2 sm:p-4">
      <div className="ff-body bg-white rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 bg-white flex items-center justify-between px-5 py-4 border-b border-stone-100 z-10">
          <h4 className="ff-display text-lg font-semibold flex items-center gap-2" style={{ color:INK }}>
            <LayoutDashboard size={18}/> Admin dashboard
          </h4>
          <button onClick={onClose}><X size={20} className="text-stone-400"/></button>
        </div>

        <div className="p-5 flex flex-col gap-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label:"Confirmed revenue",  val:`£${totalPaid.toFixed(2)}`,    fg:TEAL },
              { label:"Awaiting payment",   val:`£${totalPending.toFixed(2)}`, fg:"#9A7426" },
              { label:"Class bookings",     val:classCount,                    fg:INK },
              { label:"Retreat bookings",   val:retreatCount,                  fg:INK },
            ].map(c => (
              <div key={c.label} className="rounded-xl border border-stone-200 p-3.5">
                <p className="text-xs text-stone-500">{c.label}</p>
                <p className="ff-display text-xl font-semibold" style={{ color:c.fg }}>{c.val}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 justify-between">
            <div className="flex gap-1.5 flex-wrap">
              {["all","paid","confirmed","pending_payment","pending_checkout","waitlisted","cancelled"].map(s => (
                <button key={s} onClick={() => setFilter(s)}
                  className="text-xs font-medium px-3 py-1.5 rounded-full transition"
                  style={{ backgroundColor:statusFilter===s?TEAL:"#F3F1EA", color:statusFilter===s?"#fff":"#6B6457" }}>
                  {s==="all" ? "All" : STATUS_META[s].label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <div className="relative">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400"/>
                <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search name, email, class…"
                  className="rounded-full border border-stone-200 pl-8 pr-3 py-1.5 text-xs w-44 sm:w-56 focus:outline-none"/>
              </div>
              <button onClick={() => exportCSV(bookings)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border border-stone-200 text-stone-600 hover:bg-stone-50">
                <Download size={13}/> Export CSV
              </button>
            </div>
          </div>

          {filtered.length===0
            ? <p className="text-sm text-stone-500 py-10 text-center">No bookings match this filter.</p>
            : <div className="flex flex-col gap-2">
                {filtered.map(b => (
                  <div key={b.id} className="flex flex-wrap items-center gap-3 border border-stone-100 rounded-xl px-3.5 py-3">
                    <div className="min-w-[140px] flex-1">
                      <p className="font-medium text-sm">{b.name}</p>
                      <p className="text-xs text-stone-400">{b.email}{b.phone ? ` · ${b.phone}` : ""}</p>
                    </div>
                    <div className="min-w-[140px] flex-1">
                      <p className="text-sm font-medium">{b.sessionName}</p>
                      <p className="text-xs text-stone-400">{b.plan}{b.bookingDate ? ` · ${formatBookingDate(b.bookingDate)}` : ""}</p>
                    </div>
                    <div className="text-sm font-semibold w-16 text-right">
                      £{typeof b.amount==="number" ? b.amount.toFixed(2) : b.amount}
                    </div>
                    <AdminBookingStatus booking={b}/>
                    <div className="flex gap-1.5 ml-auto">
                      {b.status==="pending_payment" && !classPaymentIsPending(b) && (
                        <button onClick={() => onMarkPaid(b.id)} title="Mark paid" className="p-1.5 rounded-lg hover:bg-stone-100" style={{ color:TEAL }}><Check size={15}/></button>
                      )}
                      {b.status==="paid" && (
                        <button onClick={() => onMarkPending(b.id)} title="Mark awaiting" className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-400"><Undo2 size={15}/></button>
                      )}
                      {b.status!=="cancelled"
                        ? <button onClick={() => onCancel(b.id)} title="Cancel" className="p-1.5 rounded-lg hover:bg-stone-100 text-red-500"><Ban size={15}/></button>
                        : b.plan !== "Referral reward" && <button onClick={() => onRestore(b.id)} title="Restore" className="p-1.5 rounded-lg hover:bg-stone-100 text-stone-400"><RotateCcw size={15}/></button>
                      }
                    </div>
                  </div>
                ))}
              </div>
          }
        </div>
      </div>
    </div>
  );
}

/* ---- WELCOME HERO ---- */

function WelcomeHero({ currentUser }) {
  const firstName = (currentUser?.name || "").split(" ")[0] || "there";
  // First visit ever → "Welcome"; all subsequent logins → "Welcome back"
  const visitKey  = "snb_visited_" + currentUser.email;
  const isFirst   = !localStorage.getItem(visitKey);
  useEffect(() => { if (isFirst) localStorage.setItem(visitKey, "1"); }, []);
  return (
    <div className="snb-welcome rounded-2xl overflow-hidden mb-6 relative">
      <div className="snb-welcome-photo" aria-hidden="true"/>
      <div className="snb-welcome-copy relative p-6 sm:p-8">
        <p className="ff-body text-sm font-medium mb-3" style={{ color: TEAL }}>{isFirst ? "Welcome" : "Welcome back"}, {firstName} 👋</p>
        <h2 className="ff-display text-4xl sm:text-5xl font-normal leading-[1.05]" style={{ color: "#211F1A" }}>
          Women&apos;s Fitness<br/><i style={{ color:TEAL }}>&amp; Wellness Classes</i>
        </h2>
        <p className="ff-body text-sm mt-4 leading-relaxed" style={{ color: "#3A3D3B" }}>
          Join our welcoming community. Browse our classes below and find your next session.
          For help choosing a class, email <a className="underline font-semibold" href="mailto:Shams@snbhive.com">Shams@snbhive.com</a> for details.
        </p>
      </div>
    </div>
  );
}

/* ---- ACCOUNT PAGE ---- */

function AccountPage({ currentUser, onUpdate }) {
  const [form, setForm]     = useState({ name: currentUser.name, phone: currentUser.phone || "" });
  const [pw, setPw]         = useState({ current:"", next:"", confirm:"" });
  const [showPw, setShowPw] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pwSaving, setPwS]  = useState(false);
  const [msg, setMsg]       = useState("");
  const [pwMsg, setPwMsg]   = useState("");

  async function saveDetails() {
    if (!form.name.trim()) return setMsg("Name is required.");
    setSaving(true);
    try {
      const users = (await storage.get("snb_users")) || [];
      const updated = users.map(u => u.id===currentUser.id ? {...u, name:form.name.trim(), phone:form.phone.trim()} : u);
      await storage.set("snb_users", updated);
      const session = {...currentUser, name:form.name.trim(), phone:form.phone.trim(), expiresAt:Date.now()+SESSION_DURATION_MS};
      await storage.set("snb_session", session);
      onUpdate(session);
      setMsg("✓ Details saved.");
    } catch { setMsg("Something went wrong — please try again."); }
    finally { setSaving(false); setTimeout(() => setMsg(""), 4000); }
  }

  async function changePassword() {
    if (!pw.current) return setPwMsg("Enter your current password.");
    if (!isStrongPassword(pw.next)) return setPwMsg(PASSWORD_RULE_MSG);
    if (pw.next !== pw.confirm) return setPwMsg("Passwords don\'t match.");
    setPwS(true);
    try {
      const users = (await storage.get("snb_users")) || [];
      const user = users.find(u => u.id === currentUser.id);
      if (!user) return setPwMsg("User not found.");
      const cHash = await hashPassword(pw.current, user.salt || "");
      if (cHash !== user.passwordHash) return setPwMsg("Current password is incorrect.");
      const ns = generateSalt(); const nh = await hashPassword(pw.next, ns);
      await storage.set("snb_users", users.map(u => u.id===currentUser.id ? {...u, passwordHash:nh, salt:ns} : u));
      setPw({current:"", next:"", confirm:""});
      setPwMsg("✓ Password changed.");
    } catch { setPwMsg("Something went wrong — please try again."); }
    finally { setPwS(false); setTimeout(() => setPwMsg(""), 4000); }
  }

  const inputCls = "ff-body mt-1 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2";
  const card = "bg-white rounded-2xl border border-stone-200 p-5 shadow-sm flex flex-col gap-3";

  return (
    <div className="max-w-md mx-auto flex flex-col gap-4">
      <div className={card}>
        <h3 className="ff-display text-base font-semibold" style={{color:INK}}>Your details</h3>
        <div>
          <label className="ff-body text-sm font-medium text-stone-700">Full name</label>
          <input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} className={inputCls}/>
        </div>
        <div>
          <label className="ff-body text-sm font-medium text-stone-700">Email address</label>
          <input value={currentUser.email} disabled className={inputCls+" bg-stone-50 text-stone-400 cursor-not-allowed"}/>
          <p className="ff-body text-xs text-stone-400 mt-1">Email cannot be changed. Contact shams@snbhive.com if needed.</p>
        </div>
        <div>
          <label className="ff-body text-sm font-medium text-stone-700">Mobile number</label>
          <input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} type="tel" className={inputCls}/>
        </div>
        {msg && <p className={"ff-body text-xs px-3 py-2 rounded-lg " + (msg.startsWith("✓") ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600")}>{msg}</p>}
        <button onClick={saveDetails} disabled={saving}
          className="ff-body font-semibold text-sm py-2.5 rounded-full disabled:opacity-50"
          style={{backgroundColor:TEAL,color:"#fff"}}>{saving ? "Saving…" : "Save changes"}</button>
      </div>

      <MarketingPreferences user={currentUser} onChange={async updated => {
        const session = { ...currentUser, ...marketingSnapshot(updated) };
        await storage.set("snb_session", session); onUpdate(session);
      }}/>

      <div className={card}>
        <h3 className="ff-display text-base font-semibold" style={{color:INK}}>Change password</h3>
        {[["current","Current password",""],["next","New password","At least 10 characters, incl. a letter and a number"],["confirm","Confirm new password",""]].map(([k,label,ph]) => (
          <div key={k}>
            <label className="ff-body text-sm font-medium text-stone-700">{label}</label>
            <div className="relative mt-1">
              <input value={pw[k]} onChange={e=>setPw({...pw,[k]:e.target.value})} type={showPw?"text":"password"} placeholder={ph}
                className={inputCls+" pr-10"}/>
              {k==="current" && (
                <button onClick={()=>setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400">
                  {showPw ? <EyeOff size={16}/> : <Eye size={16}/>}
                </button>
              )}
            </div>
          </div>
        ))}
        {pwMsg && <p className={"ff-body text-xs px-3 py-2 rounded-lg " + (pwMsg.startsWith("✓") ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600")}>{pwMsg}</p>}
        <button onClick={changePassword} disabled={pwSaving}
          className="ff-body font-semibold text-sm py-2.5 rounded-full disabled:opacity-50"
          style={{backgroundColor:TEAL,color:"#fff"}}>{pwSaving ? "Updating…" : "Change password"}</button>
      </div>
    </div>
  );
}

/* ---- POLICY PAGES ---- */

function PolicyPage({ title, children }) {
  return (
    <div className="snb-page flex-1" style={{backgroundColor:BG}}>
      <div className="max-w-2xl mx-auto px-4 py-10">
        <div className="text-center mb-8">
          <a href="/" aria-label="SNB Hive booking app" className="inline-flex items-center justify-center rounded-2xl px-5 py-3" style={{ backgroundColor:BG }}>
            <img className="snb-logo" src={LOGO} alt="SNB Hive" style={{ height:"88px" }} onError={e => { e.target.style.display = "none"; }}/>
          </a>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-8 shadow-sm">
          <h1 className="ff-display text-2xl font-semibold mb-6" style={{color:INK}}>{title}</h1>
          <div className="ff-body text-sm text-stone-600 leading-relaxed flex flex-col gap-4">{children}</div>
        </div>
        <p className="ff-body text-xs text-stone-400 text-center mt-4">
          Questions? Contact <a href="mailto:shams@snbhive.com" className="underline">shams@snbhive.com</a>
        </p>
      </div>
    </div>
  );
}

function PrivacyPage() {
  return (
    <PolicyPage title="Privacy Policy">
      <p><strong>Who we are:</strong> SNB Hive. Contact: shams@snbhive.com</p>
      <p><strong>What we collect:</strong> Your name, email address, and mobile number when you create an account, and booking details when you register for a class or retreat.</p>
      <p><strong>Why we collect it:</strong> To manage your bookings, send you confirmation emails, and notify you of class updates. We do not sell your data to third parties.</p>
      <p><strong>Optional marketing:</strong> With your separate consent, we send email class news, events and offers, and provide an invitation to our WhatsApp group. Both choices are optional and do not affect your bookings. We record your choices, the wording shown, when they changed and how consent was given. You can change your choices in Account or unsubscribe using the link in any marketing email. Essential account, booking and payment emails continue.</p>
      <p><strong>WhatsApp:</strong> Joining our group is your choice. In a standard group, your phone number is visible to other members. Group consent does not include SMS, marketing calls or separate promotional WhatsApp messages. WhatsApp processes your information under its own privacy terms. To stop group messages, leave the group in WhatsApp; changing your app preference does not remove you from an existing group.</p>
      <p><strong>How we store it:</strong> Your data is stored securely in Supabase (EU-based servers). Passwords are stored as salted hashes — we cannot read your password.</p>
      <p><strong>How long we keep it:</strong> We keep your data for as long as you have an active account. You can request deletion at any time by emailing shams@snbhive.com. We retain minimal consent and withdrawal records as needed to honour your preferences and prevent unwanted marketing.</p>
      <p><strong>Your rights (UK GDPR):</strong> You have the right to access, correct, or delete your personal data. Contact us at shams@snbhive.com to exercise these rights.</p>
      <p><strong>Last updated:</strong> 17 October 2026</p>
    </PolicyPage>
  );
}

function TermsPage() {
  return (
    <PolicyPage title="Class, Booking &amp; Membership Terms and Conditions">
      <TermsContent/>
    </PolicyPage>
  );
}


function PilatesCard({ onBook }) {
  const color = PILATES_BASE.color;
  const session = PILATES_SESSIONS[0];

  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-col gap-4 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: color+"1A" }}>
          <Sparkles size={20} style={{ color }}/>
        </div>
        <div>
          <h3 className="ff-display text-lg font-semibold" style={{ color:INK }}>{PILATES_BASE.name}</h3>
          <p className="ff-body text-sm text-stone-500">{PILATES_BASE.tagline}</p>
        </div>
      </div>

      <ClassSchedule cls={PILATES_BASE}/>

      {PILATES_BASE.venue && (
        <a href={PILATES_BASE.venueMap} target="_blank" rel="noopener noreferrer"
          className="ff-body inline-flex items-center gap-1.5 text-xs text-stone-400 hover:text-stone-600 transition -mt-1">
          <MapPin size={11}/> {PILATES_BASE.venue}
        </a>
      )}

      <div className="flex items-center justify-end pt-2 border-t border-stone-100 mt-auto">
        <button onClick={() => onBook({...PILATES_BASE, ...session})}
          className="ff-body inline-flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-full transition"
          style={{ backgroundColor:TEAL, color:"#FFF" }}>
          Book <ArrowRight size={14}/>
        </button>
      </div>
    </div>
  );
}

function PilatesEnquiryModal({ onClose }) {
  const email = "shamsb@snbhive.com";
  const subject = encodeURIComponent("Reformer Pilates booking enquiry");

  return (
    <div data-app-update-block className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4">
      <div className="ff-body bg-white rounded-t-3xl sm:rounded-3xl w-full sm:max-w-md p-6 flex flex-col gap-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider mb-1" style={{ color:PILATES_BASE.color }}>
              Reformer Pilates
            </p>
            <h3 className="ff-display text-xl font-semibold" style={{ color:INK }}>Book your session</h3>
          </div>
          <button onClick={onClose} aria-label="Close" className="text-stone-400 hover:text-stone-600 transition">
            <X size={20}/>
          </button>
        </div>

        <div className="rounded-xl bg-stone-50 px-4 py-4">
          <p className="text-sm text-stone-600 leading-relaxed">
            Please email <a className="font-semibold underline" style={{ color:TEAL }} href={`mailto:${email}?subject=${subject}`}>{email}</a> to confirm whether you would like to book a taster session or sign up for the weekly sessions.
          </p>
        </div>

        <a href={`mailto:${email}?subject=${subject}`}
          className="inline-flex items-center justify-center gap-2 font-semibold text-sm py-3 rounded-full"
          style={{ backgroundColor:TEAL, color:"#fff" }}>
          <Mail size={15}/> Email to book
        </a>
        <button onClick={onClose} className="text-xs text-stone-400 hover:text-stone-600 underline">Close</button>
      </div>
    </div>
  );
}

function ComingSoon() {
  return (
    <div className="max-w-lg mx-auto py-16 text-center">
      <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4" style={{ backgroundColor:TEAL+"1A" }}>
        <Sparkles size={28} style={{ color:TEAL }}/>
      </div>
      <h2 className="ff-display text-2xl font-semibold" style={{ color:INK }}>Retreats coming soon</h2>
      <p className="ff-body text-sm text-stone-500 mt-2">We&apos;re working on something special. Check back soon.</p>
    </div>
  );
}

/* ---- STUDIO HIRE ENQUIRY FORM ---- */

const STUDIO_HIRE_PURPOSES = ["Fitness and Wellbeing", "Creative Workshop", "Other"];
const SESSIONS_PER_WEEK_OPTIONS = ["1", "2", "3", "4", "5", "One-off"];

function StudioHireForm({ currentUser }) {
  const [step, setStep]         = useState(1);
  const [form, setForm]         = useState({
    name: currentUser.name || "", email: currentUser.email || "", phone: currentUser.phone || "",
    purpose: "", fitnessType: "", qualifications: "", workshopType: "", otherType: "",
    sessionsPerWeek: "", classSize: "",
  });
  const [saving, setSaving]     = useState(false);
  const [error, setError]       = useState("");
  const [submitted, setSubmitted] = useState(false);

  const isFitness  = form.purpose === "Fitness and Wellbeing";
  const isWorkshop = form.purpose === "Creative Workshop";
  const isOther    = form.purpose === "Other";
  const totalSteps = isFitness ? 6 : 5;

  function next() { setError(""); setStep(s => s + 1); }
  function back() { setError(""); setStep(s => Math.max(1, s - 1)); }

  async function submit() {
    if (!form.sessionsPerWeek) return setError("Please select how many sessions per week.");
    if (!form.classSize.trim()) return setError("Please tell us the expected class size.");
    setSaving(true); setError("");
    try {
      await storage.set("studio_hire_enquiries", {
        id: uid(), userId: currentUser.id,
        name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(),
        purpose: form.purpose,
        fitnessType: isFitness ? form.fitnessType.trim() : "",
        qualifications: isFitness ? form.qualifications.trim() : "",
        workshopType: isWorkshop ? form.workshopType.trim() : "",
        otherType: isOther ? form.otherType.trim() : "",
        sessionsPerWeek: form.sessionsPerWeek,
        classSize: form.classSize.trim(),
        createdAt: new Date().toISOString(),
      });
      setSubmitted(true);
    } catch { setError("Couldn't submit your enquiry — please try again."); }
    finally { setSaving(false); }
  }

  const inputCls = "ff-body mt-1 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2";
  const card = "bg-white rounded-2xl border border-stone-200 p-6 shadow-sm flex flex-col gap-4";

  if (submitted) {
    return (
      <div className="max-w-md mx-auto flex flex-col gap-4">
        <div className={card + " items-center text-center"}>
          <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ backgroundColor: TEAL+"1A" }}>
            <Check size={22} style={{ color: TEAL }}/>
          </div>
          <h3 className="ff-display text-lg font-semibold" style={{ color: INK }}>Enquiry sent</h3>
          <p className="ff-body text-sm text-stone-500">
            Thank you — we've received your studio hire enquiry and will be in touch shortly.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto flex flex-col gap-4">

      {/* Intro */}
      <div className="text-center">
        <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4" style={{ backgroundColor:TEAL+"1A" }}>
          <Sparkles size={28} style={{ color:TEAL }}/>
        </div>
        <h2 className="ff-display text-2xl font-semibold" style={{ color:INK }}>
          Host Your Next Event in Our Boutique Women-Only Wellness Studio
        </h2>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm flex flex-col gap-4">
        <p className="ff-body text-sm text-stone-600 leading-relaxed">
          Nestled in the heart of Hackney, our beautifully designed women-only wellness studio provides
          an elegant and versatile space for inspiring experiences. Featuring a bright, spacious studio,
          private changing facilities, a bathroom and a peaceful garden, it's the perfect setting for
          events that bring women together.
        </p>
        <p className="ff-body text-sm text-stone-600 leading-relaxed">
          Ideal for yoga and fitness classes, coaching sessions, networking events, wellbeing workshops,
          creative experiences, photoshoots and community gatherings, the studio offers a warm,
          professional and welcoming atmosphere where women can connect, learn and thrive.
        </p>
        <p className="ff-body text-sm text-stone-600 leading-relaxed">
          Whether you're a wellness practitioner, coach, therapist, creative or business owner, our space
          is designed to help you deliver exceptional experiences in a setting that reflects the quality
          of your brand. Let us provide the space while you focus on creating something unforgettable.
        </p>
      </div>

      <div className={card}>
        <div>
          <h3 className="ff-display text-lg font-semibold" style={{ color: INK }}>Studio Hire Enquiry</h3>
          <p className="ff-body text-sm text-stone-500 mt-1">
            Tell us a little about what you'd like to run, and we'll be in touch to discuss availability.
          </p>
          <p className="ff-body text-xs text-stone-400 mt-2">Step {step} of {totalSteps}</p>
        </div>

        {/* Step 1 — Name, email, phone */}
        {step === 1 && (
          <div className="flex flex-col gap-3">
            <div>
              <label className="ff-body text-sm font-medium text-stone-700">Full name</label>
              <input value={form.name} onChange={e => setForm({...form, name:e.target.value})}
                autoFocus className={inputCls}/>
            </div>
            <div>
              <label className="ff-body text-sm font-medium text-stone-700">Email address</label>
              <input value={form.email} onChange={e => setForm({...form, email:e.target.value})}
                type="email" className={inputCls}/>
            </div>
            <div>
              <label className="ff-body text-sm font-medium text-stone-700">Phone number</label>
              <input value={form.phone} onChange={e => setForm({...form, phone:e.target.value})}
                type="tel" className={inputCls}/>
            </div>
            {error && <p className="ff-body text-xs text-red-600">{error}</p>}
            <button onClick={() => {
              if (!form.name.trim()) return setError("Please enter your name.");
              if (!/\S+@\S+\.\S+/.test(form.email)) return setError("Please enter a valid email address.");
              if (form.phone.replace(/\D/g,"").length < 10) return setError("Please enter a valid phone number.");
              next();
            }} className="ff-body font-semibold text-sm py-2.5 rounded-full"
              style={{ backgroundColor: TEAL, color:"#fff" }}>Continue</button>
          </div>
        )}

        {/* Step 2 — Purpose */}
        {step === 2 && (
          <div className="flex flex-col gap-3">
            <label className="ff-body text-sm font-medium text-stone-700">What would you like to hire the studio for?</label>
            <div className="flex flex-col gap-2">
              {STUDIO_HIRE_PURPOSES.map(p => (
                <button key={p} onClick={() => { setForm({...form, purpose:p}); next(); }}
                  className="ff-body text-sm font-medium text-left px-4 py-2.5 rounded-xl border transition"
                  style={{
                    borderColor: form.purpose===p ? TEAL : "#E7E2D3",
                    backgroundColor: form.purpose===p ? TEAL+"14" : "#fff",
                    color: INK,
                  }}>{p}</button>
              ))}
            </div>
            <button onClick={back} className="ff-body text-xs text-stone-400 hover:text-stone-600 self-start flex items-center gap-1 mt-1">
              <ChevronLeft size={14}/> Back
            </button>
          </div>
        )}

        {/* Step 3 — Fitness type (Fitness and Wellbeing only) */}
        {step === 3 && isFitness && (
          <div className="flex flex-col gap-3">
            <div>
              <label className="ff-body text-sm font-medium text-stone-700">What type of fitness class would this be?</label>
              <input value={form.fitnessType} onChange={e => setForm({...form, fitnessType:e.target.value})}
                autoFocus className={inputCls} placeholder="e.g. Yoga, BoxFit, Strength training"/>
            </div>
            {error && <p className="ff-body text-xs text-red-600">{error}</p>}
            <div className="flex gap-2">
              <button onClick={back} className="ff-body text-sm font-medium px-4 py-2.5 rounded-full border border-stone-200 text-stone-500">Back</button>
              <button onClick={() => form.fitnessType.trim() ? next() : setError("Please tell us the type of class.")}
                className="ff-body font-semibold text-sm py-2.5 rounded-full flex-1"
                style={{ backgroundColor: TEAL, color:"#fff" }}>Continue</button>
            </div>
          </div>
        )}

        {/* Step 3 — Workshop type (Creative Workshop only) */}
        {step === 3 && isWorkshop && (
          <div className="flex flex-col gap-3">
            <div>
              <label className="ff-body text-sm font-medium text-stone-700">What type of workshop will this be?</label>
              <input value={form.workshopType} onChange={e => setForm({...form, workshopType:e.target.value})}
                autoFocus className={inputCls} placeholder="e.g. Pottery, Painting, Jewellery making"/>
            </div>
            {error && <p className="ff-body text-xs text-red-600">{error}</p>}
            <div className="flex gap-2">
              <button onClick={back} className="ff-body text-sm font-medium px-4 py-2.5 rounded-full border border-stone-200 text-stone-500">Back</button>
              <button onClick={() => form.workshopType.trim() ? next() : setError("Please tell us the type of workshop.")}
                className="ff-body font-semibold text-sm py-2.5 rounded-full flex-1"
                style={{ backgroundColor: TEAL, color:"#fff" }}>Continue</button>
            </div>
          </div>
        )}

        {/* Step 3 — Other type (Other only) */}
        {step === 3 && isOther && (
          <div className="flex flex-col gap-3">
            <div>
              <label className="ff-body text-sm font-medium text-stone-700">Please tell us a bit more about what this would be</label>
              <input value={form.otherType} onChange={e => setForm({...form, otherType:e.target.value})}
                autoFocus className={inputCls} placeholder="Tell us what you have in mind"/>
            </div>
            {error && <p className="ff-body text-xs text-red-600">{error}</p>}
            <div className="flex gap-2">
              <button onClick={back} className="ff-body text-sm font-medium px-4 py-2.5 rounded-full border border-stone-200 text-stone-500">Back</button>
              <button onClick={() => form.otherType.trim() ? next() : setError("Please tell us a bit more.")}
                className="ff-body font-semibold text-sm py-2.5 rounded-full flex-1"
                style={{ backgroundColor: TEAL, color:"#fff" }}>Continue</button>
            </div>
          </div>
        )}

        {/* Step 4 — Qualifications (Fitness and Wellbeing only) */}
        {step === 4 && isFitness && (
          <div className="flex flex-col gap-3">
            <div>
              <label className="ff-body text-sm font-medium text-stone-700">What qualifications or certificates do you hold in this area?</label>
              <textarea value={form.qualifications} onChange={e => setForm({...form, qualifications:e.target.value})}
                autoFocus rows={3} className={inputCls}/>
            </div>
            {error && <p className="ff-body text-xs text-red-600">{error}</p>}
            <div className="flex gap-2">
              <button onClick={back} className="ff-body text-sm font-medium px-4 py-2.5 rounded-full border border-stone-200 text-stone-500">Back</button>
              <button onClick={() => form.qualifications.trim() ? next() : setError("Please list your qualification(s) or certificate(s).")}
                className="ff-body font-semibold text-sm py-2.5 rounded-full flex-1"
                style={{ backgroundColor: TEAL, color:"#fff" }}>Continue</button>
            </div>
          </div>
        )}

        {/* Sessions per week — reached straight from the purpose-detail step
            (Creative Workshop / Other) or after Qualifications (Fitness and Wellbeing) */}
        {((step === 4 && (isWorkshop || isOther)) || (step === 5 && isFitness)) && (
          <div className="flex flex-col gap-3">
            <div>
              <label className="ff-body text-sm font-medium text-stone-700">How many sessions per week will you be running?</label>
              <select value={form.sessionsPerWeek} onChange={e => setForm({...form, sessionsPerWeek:e.target.value})}
                className={inputCls}>
                <option value="">Select…</option>
                {SESSIONS_PER_WEEK_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            {error && <p className="ff-body text-xs text-red-600">{error}</p>}
            <div className="flex gap-2">
              <button onClick={back} className="ff-body text-sm font-medium px-4 py-2.5 rounded-full border border-stone-200 text-stone-500">Back</button>
              <button onClick={() => form.sessionsPerWeek ? next() : setError("Please select an option.")}
                className="ff-body font-semibold text-sm py-2.5 rounded-full flex-1"
                style={{ backgroundColor: TEAL, color:"#fff" }}>Continue</button>
            </div>
          </div>
        )}

        {/* Class size — final step */}
        {((step === 5 && (isWorkshop || isOther)) || (step === 6 && isFitness)) && (
          <div className="flex flex-col gap-3">
            <div>
              <label className="ff-body text-sm font-medium text-stone-700">What is the expected class size?</label>
              <input value={form.classSize} onChange={e => setForm({...form, classSize:e.target.value})}
                autoFocus className={inputCls} placeholder="e.g. 10–15 people"/>
            </div>
            {error && <p className="ff-body text-xs text-red-600">{error}</p>}
            <div className="flex gap-2">
              <button onClick={back} className="ff-body text-sm font-medium px-4 py-2.5 rounded-full border border-stone-200 text-stone-500">Back</button>
              <button onClick={submit} disabled={saving}
                className="ff-body font-semibold text-sm py-2.5 rounded-full flex-1 disabled:opacity-50"
                style={{ backgroundColor: TEAL, color:"#fff" }}>{saving ? "Submitting…" : "Submit enquiry"}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---- ADMIN PAGE (accessed at /admin — never linked from the user site) ---- */

function AdminClassCard({ cls, bookings, onMoveBooking, onAddMember, busy }) {
  const Icon = ICONS[cls.icon] || Sparkles;
  const now = useBookingTime();
  const today = bookingToday(now);
  const upcomingDates = classBookingSchedule(cls, now);
  const historyDates = classBookingDates(bookings, cls.id, []).filter(date => !upcomingDates.includes(date));
  const [showHistory, setShowHistory] = useState(false);
  const [scheduledDate, setScheduledDate] = useState(upcomingDates[0]);
  const [historyDate, setHistoryDate] = useState(historyDates[0]);
  const viewingHistory = showHistory && historyDates.length > 0;
  const dates = viewingHistory ? historyDates : upcomingDates;
  const chosenDate = viewingHistory ? historyDate : scheduledDate;
  const selectedDate = dates.includes(chosenDate) ? chosenDate : dates[0];
  const clsBookings = bookings
    .filter(b => b.sessionId === cls.id && bookingIsClassRegistration(b))
    .filter(b => cls.courseDates?.includes(selectedDate) && String(b.plan).toLowerCase().includes("course")
      ? !b.bookingDate || b.bookingDate.slice(0, 10) <= selectedDate
      : bookingMatchesClassDate(b, selectedDate))
    .sort((a,b) => new Date(a.createdAt||0) - new Date(b.createdAt||0));
  const hasCapacity = Number.isFinite(cls.capacity);
  const placesBooked = clsBookings.reduce((sum, booking) => sum + bookingPlaceCount(booking), 0);
  const pct = Math.min(100, cls.capacity ? (placesBooked / cls.capacity) * 100 : 0);
  const full = hasCapacity && placesBooked >= cls.capacity;
  return (
    <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
      {/* Class header */}
      <div className="p-5 border-b border-stone-100 flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: cls.color + "1A" }}>
            <Icon size={20} style={{ color: cls.color }}/>
          </div>
          <div>
            <h3 className="ff-display text-lg font-semibold" style={{ color: INK }}>{cls.name}</h3>
            <p className="ff-body text-sm text-stone-500">{cls.tagline}</p>
          </div>
        </div>
        {hasCapacity && <div className="text-right shrink-0">
          <p className="ff-display text-2xl font-bold" style={{ color: full ? "#B3261E" : TEAL }}>
            {placesBooked}
          </p>
          <p className="ff-body text-xs text-stone-400">of {cls.capacity}</p>
        </div>}
        </div>
        <ClassSchedule cls={cls}/>
        {cls.venue && <a href={cls.venueMap} target="_blank" rel="noopener noreferrer"
          className="ff-body inline-flex items-center gap-1.5 text-xs text-stone-400 hover:text-stone-600 transition -mt-1">
          <MapPin size={11}/>{cls.venue}
        </a>}
        <ClassDetails cls={cls} today={today}/>
      </div>

      {/* Progress bar */}
      <div className="px-4 pt-3 pb-2">
        {historyDates.length > 0 && <div className="flex flex-wrap gap-2 mb-3">
          <button onClick={() => setShowHistory(false)} aria-pressed={!viewingHistory}
            className="ff-body text-xs rounded-full border px-3 py-1.5">Upcoming lessons</button>
          <button onClick={() => setShowHistory(true)} aria-pressed={viewingHistory}
            className="ff-body text-xs rounded-full border px-3 py-1.5">Previous / other dates</button>
        </div>}
        {viewingHistory && <p className="ff-body text-xs text-stone-500 mb-3">Saved booking dates outside the current customer schedule.</p>}
        {dates.length > 0 ? (
          <label className="ff-body block text-xs font-semibold text-stone-500 mb-3">
            {viewingHistory ? "Saved booking date" : "Lesson date"}
            <select value={selectedDate} onChange={event => viewingHistory ? setHistoryDate(event.target.value) : setScheduledDate(event.target.value)}
              className="mt-1.5 block w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm font-normal text-stone-700">
              {dates.map(date => <option key={date} value={date}>
                {date === UNDATED_BOOKING ? "Date not recorded" : formatBookingDate(date)}
              </option>)}
            </select>
          </label>
        ) : <p className="ff-body text-xs text-stone-500 mb-3">{cls.courseDates ? "No upcoming course dates." : "No confirmed lesson dates."}</p>}
        {hasCapacity && <><div className="w-full bg-stone-100 rounded-full h-1.5">
          <div className="h-1.5 rounded-full transition-all"
            style={{ width: pct + "%", backgroundColor: full ? "#B3261E" : cls.color }}/>
        </div>
        <p className="ff-body text-xs mt-1.5" style={{ color: full ? "#B3261E" : "#8A8478" }}>
          {full ? "Class full" : `${cls.capacity - placesBooked} spaces remaining`}
        </p></>}
      </div>

      {!viewingHistory && upcomingDates.length > 0 && <div className="px-4 pb-3"><button disabled={busy || full} onClick={() => onAddMember({ session:cls, date:selectedDate, kind:cls.id === "self_defence" ? "course" : "class" })} className="ff-body rounded-full bg-[#1F4A42] text-white px-4 py-2 text-sm disabled:opacity-50">{full ? "Class full" : "Add member"}</button></div>}

      {/* Registered members list */}
      <div className="px-4 pb-4">
        {clsBookings.length === 0 ? (
          <p className="ff-body text-xs text-stone-400 py-2 text-center italic">No registrations yet</p>
        ) : (
          <div>
            <p className="ff-body text-xs font-semibold text-stone-500 uppercase tracking-wide mb-2">Registered</p>
            <div className="flex flex-col divide-y divide-stone-50">
              {clsBookings.map((b, i) => (
                <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <div className="flex items-center gap-2">
                    <span className="ff-body text-xs text-stone-400 w-5 text-right shrink-0">{i+1}.</span>
                    <span className="ff-body text-sm font-medium" style={{ color: INK }}>{b.name}</span>
                    {b.sessionId === "self_defence" && <span className="text-xs text-stone-500">{bookingPlaceCount(b)} {bookingPlaceCount(b) === 1 ? "place" : "places"}</span>}
                  </div>
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="ff-body text-xs text-stone-400 truncate">{b.email}</span>
                    {PAID_CLASS_IDS.has(cls.id) && (
                      <label className="sr-only" htmlFor={`move-booking-${b.id}`}>Move {b.name} to another date</label>
                    )}
                    {PAID_CLASS_IDS.has(cls.id) && (
                      <input id={`move-booking-${b.id}`} type="date" value={b.bookingDate || ""}
                        onChange={event => onMoveBooking(b.id, event.target.value || UNDATED_BOOKING)}
                        title={`Move ${b.name} to another lesson date`}
                        className="ff-body max-w-36 rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs text-stone-600"/>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function AdminPage() {
  const [adminSession, setAdminSession] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem("snb_admin_session")) || null; }
    catch { return null; }
  });
  const unlocked = !!adminSession;

  const [loginStep, setLoginStep]   = useState("credentials"); // credentials | mfa
  const [email, setEmail]           = useState("");
  const [password, setPassword]     = useState("");
  const [mfaCode, setMfaCode]       = useState("");
  const [mfaChallenge, setMfaChallenge] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [mfaSentMsg, setMfaSentMsg] = useState("");
  const [showAdminPw, setShowAdminPw] = useState(false);

  const { bookings:allBookings, setBookings, loading, loadError, reloadBookings } = useBookings(unlocked);
  const bookings=useMemo(()=>allBookings.filter(booking=>booking.type!=="referral_credit"),[allBookings]);
  const [recoveringBookings, setRecoveringBookings] = useState(false);
  const [bookingRecoveryNotice, setBookingRecoveryNotice] = useState("");
  const [manualBooking, setManualBooking] = useState(null);
  const [manualNotice, setManualNotice] = useState("");
  const attemptedBookingRecovery = useRef(false);
  const [members, setMembers]     = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [adminTab, setAdminTab]   = useState("members");
  const [statusFilter, setFilter] = useState("all");
  const [query, setQuery]         = useState("");
  const [memberQuery, setMQuery]  = useState("");
  const [notifSubject, setNSubject] = useState("");
  const [notifMessage, setNMessage] = useState("");
  const [notifStatus, setNStatus]   = useState("idle");

  // Auto-logout after 30 minutes of inactivity — same protection as the
  // main user-facing app, arguably even more important here.
  useIdleLogout(unlocked, handleAdminSignOut, 30);

  // Booking refreshes are handled by useBookings, preserving history on error.
  useEffect(() => {
    if (!unlocked) return;
    let active = true;
    Promise.all([
      storage.get("snb_users"),
      storage.get("studio_hire_enquiries"),
    ]).then(([u, e]) => {
      if (!active) return;
      setMembers(u || []);
      setEnquiries(e || []);
    });
    return () => { active = false; };
  }, [unlocked]);

  useEffect(() => {
    if (!unlocked) { attemptedBookingRecovery.current = false; return; }
    if (adminTab === "bookings" && !loading && !attemptedBookingRecovery.current) {
      attemptedBookingRecovery.current = true;
      recoverExistingBookings();
    }
  }, [unlocked, adminTab, loading]);

  function handleAdminSignOut() {
    sessionStorage.removeItem("snb_admin_session");
    setAdminSession(null);
    setManualBooking(null);
    setLoginStep("credentials");
    setEmail(""); setPassword(""); setMfaCode("");
  }

  async function handleLoginStep1() {
    const cleanEmail = email.trim().toLowerCase();
    if (!/\S+@\S+\.\S+/.test(cleanEmail)) return setLoginError("Please enter a valid email address.");
    if (!password) return setLoginError("Please enter your password.");
    const lock = lockMsg("admin_" + cleanEmail);
    if (lock) return setLoginError(lock);

    setLoginLoading(true); setLoginError("");
    try {
      const res = await callEdgeFunction("admin-auth", { step: "login", email: cleanEmail, password });
      if (res.mfaRequired) {
        clearAttempts("admin_" + cleanEmail);
        setMfaChallenge(res.challenge || "");
        setMfaSentMsg(`We've sent a 6-digit code to ${cleanEmail}.`);
        setLoginStep("mfa");
      }
    } catch (e) {
      recordFailure("admin_" + cleanEmail);
      const isConfig = isEdgeFunctionMissing(e);
      const serviceError = /resend|configured|email|network|fetch/i.test(e.message);
      setLoginError(isConfig
        ? "Admin login isn't set up yet — deploy the admin-auth Edge Function."
        : serviceError ? emailDeliveryError(e, "admin sign-in code") : "Incorrect email or password.");
    } finally { setLoginLoading(false); }
  }

  async function handleVerifyMfa() {
    if (!mfaCode || mfaCode.length !== 6) return setLoginError("Please enter the 6-digit code from your email.");
    setLoginLoading(true); setLoginError("");
    try {
      const cleanEmail = email.trim().toLowerCase();
      const res = await callEdgeFunction("admin-auth", { step: "verify_mfa", email: cleanEmail, code: mfaCode, challenge: mfaChallenge });
      if (res.success) {
        const session = { email: res.admin.email, loginAt: Date.now(), accessToken:res.access_token, expiresAt:res.expires_at };
        sessionStorage.setItem("snb_admin_session", JSON.stringify(session));
        setAdminSession(session);
      }
    } catch {
      setLoginError("Incorrect or expired code. Please try again.");
    } finally { setLoginLoading(false); }
  }

  async function handleResendMfaCode() {
    setLoginLoading(true); setLoginError("");
    try {
      const res = await callEdgeFunction("admin-auth", { step: "login", email: email.trim().toLowerCase(), password });
      setMfaChallenge(res.challenge || "");
      setMfaSentMsg("New code sent — check your email.");
    } catch {
      setLoginError("Couldn't resend the code — please try again.");
    } finally { setLoginLoading(false); }
  }

  async function updateStatus(id, status) {
    const booking = bookings.find(b => b.id === id);
    if (!booking || booking.status === status) return;
    if (status === "check_payment") {
      const result = await callEdgeFunction("gocardless-sync", { booking_id: id });
      await reloadBookings();
      if (!result.allocated) throw new Error(bookingSyncIssue(result));
      return;
    }
    const { error } = await supabase.from("bookings").update({ status }).eq("id", id);
    if (error) throw new Error(error.message);
    setBookings(current => current.map(b => b.id === id ? { ...b, status } : b));
    try {
      if (status === "cancelled") {
        await callEdgeFunction("send-email", cancellationEmail(booking));
      } else if (status === "paid" && booking.plan.toLowerCase().includes("bank transfer")) {
        const session = getSessionInfo(booking.sessionId);
        await callEdgeFunction("send-email", { ...booking, type:"payment_confirmation",
          session_name:booking.sessionName,
          booking_dates:session?.courseDates?.map(formatBookingDate).join(", ") || formatBookingDate(booking.bookingDate) });
      }
    } catch { throw new Error("Status saved, but confirmation emails could not be sent. Please contact Shams@snbhive.com."); }
  }

  async function moveBooking(id, bookingDate) {
    const date = bookingDate === UNDATED_BOOKING ? null : bookingDate;
    const { error } = await supabase.from("bookings").update({ booking_date:date }).eq("id", id);
    if (error) throw new Error(error.message);
    setBookings(current => current.map(booking => booking.id === id ? { ...booking, bookingDate:date } : booking));
  }

  async function recoverExistingBookings() {
    setRecoveringBookings(true); setBookingRecoveryNotice("");
    let restored = 0, unchecked = 0;
    const ids = bookingSyncIds(bookings);
    try {
      for (const id of ids) {
        try {
          const result = await callEdgeFunction("gocardless-sync", { booking_id: id });
          if (result.allocated) restored++;
          else {
            unchecked++;
          }
        } catch (error) {
          unchecked++;
        }
      }
      await reloadBookings();
      setBookingRecoveryNotice(ids.length
        ? `${restored} completed booking group(s) restored and marked Paid. ${unchecked} group(s) need checking in GoCardless. No new payment was requested.`
        : "No Direct Debit booking groups were eligible for checking. Check the booking plan and type.");
    } finally { setRecoveringBookings(false); }
  }

  async function handleSendBlast() {
    if (!notifSubject.trim() || !notifMessage.trim()) return;
    setNStatus("sending");
    try {
      const users = ((await storage.get("snb_users")) || []).filter(emailMarketingEligible);
      let sent = 0;
      for (const u of users) {
        await callEdgeFunction("send-email", { type:"blast", to_email:u.email, to_name:u.name, subject:notifSubject, message:notifMessage });
        sent++;
        setNStatus(`sending_${sent}_${users.length}`);
        await new Promise(r => setTimeout(r, 200));
      }
      setNStatus("sent");
      setTimeout(() => setNStatus("idle"), 5000);
    } catch(e) {
      setNStatus(e.message === "EDGE_NOT_CONFIGURED" ? "not_configured" : "error");
      setTimeout(() => setNStatus("idle"), 5000);
    }
  }

  // ── Login screen ───────────────────────────────────────────────────
  if (!unlocked) return (
    <div className="snb-page flex flex-1 flex-col items-center justify-center px-4"
         style={{ backgroundColor: BG }}>
      <div className="w-full max-w-xs">
        <div className="text-center mb-8">
          <div className="mx-auto mb-3 flex justify-center">
            <div className="flex items-center justify-center rounded-2xl overflow-hidden" style={{ backgroundColor:BG, padding:"14px 28px" }}>
              <img className="snb-logo" src={LOGO} alt="SNB Hive" style={{ height:"160px" }} onError={e => { e.target.style.display = "none"; }}/>
            </div>
          </div>
          <p className="ff-body text-sm font-semibold" style={{ color: INK }}>Admin Dashboard</p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-6 flex flex-col gap-4 shadow-sm">

          {loginStep === "credentials" && (<>
            <div>
              <label className="ff-body text-sm font-medium text-stone-700">Email address</label>
              <input type="email" value={email} autoFocus
                onChange={e => { setEmail(e.target.value); setLoginError(""); }}
                onKeyDown={e => e.key === "Enter" && handleLoginStep1()}
                className="ff-body mt-1 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2"
                placeholder="you@snbhive.com"/>
            </div>
            <div>
              <label className="ff-body text-sm font-medium text-stone-700">Password</label>
              <div className="relative mt-1">
                <input type={showAdminPw ? "text" : "password"} value={password}
                  onChange={e => { setPassword(e.target.value); setLoginError(""); }}
                  onKeyDown={e => e.key === "Enter" && handleLoginStep1()}
                  className="ff-body w-full rounded-xl border border-stone-200 px-3 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2"
                  placeholder="••••••••"/>
                <button type="button" onClick={() => setShowAdminPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400">
                  {showAdminPw ? <EyeOff size={16}/> : <Eye size={16}/>}
                </button>
              </div>
            </div>
            {loginError && <p className="ff-body text-xs text-red-600 text-center">{loginError}</p>}
            <button onClick={handleLoginStep1} disabled={loginLoading}
              className="ff-body font-semibold text-sm py-3 rounded-full disabled:opacity-50"
              style={{ backgroundColor: TEAL, color: "#fff" }}>
              {loginLoading ? "Checking…" : "Sign in"}
            </button>
          </>)}

          {loginStep === "mfa" && (<>
            <div className="text-center mb-1">
              <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3" style={{backgroundColor:"#E9F1EC"}}>
                <Mail size={20} style={{color:TEAL}}/>
              </div>
              <p className="ff-body text-xs text-stone-500">{mfaSentMsg}</p>
            </div>
            <div>
              <label className="ff-body text-sm font-medium text-stone-700">Verification code</label>
              <input value={mfaCode} onChange={e => { setMfaCode(e.target.value.replace(/\D/g,"").slice(0,6)); setLoginError(""); }}
                onKeyDown={e => e.key === "Enter" && handleVerifyMfa()}
                type="text" inputMode="numeric" maxLength={6}
                className="ff-body mt-1 w-full rounded-xl border border-stone-200 px-3 py-3 text-center tracking-[0.5em] text-lg font-semibold focus:outline-none focus:ring-2"
                placeholder="000000"/>
            </div>
            {loginError && <p className="ff-body text-xs text-red-600 text-center">{loginError}</p>}
            <button onClick={handleVerifyMfa} disabled={loginLoading || mfaCode.length !== 6}
              className="ff-body font-semibold text-sm py-3 rounded-full disabled:opacity-50"
              style={{ backgroundColor: TEAL, color: "#fff" }}>
              {loginLoading ? "Verifying…" : "Verify & sign in"}
            </button>
            <div className="flex items-center justify-between">
              <button onClick={handleResendMfaCode} disabled={loginLoading} className="ff-body text-xs text-stone-400 hover:text-stone-600">
                Resend code
              </button>
              <button onClick={() => { setLoginStep("credentials"); setMfaCode(""); setLoginError(""); }} className="ff-body text-xs text-stone-400 hover:text-stone-600">
                Go back
              </button>
            </div>
          </>)}

        </div>
      </div>
    </div>
  );

  // ── Dashboard ─────────────────────────────────────────────────────────
  const visibleBookings = bookings;
  const filtered = visibleBookings.filter(b => {
    if (statusFilter !== "all" && b.status !== statusFilter) return false;
    if (query && !(`${b.name} ${b.email} ${b.sessionName}`.toLowerCase().includes(query.toLowerCase()))) return false;
    return true;
  }).slice().reverse();

  const active       = bookings.filter(bookingIsActive);
  const totalPaid    = active.filter(b => b.status === "paid").reduce((s,b) => s + Number(b.amount||0), 0);
  const totalPending = active.filter(b => b.status === "pending_payment").reduce((s,b) => s + Number(b.amount||0), 0);
  const classCount   = active.filter(b => b.type === "class").length;
  const retreatCount = active.filter(b => b.type === "retreat").length;

  return (
    <div className="snb-page flex-1" style={{ backgroundColor: BG }}>

      {/* Header */}
      <div style={{ backgroundColor: TEAL }}>
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center rounded-xl overflow-hidden" style={{ backgroundColor:BG, padding:"6px 14px" }}>
              <img className="snb-logo" src={LOGO} alt="SNB Hive" style={{ height:"56px" }} onError={e => { e.target.style.display = "none"; }}/>
            </div>
            <div>
              <p className="ff-display text-base font-semibold" style={{ color: GOLD }}>SNB Hive</p>
              <p className="ff-body text-xs" style={{ color: "rgba(255,255,255,0.6)" }}>Admin Dashboard</p>
            </div>
          </div>
          <button onClick={handleAdminSignOut}
            className="ff-body text-xs px-3 py-1.5 rounded-full"
            style={{ backgroundColor: "rgba(255,255,255,0.15)", color: "#fff" }}>
            Sign out
          </button>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6 flex flex-col gap-6">
        <BookingLoadNotice error={loadError} onRetry={reloadBookings}/>
        {bookingRecoveryNotice && <p role="status" className="ff-body text-sm text-stone-600">{bookingRecoveryNotice}</p>}
        {manualNotice && <p role="status" className="ff-body text-sm text-stone-600">{manualNotice}</p>}
        {manualBooking && <AdminAddMember {...manualBooking} members={members} adminSession={adminSession} invoke={callEdgeFunction}
          onClose={() => setManualBooking(null)} onReauthenticate={handleAdminSignOut}
          onSaved={booking => { setManualNotice(`${booking.name} has been added to ${booking.session_name}.`); reloadBookings(); }}/>}

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: "Total members",      value: members.length,                 color: TEAL },
            { label: "Confirmed revenue",  value: `£${totalPaid.toFixed(2)}`,    color: TEAL },
            { label: "Awaiting payment",   value: `£${totalPending.toFixed(2)}`, color: "#9A7426" },
            { label: "Class bookings",     value: classCount,                     color: INK },
            { label: "Retreat bookings",   value: retreatCount,                   color: INK },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-xl border border-stone-200 p-4 shadow-sm">
              <p className="ff-body text-xs text-stone-500">{s.label}</p>
              <p className="ff-display text-2xl font-semibold mt-1" style={{ color: s.color }}>{s.value}</p>
            </div>
          ))}
        </div>

        {/* Tab navigation */}
        <div className="flex flex-wrap gap-1 bg-stone-100 rounded-2xl sm:rounded-full p-1 w-fit max-w-full">
          {[["members","Members"],["bookings","Bookings"],["classes","Classes"],["studio-hire","Studio Hire"]].map(([key, label]) => {
            const count = key==="members" ? members.length
              : key==="classes" ? CLASS_CATALOGUE.length
              : key==="studio-hire" ? enquiries.length
              : bookings.length;
            return (
              <button key={key} onClick={() => setAdminTab(key)}
                className="ff-body text-xs sm:text-sm font-medium px-3 sm:px-5 py-1.5 rounded-full transition"
                style={{
                  backgroundColor: adminTab===key ? "#fff" : "transparent",
                  color: adminTab===key ? INK : "#8A8478",
                  boxShadow: adminTab===key ? "0 1px 2px rgba(0,0,0,0.08)" : "none"
                }}>
                {label} ({count})
              </button>
            );
          })}
        </div>

        {/* ── BOOKINGS TAB ── */}
        {adminTab === "bookings" && <>
        <button onClick={recoverExistingBookings} disabled={recoveringBookings} className="ff-body text-sm font-semibold underline disabled:opacity-50 self-start" style={{ color: TEAL }}>
          {recoveringBookings ? "Checking original payments…" : "Restore completed bookings"}
        </button>

        {/* Filters + search */}
        <div className="flex flex-wrap items-center gap-2 justify-between">
          <div className="flex gap-1.5 flex-wrap">
            {["all","paid","confirmed","pending_payment","pending_checkout","waitlisted","cancelled"].map(s => (
              <button key={s} onClick={() => setFilter(s)}
                className="ff-body text-xs font-medium px-3 py-1.5 rounded-full transition"
                style={{ backgroundColor: statusFilter===s ? TEAL : "#F3F1EA", color: statusFilter===s ? "#fff" : "#6B6457" }}>
                {s === "all" ? "All" : STATUS_META[s]?.label || s}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400"/>
              <input value={query} onChange={e => setQuery(e.target.value)}
                placeholder="Search name, email, class…"
                className="ff-body rounded-full border border-stone-200 pl-8 pr-3 py-1.5 text-xs w-48 focus:outline-none"/>
            </div>
            <button onClick={() => {
              const headers = ["Name","Email","Phone","Session","Date","Time","Plan","Amount","Status","Booked at"];
              const rows = visibleBookings.map(b => {
                const session = getSessionInfo(b.sessionId);
                return [b.name,b.email,b.phone,b.sessionName,b.bookingDate||session?.day||"",session?.time||"",b.plan,b.amount,b.status,b.createdAt];
              });
              downloadCSV(headers, rows, `snb-bookings-${new Date().toISOString().slice(0,10)}.csv`, { textColumns: [2] });
            }} className="ff-body inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border border-stone-200 bg-white text-stone-600 hover:bg-stone-50">
              <Download size={13}/> Export CSV
            </button>
          </div>
        </div>

        {/* Bookings table */}
        <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
          {loading ? (
            <div className="flex justify-center py-16"><Loader2 className="animate-spin text-stone-300"/></div>
          ) : loadError && bookings.length === 0 ? (
            <p className="ff-body text-sm text-stone-500 text-center py-16">Booking history could not be loaded. Please retry above.</p>
          ) : filtered.length === 0 ? (
            <p className="ff-body text-sm text-stone-400 text-center py-16">No bookings match this filter.</p>
          ) : (
            <div>
              <table className="hidden sm:table w-full table-fixed border-collapse text-left">
                <colgroup>
                  <col className="w-[24%]"/><col className="w-[25%]"/><col className="w-[10%]"/>
                  <col className="w-[14%]"/><col className="w-[15%]"/><col className="w-[12%]"/>
                </colgroup>
                <thead className="bg-stone-50 border-b border-stone-200">
                  <tr className="ff-body text-xs font-semibold text-stone-500">
                    <th scope="col" className="px-3 py-3">Member</th>
                    <th scope="col" className="px-3 py-3">Booking</th>
                    <th scope="col" className="px-2 py-3 text-right">Amount</th>
                    <th scope="col" className="px-3 py-3">Status</th>
                    <th scope="col" className="px-3 py-3">Booked on</th>
                    <th scope="col" className="px-3 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {filtered.map(b => {
                    const session = getSessionInfo(b.sessionId);
                    const bookedOn = b.createdAt ? new Date(b.createdAt) : null;
                    const hasValidBookedOn = bookedOn && !Number.isNaN(bookedOn.getTime());
                    return (
                      <tr key={b.id} className="hover:bg-stone-50 transition align-middle">
                        <td className="px-3 py-3 min-w-0">
                          <p className="ff-body font-medium text-sm truncate" style={{ color: INK }}>{b.name || "-"}</p>
                          <p className="ff-body text-xs text-stone-500 truncate" title={b.email}>{b.email || "-"}</p>
                          <p className="ff-body text-xs text-stone-400 truncate">{b.phone || "-"}</p>
                        </td>
                        <td className="px-3 py-3 min-w-0">
                          <p className="ff-body text-sm font-medium">{b.sessionName || "-"}</p>
                          {b.sessionId === "self_defence" && <p className="ff-body text-xs text-stone-500">{bookingPlaceCount(b)} places</p>}
                          {session?.day && session?.time && (
                            <p className="ff-body text-xs text-stone-500">{b.bookingDate ? formatBookingDate(b.bookingDate) : session.day} · {plainDashes(session.time)}</p>
                          )}
                          <p className="ff-body text-xs text-stone-400 mt-0.5">{plainDashes(b.plan)}</p>
                        </td>
                        <td className="ff-body text-sm font-semibold px-2 py-3 text-right whitespace-nowrap">
                          £{typeof b.amount === "number" ? b.amount.toFixed(2) : b.amount}
                        </td>
                        <td className="px-3 py-3"><AdminBookingStatus booking={b}/></td>
                        <td className="ff-body text-xs text-stone-600 px-3 py-3">
                          {hasValidBookedOn ? bookedOn.toLocaleDateString("en-GB", { day:"numeric", month:"short", year:"numeric" }) : "-"}
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex justify-end">
                            <BookingActions booking={b} onStatusChange={updateStatus}/>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="sm:hidden divide-y divide-stone-100">
                {filtered.map(b => {
                  const session = getSessionInfo(b.sessionId);
                  const bookedOn = b.createdAt ? new Date(b.createdAt) : null;
                  return (
                    <div key={b.id} className="p-4 flex flex-col gap-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="ff-body font-semibold text-sm truncate" style={{ color: INK }}>{b.name || "-"}</p>
                          <p className="ff-body text-xs text-stone-500 break-all">{b.email || "-"}</p>
                          <p className="ff-body text-xs text-stone-400">{b.phone || "-"}</p>
                        </div>
                        <AdminBookingStatus booking={b}/>
                      </div>
                      <div className="flex justify-between gap-3">
                        <div>
                          <p className="ff-body text-sm font-medium">{b.sessionName || "-"}</p>
                          {b.sessionId === "self_defence" && <p className="ff-body text-xs text-stone-500">{bookingPlaceCount(b)} places</p>}
                          {session?.day && session?.time && <p className="ff-body text-xs text-stone-500">{b.bookingDate ? formatBookingDate(b.bookingDate) : session.day} · {plainDashes(session.time)}</p>}
                          <p className="ff-body text-xs text-stone-400">{plainDashes(b.plan)}</p>
                        </div>
                        <p className="ff-body text-sm font-semibold whitespace-nowrap">£{typeof b.amount === "number" ? b.amount.toFixed(2) : b.amount}</p>
                      </div>
                      <div className="flex items-center justify-between border-t border-stone-100 pt-2">
                        <p className="ff-body text-xs text-stone-500">Booked {bookedOn && !Number.isNaN(bookedOn.getTime()) ? bookedOn.toLocaleDateString("en-GB", { day:"numeric", month:"short", year:"numeric" }) : "-"}</p>
                        <BookingActions booking={b} onStatusChange={updateStatus}/>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>


        </> /* end bookings tab */}

        {/* ── MEMBERS TAB ── */}
        {adminTab === "members" && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <div className="relative flex-1 max-w-xs">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400"/>
                <input value={memberQuery} onChange={e => setMQuery(e.target.value)}
                  placeholder="Search name, email or phone…"
                  className="ff-body w-full rounded-full border border-stone-200 pl-8 pr-3 py-1.5 text-xs focus:outline-none"/>
              </div>
              <button onClick={() => {
                const headers = ["Name","Email","Phone","Signed Up","Email Marketing","WhatsApp Group","Preferences Updated","Consent Version"];
                const rows = members.map(m => [m.name, m.email, m.phone||"", m.createdAt ? new Date(m.createdAt).toLocaleDateString("en-GB") : "",
                  emailMarketingEligible(m) ? "Opted in" : "Not opted in", m.marketingWhatsappOptIn === true ? "Opted in" : "Not opted in", m.marketingConsentUpdatedAt || "", m.marketingConsentVersion || ""]);
                downloadCSV(headers, rows, "snb-members.csv", { textColumns: [2] });
              }} className="ff-body inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border border-stone-200 bg-white text-stone-600 hover:bg-stone-50">
                <Download size={13}/> Export CSV
              </button>
            </div>

            <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
              <div className="grid grid-cols-4 gap-4 px-4 py-2.5 bg-stone-50 border-b border-stone-100">
                {["Full Name","Email","Mobile","Signed Up"].map(h => (
                  <p key={h} className="ff-body text-xs font-semibold text-stone-500 uppercase tracking-wide">{h}</p>
                ))}
              </div>
              {members.length === 0 ? (
                <p className="ff-body text-sm text-stone-400 text-center py-12">No members yet.</p>
              ) : members
                .filter(m => !memberQuery || (m.name+" "+m.email+" "+(m.phone||"")).toLowerCase().includes(memberQuery.toLowerCase()))
                .slice().sort((a,b) => new Date(b.createdAt||0) - new Date(a.createdAt||0))
                .map(m => (
                  <div key={m.id} className="grid grid-cols-4 gap-4 px-4 py-3 border-b border-stone-50 hover:bg-stone-50 transition last:border-0">
                    <div><p className="ff-body text-sm font-medium" style={{ color: INK }}>{m.name}</p>
                      <p className="ff-body text-xs text-stone-500">Email marketing: {emailMarketingEligible(m) ? "Opted in" : "Not opted in"}<br/>WhatsApp group: {m.marketingWhatsappOptIn === true ? "Opted in" : "Not opted in"}</p></div>
                    <p className="ff-body text-sm text-stone-500 truncate">{m.email}</p>
                    <p className="ff-body text-sm text-stone-500">{m.phone || "—"}</p>
                    <p className="ff-body text-sm text-stone-500">
                      {m.createdAt ? new Date(m.createdAt).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"}) : "—"}
                    </p>
                  </div>
                ))
              }
            </div>

            {/* Send notification */}
            <div className="bg-white rounded-xl border border-stone-200 p-5 shadow-sm flex flex-col gap-3">
              <p className="ff-body text-sm font-semibold flex items-center gap-2" style={{ color: INK }}>
                <Bell size={15}/> Send marketing email to opted-in members
              </p>
              <p className="ff-body text-xs text-stone-500">{members.filter(emailMarketingEligible).length} members have opted in to email marketing. Each email includes an unsubscribe link.</p>
              <input value={notifSubject} onChange={e => setNSubject(e.target.value)}
                placeholder="Subject — e.g. New class added!"
                className="ff-body w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2"/>
              <textarea value={notifMessage} onChange={e => setNMessage(e.target.value)}
                placeholder="Your marketing message…" rows={4}
                className="ff-body w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 resize-none"/>
              {notifStatus === "not_configured" && (
                <p className="ff-body text-xs text-amber-600 bg-amber-50 rounded-lg px-3 py-2">
                  Email not configured — deploy the Supabase Edge Function and add secrets.
                </p>
              )}
              {notifStatus.startsWith("sending_") && (() => {
                const [,sent,total] = notifStatus.split("_");
                return <p className="ff-body text-xs text-stone-500">Sending… {sent} of {total}</p>;
              })()}
              {notifStatus === "sent"  && <p className="ff-body text-xs text-green-700 bg-green-50 rounded-lg px-3 py-2">✓ Marketing emails sent. Members who have unsubscribed were skipped.</p>}
              {notifStatus === "error" && <p className="ff-body text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">Failed — please try again.</p>}
              <button onClick={handleSendBlast}
                disabled={notifStatus.startsWith("sending")||!notifSubject.trim()||!notifMessage.trim()||!members.some(emailMarketingEligible)}
                className="ff-body inline-flex items-center justify-center gap-2 font-semibold text-sm py-2.5 rounded-full disabled:opacity-50"
                style={{ backgroundColor: TEAL, color: "#fff" }}>
                {notifStatus.startsWith("sending") ? <Loader2 size={14} className="animate-spin"/> : <><Send size={14}/> Send to opted-in members</>}
              </button>
            </div>
          </div>
        )}

        {/* ── CLASSES TAB ── */}
        {adminTab === "classes" && (
          <div className="grid sm:grid-cols-2 gap-4 w-full max-w-3xl mx-auto">
            {CLASS_CATALOGUE.map(cls => cls.id === "tasters"
              ? <TasterCard key={cls.id} classes={TASTER_CLASSES} bookings={bookings} admin busy={loading || !!loadError} onAddMember={setManualBooking}/>
              : <AdminClassCard key={cls.id} cls={cls} bookings={bookings} onMoveBooking={moveBooking} busy={loading || !!loadError} onAddMember={setManualBooking}/>)}
          </div>
        )}

        {/* ── STUDIO HIRE TAB ── */}
        {adminTab === "studio-hire" && (
          <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
            {enquiries.length === 0 ? (
              <p className="ff-body text-sm text-stone-400 text-center py-16">No studio hire enquiries yet.</p>
            ) : (
              <div className="divide-y divide-stone-100">
                {enquiries.slice().sort((a,b) => new Date(b.createdAt||0) - new Date(a.createdAt||0)).map(e => (
                  <div key={e.id} className="px-4 py-3 flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="ff-body text-sm font-semibold" style={{ color: INK }}>{e.name}</p>
                      <p className="ff-body text-xs text-stone-400">
                        {e.createdAt ? new Date(e.createdAt).toLocaleString("en-GB",{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"}) : "—"}
                      </p>
                    </div>
                    <p className="ff-body text-xs text-stone-500">{e.email}{e.phone ? ` · ${e.phone}` : ""}</p>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      <Pill>{e.purpose}</Pill>
                      {e.fitnessType && <Pill>{e.fitnessType}</Pill>}
                      {e.workshopType && <Pill>{e.workshopType}</Pill>}
                      {e.otherType && <Pill>{e.otherType}</Pill>}
                      <Pill>{e.sessionsPerWeek} session{e.sessionsPerWeek === "1" ? "" : "s"}/week</Pill>
                      <Pill>Class size: {e.classSize}</Pill>
                    </div>
                    {e.qualifications && (
                      <p className="ff-body text-xs text-stone-500 mt-1"><span className="font-medium text-stone-600">Qualifications:</span> {e.qualifications}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}

/* ---- MAIN APP ---- */

// ── Top-level router ─────────────────────────────────────────────────────────
// /admin  → AdminPage  (private, passcode protected)
// /       → BookingApp (public-facing booking site)
export default function App() {
  const path = window.location.pathname;
  const isTermsPage = path.startsWith("/terms");
  let page = <BookingApp/>;
  if (path.startsWith("/payment-complete")) page = <PaymentCompletePage/>;
  else if (path.startsWith("/admin")) page = <AdminPage/>;
  else if (path.startsWith("/privacy")) page = <PrivacyPage/>;
  else if (isTermsPage) page = <TermsPage/>;

  return (
    <div className="snb-app flex min-h-svh flex-col">
      {page}
      <footer className="snb-footer border-t px-4 py-4 text-center text-sm">
        <a href="/terms" aria-current={isTermsPage ? "page" : undefined} className="font-medium underline underline-offset-4">
          Terms and Conditions
        </a>
      </footer>
    </div>
  );
}

function PaymentCompletePage() {
  const bookingId = new URLSearchParams(window.location.search).get("booking_id");
  const [phase, setPhase] = useState("checking");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    let timer;
    let attempts = 0;
    const check = async () => {
      if (!bookingId) { if (active) setPhase("error"); return; }
      try {
        const result = await callEdgeFunction("gocardless-sync", { booking_id: bookingId });
        if (!active) return;
        if (result.allocated) { setPhase("reserved"); return; }
        if (result.reason === "cancelled") { setPhase("cancelled"); return; }
        if (++attempts < 8) timer = setTimeout(check, 1500);
        else setPhase("pending");
      } catch { if (active) setPhase("error"); }
    };
    setPhase("checking");
    check();
    return () => { active = false; clearTimeout(timer); };
  }, [bookingId, retry]);
  return (
    <div className="snb-page flex flex-1 items-center justify-center p-5" style={{ backgroundColor:BG }}>
      <div className="ff-body bg-white rounded-3xl border border-stone-200 shadow-sm max-w-md w-full p-7 text-center">
        <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto" style={{ backgroundColor:"#E9F1EC" }}>
          {phase === "checking" ? <Loader2 size={27} className="animate-spin" style={{ color:TEAL }}/> : <Check size={27} style={{ color:TEAL }}/>}
        </div>
        <h1 className="ff-display text-2xl font-semibold mt-4" style={{ color:INK }}>{phase === "reserved" ? "You're booked! 🎉" : phase === "cancelled" ? "This booking was cancelled" : "Confirming your class places"}</h1>
        <p className="text-sm text-stone-500 leading-relaxed mt-2">
          {phase === "reserved" ? "Your payment setup is complete and your class places are reserved and marked Paid. They now appear in My bookings. GoCardless will collect your Direct Debit automatically; you do not need to pay or book again."
            : phase === "cancelled" ? "This checkout belongs to a cancelled booking. Please contact Shams if you need help."
            : phase === "checking" ? "We're checking your completed payment setup and allocating your selected class dates. Please don't start another payment."
            : "We couldn't confirm your payment setup yet. Check again or contact Shams before trying another payment. Your original booking has been kept."}
        </p>
        {["pending", "error"].includes(phase) && <button onClick={() => setRetry(value => value + 1)} className="mt-4 text-sm font-semibold underline" style={{ color:TEAL }}>Check again</button>}
        {bookingId && <p className="text-xs text-stone-400 mt-3">Booking reference: {bookingId.slice(0, 8).toUpperCase()}</p>}
        <a href="/?tab=bookings" className="inline-flex justify-center w-full font-semibold text-sm py-3 rounded-full mt-5" style={{ backgroundColor:TEAL, color:"#fff" }}>
          Return to my bookings
        </a>
      </div>
    </div>
  );
}

function initialCustomerTab() {
  const refreshing = window.performance.getEntriesByType("navigation")[0]?.type === "reload";
  return !refreshing && new URLSearchParams(window.location.search).get("tab") === "bookings" ? "bookings" : "classes";
}

function BookingApp() {
  const { requestPolicy, policyDialog } = useCheckoutPolicy();
  const [currentUser, setCurrentUser]       = useState(null);
  const [authLoading, setAuthLoading]       = useState(true);
  const [tab, setTab]                       = useState(initialCustomerTab);
  const { bookings, setBookings, loading, loadError, reloadBookings } = useBookings(!!currentUser);
  const eligibleTasters = useTasterEligibility(currentUser, bookings);
  const [tasterBooking, setTasterBooking] = useState(false);
  const availableTasters = TASTER_CLASSES.filter(cls => eligibleTasters.includes(cls.id) &&
    !tasterBookingUsed(userTasterBooking(bookings, currentUser, cls.id)) &&
    !(cls.id === "zumba" && userHasBookedRegularClass(bookings, currentUser, cls.id)));
  const [courseBooking, setCourseBooking] = useState(null);
  const [openingCourse, setOpeningCourse] = useState(false);
  const courseAttempt = useRef(null);
  const [courseError, setCourseError] = useState("");
  const [modalSession, setModalSession]     = useState(null);
  const [modalType, setModalType]           = useState(null);
  const [showOpenDay, setShowOpenDay]       = useState(false);
  const [workshopModal, setWorkshopModal]   = useState(null);
  const [showPilatesEnquiry, setShowPilatesEnquiry] = useState(false);
  const [waitlistConfirmation, setWaitlistConfirmation] = useState(null);
  const customerTabs = [
    { id:"classes", label:"Classes", shortLabel:"Classes", icon:Dumbbell },
    { id:"retreats", label:"Retreats", shortLabel:"Retreats", icon:Sparkles },
    { id:"studio-hire", label:"Studio Hire", shortLabel:"Hire", icon:MapPin },
    { id:"bookings", label:"My bookings", shortLabel:"Bookings", icon:Calendar },
    { id:"referrals", label:"Referral Scheme", shortLabel:"Referrals", icon:UserPlus },
    { id:"account", label:"Account", shortLabel:"Account", icon:ShieldCheck },
  ];

  // Checkout return links select My bookings once. Keep the URL clean so a
  // refresh or a saved app address opens the normal Classes landing page.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.has("tab")) {
      url.searchParams.delete("tab");
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    }
  }, []);

  // Restore session on load — check expiry
  useEffect(() => {
    (async () => {
      try {
        const s = await storage.get("snb_session");
        if (s) {
          if (s.expiresAt && s.expiresAt < Date.now()) {
            await storage.remove("snb_session"); // expired — force re-login
          } else {
            setCurrentUser(s);
          }
        }
      } catch {}
      setAuthLoading(false);
    })();
  }, []);

  // Start the separate welcome immediately after verification. Delivery failure
  // must not block account access. Retry pending delivery while the app is open,
  // on focus and after refresh; the server checks the code and deduplicates.
  useEffect(() => {
    if (!currentUser?.email) return;
    let active = true, busy = false;
    async function deliverWelcome() {
      if (!active || busy) return;
      busy = true;
      try {
        const pending = await storage.get("snb_welcome_pending");
        if (!pending || pending.email !== currentUser.email) return;
        if (pending.expiresAt < Date.now()) { await storage.remove("snb_welcome_pending"); return; }
        const result = await callEdgeFunction("send-email", { type:"welcome", to_email:pending.email, code:pending.code });
        if (result.success) {
          const latest = await storage.get("snb_welcome_pending");
          if (latest?.email === pending.email && latest?.expiresAt === pending.expiresAt) await storage.remove("snb_welcome_pending");
        }
      } catch { console.error("[SNB] Welcome email delivery deferred; account access is available."); }
      finally { busy = false; }
    }
    deliverWelcome();
    const timer = window.setInterval(deliverWelcome, 60000);
    window.addEventListener("focus", deliverWelcome);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener("focus", deliverWelcome); };
  }, [currentUser?.email]);

  useEffect(() => {
    if (!currentUser?.id) return;
    let active = true;
    async function refreshPreferences() {
      try {
        const user = await storage.getUser(currentUser.id);
        if (active) setCurrentUser(previous => previous?.id === user.id ? { ...previous, ...marketingSnapshot(user) } : previous);
      } catch { /* Account preferences provides a retry if this request fails. */ }
    }
    refreshPreferences();
    window.addEventListener("focus", refreshPreferences);
    return () => { active = false; window.removeEventListener("focus", refreshPreferences); };
  }, [currentUser?.id]);

  // Show the Open Day popup once per browser session after login — not on
  // every render/navigation, but again on a fresh session (new tab/browser
  // restart) so returning users still see it once more.
  useEffect(() => {
    if (!currentUser || !OPEN_DAY.enabled) return;
    if (!sessionStorage.getItem("openday_seen")) {
      setShowOpenDay(true);
      sessionStorage.setItem("openday_seen", "1");
    }
  }, [currentUser]);

  // Auto-logout after 30 minutes of inactivity. Separate from the existing
  // 30-day expiresAt check above — that's a "how long can this login stay
  // valid at all" cap, this is "sign out if nobody's actually using it".
  useIdleLogout(!!currentUser, handleSignOut, 30);

  const today = useBookingDay();
  function bookedCount(id) {
    return bookings.filter(b => b.sessionId===id && bookingIsClassRegistration(b) && bookingIsUpcoming(b, today, getSessionInfo(id)?.courseDates)).reduce((sum, booking) => sum + bookingPlaceCount(booking), 0);
  }
  function getUserBookingType(id) {
    if (!currentUser) return null;
    const upcoming = bookings.filter(b => b.sessionId===id && b.status !== "waitlisted" && bookingIsActive(b) && !isTasterBooking(b)
      && bookingBelongsToUser(b, currentUser) &&
      bookingIsUpcoming(b, today, getSessionInfo(id)?.courseDates));
    const b = upcoming.find(b => isClassMembershipPlan(b.plan)) || upcoming[0];
    if (!b) return null;
    const plan = (b.plan || "").toLowerCase();
    if (plan.includes("waitlist")) return "waitlist";
    if (plan.includes("taster")) return "taster";
    if (isMixMatchPlan(b.plan)) return "mix_match";
    if (plan.includes("membership")) return "membership";
    if (plan.includes("course")) return "course";
    return "payg";
  }

  async function persist(next) {
    // Write only changed rows: upserting a stale full list can undo a webhook's
    // payment status or overwrite another member's cancellation.
    const changed = next.filter(booking => booking !== bookings.find(old => old.id === booking.id));
    await storage.set("bookings", changed);
    setBookings(next);
  }
  async function handleConfirmBooking(r) {
    const rows = Array.isArray(r) ? r : [r];
    await persist([...bookings.filter(old => !rows.some(row => row.id === old.id)), ...rows]);
  }
  async function bookCourse(session, places = 1, displayedAmount) {
    if (courseAttempt.current) return;
    courseAttempt.current = true;
    setOpeningCourse(true); setCourseError("");
    try {
      if (!await requestPolicy()) return;
      if (loadError) throw new Error("We couldn't load your bookings. Refresh before booking the course.");
      const quote = selfDefenceQuote(places);
      if (!quote) throw new Error(`Please choose between 1 and ${SELF_DEFENCE_CAPACITY} places.`);
      if (places > session.capacity - bookedCount(session.id)) throw new Error("There are not enough places left. Please choose fewer places.");
      if (displayedAmount !== undefined && displayedAmount !== quote.amount) throw new Error("The early-bird offer has ended. Review the updated total and press Continue to payment again.");
      const dates = classBookingSchedule(session);
      if (!dates.length) throw new Error("There are no upcoming course dates available.");
      if (bookings.some(b => b.sessionId === session.id && b.status !== "waitlisted" && bookingBelongsToUser(b, currentUser) && bookingIsActive(b))) {
        throw new Error("You already have a place on this course. Check My bookings.");
      }
      let booking = bookings.find(b => isGoCardlessCourse(b) && bookingBelongsToUser(b, currentUser) &&
        ["pending_checkout", "pending_payment"].includes(b.status) && !b.gocardlessPaymentId &&
        (b.numPeople ?? 1) === places && Math.round(Number(b.amount) * 100) === quote.amount);
      if (!booking) {
        const id = uid();
        booking = { id, paymentGroupId: id, type: "class", sessionId: session.id, sessionName: session.name,
          bookingDate: dates[0], userId: currentUser.id, name: currentUser.name, email: currentUser.email,
          phone: currentUser.phone, plan: "Course (GoCardless)", numPeople: places, amount: quote.amount / 100,
          status: "pending_payment", createdAt: new Date().toISOString() };
        await handleConfirmBooking(booking);
      }
      await openSinglePaymentCheckout(booking);
    } catch (error) {
      setCourseError(`${checkoutErrorDetail(error)} Your places are only confirmed after completing GoCardless. Press Continue to payment to retry.`);
    } finally { courseAttempt.current = null; setOpeningCourse(false); }
  }
  async function updateStatus(id, status) {
    const { error } = await supabase.from("bookings").update({ status }).eq("payment_group_id", id);
    if (error) throw new Error(error.message);
    setBookings(current => current.map(b => b.id===id || b.paymentGroupId===id ? {...b, status} : b));
  }
  async function handleSignOut() {
    if (currentUser?.id) {
      const token=referralAccess(currentUser.id);
      clearReferralAccess(currentUser.id);
      if (token) callEdgeFunction("referral-scheme",{action:"sign_out",member_id:currentUser.id,access_token:token}).catch(()=>{});
    }
    await storage.remove("snb_session");
    setCurrentUser(null); setBookings([]); setTab("classes");
  }
  async function cancelMyBooking(id) {
    const booking = bookings.find(b => b.id === id);
    if (!booking) return;
    await persist(bookings.map(b => b.id===id ? {...b, status:"cancelled"} : b));
    try {
      await callEdgeFunction("send-email", cancellationEmail(booking, currentUser));
      return true;
    } catch (error) {
      console.error("[SNB cancellation email FAILED]:", error.message);
      return false;
    }
  }
  async function joinWaitlist(cls) {
    if (!currentUser) return;
    await persist([...bookings, {
      id:uid(), sessionId:cls.id, sessionName:cls.name, type:"class",
      userId:currentUser.id, name:currentUser.name, email:currentUser.email, phone:currentUser.phone,
      plan:"Waitlist", amount:0, status:"waitlisted", createdAt:new Date().toISOString(),
    }]);
    setWaitlistConfirmation(cls);
  }

  // Loading spinner while checking session
  if (authLoading) return (
    <div className="snb-page flex flex-1 items-center justify-center" style={{ backgroundColor:BG }}>
      <Loader2 className="animate-spin text-stone-400"/>
    </div>
  );

  // Not logged in — show registration / login
  if (!currentUser) return <AuthScreen onAuth={s => setCurrentUser(s)}/>;

  return (
    <div className="snb-page flex-1 w-full" style={{ backgroundColor:BG }}>

      <header className="snb-header mobile-safe-top sticky top-0 z-30">
        <div className="max-w-3xl mx-auto px-4 py-2 flex items-center justify-between gap-3">
          <div className="shrink-0 flex items-center gap-2">
            <img className="snb-logo" src={LOGO} alt="SNB Hive" style={{ height:"56px" }} onError={e => { e.target.style.display = "none"; }}/>
            <p className="ff-body text-xs text-stone-500 hidden sm:block">{BRAND.tagline}</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleSignOut} title="Sign out"
              className="p-2 rounded-full text-stone-400 hover:text-stone-600 hover:bg-stone-200 transition">
              <LogOut size={16}/>
            </button>
          </div>
        </div>
        <nav aria-label="Main navigation" className="snb-tabs hidden md:flex max-w-3xl mx-auto px-4">
          {customerTabs.map(({ id, label, icon:TabIcon }) => (
            <button key={id} onClick={() => setTab(id)} aria-current={tab===id ? "page" : undefined}
              className="snb-tab ff-body text-sm font-medium">
              <TabIcon size={16} aria-hidden="true"/>
              {label}
            </button>
          ))}
        </nav>
      </header>



      <main className="max-w-3xl mx-auto px-4 py-6">
        <BookingLoadNotice error={loadError} onRetry={reloadBookings}/>
        {loading
          ? <div className="flex justify-center py-20"><Loader2 className="animate-spin text-stone-400"/></div>
          : loadError && bookings.length === 0 ? null
          : tab==="classes"
            ? <>
                <WelcomeHero currentUser={currentUser}/>
                <WhatsAppInvitation user={currentUser}/>
                <MixMatchRenewals user={currentUser} bookings={bookings} invoke={callEdgeFunction} onSaved={reloadBookings}/>
                {OPEN_DAY.enabled && (
                  <div className="rounded-xl px-4 py-3 mb-4 flex flex-wrap items-center justify-between gap-3" style={{ backgroundColor:"#FBF3E3", border:"1px solid #C99A4B" }}>
                    <div className="flex items-center gap-2.5">
                      <Calendar size={15} style={{ color:"#7A5C20" }}/>
                      <p className="ff-body text-sm" style={{ color:"#7A5C20" }}>
                        <strong>{OPEN_DAY.title}</strong> — {OPEN_DAY.dates}. Come see the studio!
                      </p>
                    </div>
                    <button onClick={() => setTab("studio-hire")}
                      className="ff-body text-xs font-semibold px-3.5 py-1.5 rounded-full shrink-0"
                      style={{ backgroundColor:TEAL, color:"#fff" }}>
                      Register
                    </button>
                  </div>
                )}
                <div className="grid sm:grid-cols-2 gap-4">
  {CLASS_CATALOGUE.map(cls => cls.id === "tasters"
    ? !loadError && <TasterCard key={cls.id} bookings={bookings} currentUser={currentUser} classes={availableTasters} onBook={() => setTasterBooking(true)}/>
    : cls.id === PILATES_SESSIONS[0].id
    ? <PilatesCard key={cls.id} onBook={() => setShowPilatesEnquiry(true)}/>
    : <ClassCard key={cls.id} cls={cls} booked={bookedCount(cls.id)}
        bookingType={getUserBookingType(cls.id)} onWaitlist={joinWaitlist}
        openingPayment={cls.bookingKind === "gocardless_course" && openingCourse}
        onBook={() => { if (cls.bookingKind === "gocardless_course") { setCourseError(""); setCourseBooking(cls); return; } setModalSession(cls); setModalType("class"); }}/>
  )}
</div>
              </>
            : tab==="workshops"
            ? <>
                <h2 className="ff-display text-2xl font-semibold mb-1" style={{ color:INK }}>Workshops</h2>
                <p className="ff-body text-sm text-stone-500 mb-5">One-off creative and social experiences</p>
                <div className="grid sm:grid-cols-1 gap-4">
                  {WORKSHOPS.filter(w => w.enabled).map(w => (
                    <WorkshopCard key={w.id} workshop={w}
                      booked={bookedCount(w.id)}
                      isBooked={!!getUserBookingType(w.id)}
                      onBook={() => setWorkshopModal(w)}/>
                  ))}
                  {WORKSHOPS.filter(w => w.enabled).length === 0 && (
                    <div className="text-center py-12">
                      <Paintbrush size={32} className="mx-auto text-stone-300 mb-3"/>
                      <p className="ff-body text-sm text-stone-400">No workshops scheduled right now — check back soon!</p>
                    </div>
                  )}
                </div>
              </>
            : tab==="retreats"
              ? <ComingSoon/>
              : tab==="referrals"
                ? <ReferralScheme refreshKey={referralViewKey(bookings,currentUser)} user={currentUser} invoke={callEdgeFunction} onBooked={reloadBookings}/>
              : tab==="account"
                ? <AccountPage currentUser={currentUser} onUpdate={s => setCurrentUser(s)}/>
                : tab==="studio-hire"
                  ? <StudioHireForm currentUser={currentUser}/>
                  : <MyBookings bookings={bookings} currentUser={currentUser} onCancel={cancelMyBooking} onDatesSaved={reloadBookings}/>
        }
      </main>

      <nav aria-label="Main navigation" className="snb-mobile-nav mobile-safe-bottom fixed inset-x-0 bottom-0 z-40 backdrop-blur md:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-6 px-1 pt-1.5">
          {customerTabs.map(({ id, shortLabel, icon:TabIcon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                aria-current={active ? "page" : undefined}
                className="snb-mobile-tab ff-body flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold transition-colors"
              >
                <TabIcon size={20} strokeWidth={active ? 2.4 : 1.8} aria-hidden="true"/>
                <span className="w-full truncate">{shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>



      {courseBooking && <SelfDefenceBookingModal session={courseBooking} booked={bookedCount(courseBooking.id)}
        busy={openingCourse} error={courseError} onBook={bookCourse} onClose={() => setCourseBooking(null)}/>}
      {policyDialog}
      {modalSession && (
        <BookingModal session={modalSession} type={modalType} currentUser={currentUser} bookings={bookings}
          onClose={() => setModalSession(null)} onConfirm={handleConfirmBooking}
          onPaymentFailure={id => updateStatus(id, "cancelled")}/>
      )}
      {tasterBooking && availableTasters.length > 0 && <TasterBookingModal classes={availableTasters} bookings={bookings}
        currentUser={currentUser}
        onConfirm={handleConfirmBooking} onClose={() => setTasterBooking(null)}/>}

      {workshopModal && (
        <WorkshopBookingModal workshop={workshopModal} currentUser={currentUser}
          onClose={() => setWorkshopModal(null)} onConfirm={handleConfirmBooking}/>
      )}

      {showOpenDay && (
        <OpenDayModal
          onClose={() => setShowOpenDay(false)}
          onRegister={() => { setShowOpenDay(false); setTab("studio-hire"); }}/>
      )}

      {showPilatesEnquiry && (
        <PilatesEnquiryModal onClose={() => setShowPilatesEnquiry(false)}/>
      )}

      {waitlistConfirmation && (
        <WaitlistConfirmationModal
          session={waitlistConfirmation}
          onClose={() => setWaitlistConfirmation(null)}/>
      )}

    </div>
  );
}
