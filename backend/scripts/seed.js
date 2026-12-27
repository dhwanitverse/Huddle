import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { User, Post } from "../src/models/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const uploadsDir = path.resolve(process.env.UPLOAD_DIR || path.join(rootDir, "uploads"));
const demoMediaDir = path.join(rootDir, "demo", "media");

const DEMO_USERS = [
  { username: "alex_rivera", name: "Alex Rivera", email: "demo@huddle.app", bio: "Frontend engineer obsessed with fast UIs, clean CSS, and iced espresso." },
  { username: "maya_lin", name: "Maya Lin", email: "maya.lin@example.com", bio: "Product designer. Typography nerd. Collecting tiny layout inspirations." },
  { username: "liam_chen", name: "Liam Chen", email: "liam.chen@example.com", bio: "ML engineer experimenting with local LLMs and small open models." },
  { username: "sofia_patel", name: "Sofia Patel", email: "sofia.patel@example.com", bio: "Photographer chasing morning fog, quiet streets, and good coffee." },
  { username: "noah_kim", name: "Noah Kim", email: "noah.kim@example.com", bio: "Full-stack builder shipping side projects every weekend." },
  { username: "elena_rostova", name: "Elena Rostova", email: "elena.rostova@example.com", bio: "Systems engineer writing about reliability, databases, and Linux." },
  { username: "marcus_vance", name: "Marcus Vance", email: "marcus.vance@example.com", bio: "Startup founder. Learning in public, sharing honest mistakes." },
  { username: "chloe_dubois", name: "Chloe Dubois", email: "chloe.dubois@example.com", bio: "Cinematographer & colorist. Mostly trees, water, and natural light." },
  { username: "ethan_brooks", name: "Ethan Brooks", email: "ethan.brooks@example.com", bio: "Creative coder exploring generative art, shaders, and motion." },
  { username: "priya_nair", name: "Priya Nair", email: "priya.nair@example.com", bio: "Engineering manager focused on calm teams and career growth." },
  { username: "lucas_meyer", name: "Lucas Meyer", email: "lucas.meyer@example.com", bio: "Traveler with one backpack, a mirrorless camera, and too many tabs." },
  { username: "zara_ahmed", name: "Zara Ahmed", email: "zara.ahmed@example.com", bio: "Backend architect & API nerd. Documenting clean system design." },
  { username: "owen_scott", name: "Owen Scott", email: "owen.scott@example.com", bio: "Web perf enthusiast. If it's under 100ms, I'm happy." },
  { username: "hana_sato", name: "Hana Sato", email: "hana.sato@example.com", bio: "Illustrator & UI motion designer based in Kyoto." },
  { username: "devon_cole", name: "Devon Cole", email: "devon.cole@example.com", bio: "CS senior surviving compilers, group projects, and late-night ramen." },
  { username: "nina_alvarez", name: "Nina Alvarez", email: "nina.alvarez@example.com", bio: "Developer advocate helping newcomers ship their first real app." },
  { username: "samir_gupta", name: "Samir Gupta", email: "samir.gupta@example.com", bio: "Indie gamer, football fan, and occasional React maintainer." },
  { username: "claire_bennett", name: "Claire Bennett", email: "claire.bennett@example.com", bio: "Technical writer turning gnarly RFCs into clear human guides." },
  { username: "aarav_shah", name: "Aarav Shah", email: "aarav.shah@example.com", bio: "Building fintech APIs by day, tinkering with mechanical keyboards by night." },
  { username: "isabella_cruz", name: "Isabella Cruz", email: "isabella.cruz@example.com", bio: "Documentary photographer & weekend trail runner." },
  { username: "julian_wright", name: "Julian Wright", email: "julian.wright@example.com", bio: "DevOps & cloud cost hunter. Cutting AWS bills for fun." },
  { username: "meera_iyer", name: "Meera Iyer", email: "meera.iyer@example.com", bio: "Data scientist. Charts should tell a story, not hide it." },
  { username: "leo_park", name: "Leo Park", email: "leo.park@example.com", bio: "Mobile dev building buttery-smooth gestures & haptics." },
  { username: "rachel_greenwood", name: "Rachel Greenwood", email: "rachel.greenwood@example.com", bio: "Open-source contributor & accessibility advocate (WCAG geek)." },
  { username: "tariq_hassan", name: "Tariq Hassan", email: "tariq.hassan@example.com", bio: "Security engineer breaking things politely before someone else does." },
  { username: "olivia_morris", name: "Olivia Morris", email: "olivia.morris@example.com", bio: "Minimalist living, ceramic mugs, and slow Sunday mornings." },
  { username: "daniel_okafor", name: "Daniel Okafor", email: "daniel.okafor@example.com", bio: "Sports analytics nerd & Premier League armchair tactician." },
  { username: "ananya_verma", name: "Ananya Verma", email: "ananya.verma@example.com", bio: "Design systems lead making buttons feel right since 2019." },
  { username: "finn_callahan", name: "Finn Callahan", email: "finn.callahan@example.com", bio: "Landscape videographer chasing storms and golden hour." },
  { username: "yara_mansour", name: "Yara Mansour", email: "yara.mansour@example.com", bio: "Founder building calm tools for small creative studios." },
  { username: "kyle_tanaka", name: "Kyle Tanaka", email: "kyle.tanaka@example.com", bio: "Retro gaming collector & indie game dev in Godot." },
  { username: "grace_kim", name: "Grace Kim", email: "grace.kim@example.com", bio: "UX researcher who actually talks to users every single week." },
  { username: "mateo_silva", name: "Mateo Silva", email: "mateo.silva@example.com", bio: "Node.js & Postgres fan. Keep queries simple and indexes tight." },
  { username: "emma_walsh", name: "Emma Walsh", email: "emma.walsh@example.com", bio: "Bootcamp grad turned senior dev. Sharing honest career advice." },
  { username: "rohan_kulkarni", name: "Rohan Kulkarni", email: "rohan.kulkarni@example.com", bio: "College hackathon junkie, AI tinkerer, cricket fan." },
  { username: "tessa_novak", name: "Tessa Novak", email: "tessa.novak@example.com", bio: "Analog film shooter. Kodak Portra & quiet coastlines." },
  { username: "benjamin_ford", name: "Benjamin Ford", email: "benjamin.ford@example.com", bio: "Staff engineer mentoring folks through messy migrations." },
  { username: "sana_qureshi", name: "Sana Qureshi", email: "sana.qureshi@example.com", bio: "Product marketer & writer covering consumer tech trends." },
  { username: "oscar_lindqvist", name: "Oscar Lindqvist", email: "oscar.lindqvist@example.com", bio: "Scandinavian minimalism, smart home automation, and coffee." },
  { username: "freya_nielsen", name: "Freya Nielsen", email: "freya.nielsen@example.com", bio: "AI ethics researcher & curious reader of sci-fi novels." },
];

const TEXT_ONLY_POSTS = [
  "Spent the morning profiling our React bundle and shaved 140KB off the initial load just by lazy-loading heavy chart modules. Performance work is always worth the time. #WebDev #React",
  "Hot take: clear naming and boring, predictable architecture beat clever abstractions every single time. Your future self—and your teammates—will thank you. #SoftwareEngineering",
  "Just finished reading a paper on sparse attention mechanisms in long-context transformers. The efficiency gains for local inference are genuinely exciting. #AI #MachineLearning",
  "After three years of remote engineering, my biggest productivity unlock is a strict 20-minute walk before opening my laptop. Clears the head completely.",
  "Tip for junior developers: read the error message all the way to the bottom, then read the stack trace from your own code outward. 90% of bugs reveal themselves there. #CodingTips",
  "Learning Rust has completely changed how I think about ownership and state transitions even when I go back to writing TypeScript.",
  "There is something deeply satisfying about deleting 400 lines of legacy CSS and replacing it with clean, token-driven layout primitives. #Frontend",
  "Attended a local photography meetup at dawn. Half the conversation was about light, the other half was about where to find the best espresso.",
  "Career reminder: document your wins as they happen. Trying to reconstruct six months of impact during review season is a losing game. #CareerGrowth",
  "If you are teaching yourself web development right now, build one small project end-to-end—auth, database, deployment—before chasing another framework.",
  "Switched my terminal font and colorscheme after four years. Feels like moving into a freshly painted apartment.",
  "AI coding assistants are great at boilerplate, but knowing what to ask—and spotting subtle edge cases in what they produce—is still the real craft. #AI",
  "Booked a train ticket through the Alps for next month. No itinerary, just a window seat and a notebook. #Travel",
  "Code review culture matters: ask questions instead of issuing commands, and always call out something well-crafted.",
  "Sunday afternoon ritual: fresh pour-over, lo-fi playlist, and cleaning up open browser tabs.",
  "Why does a 5-minute bug fix always turn into a 4-hour journey where you learn three things about HTTP headers you never wanted to know? 😅 #DevLife",
  "Unpopular opinion: most startups don't need microservices. A well-structured monolith with clean boundaries will carry you way further than you think. #Startups",
  "My browser currently has 47 open tabs and I emotionally rely on at least 12 of them. Don't judge me.",
  "Just hit my first 100-day streak of writing at least 10 lines of code or reading one technical post every single day. Consistency compounds. #100DaysOfCode",
  "College tip nobody tells you: your side projects and the friends you build them with will matter 10x more than memorizing one sorting algorithm for an exam. #CollegeLife",
  "That match last night had one of the wildest second halves I've seen all season. Still recovering from that 90th-minute winner! ⚽ #Sports",
  "Reminder: drinking water, stretching your shoulders, and stepping away from the screen for 10 minutes actually makes you debug faster.",
  "Spent 2 hours writing a script to automate a 3-minute task. Zero regrets. #Programming",
  "We just crossed our first 100 real users on our weekend SaaS project! Zero paid ads, just talking to people honestly about the problem we solved. 🚀 #IndieHacker",
  "What's one VS Code extension or CLI tool you genuinely can't live without? Drop it below, I'm rebuilding my dev setup tonight. #DevTools",
  "Honest career advice: apply for the role even when you only match 70% of the bullet points. Job descriptions are wishlists, not legal contracts.",
  "Replayed an old indie game from 2016 last night and the soundtrack still hits just as hard. Good art direction never ages. 🎮 #Gaming",
  "Best productivity hack I learned this year: turn off non-human notifications on your phone. Keep calls and messages, mute everything else.",
  "Funny how 'quick refactor' is the developer equivalent of 'I'll just grab one thing at the grocery store.'",
  "Local-first apps feel so snappy that going back to spinner-heavy dashboards feels like dial-up. We really underestimated zero-latency UIs. #Tech",
  "Big respect to engineers who write clear PR descriptions with a screenshot and a 2-sentence 'why'. You're carrying the whole team.",
  "Morning coffee tastes noticeably better when your production deploy goes green on the very first try. ☕ #Engineering",
  "Question for designers: are we finally over tiny low-contrast grey text on dark backgrounds? Asking for my tired eyes. #Design #UX",
  "Just realized I've been using the same favorite playlist for deep focus since sophomore year of college. Muscle memory is real.",
  "Small wins matter. Fixed a flaky test that annoyed everyone for six weeks. Nobody threw a parade, but I feel like a hero.",
  "The best part about open source isn't just free code—it's reading how thoughtful strangers solve problems you've been stuck on all week. #OpenSource",
  "If your app needs a 6-step onboarding modal to explain the UI, the UI probably needs one more pass of simplification. #ProductDesign",
  "Running a local model on a laptop with zero internet and getting genuinely useful answers still feels like living in the future. #AI",
  "Late-night thought: nobody remembers the week you replied to Slack in 30 seconds. They remember the work you shipped that lasted.",
  "Finally tried using CSS Grid properly instead of nesting 5 flex containers. I owe Grid an apology. #CSS #Frontend",
  "Cricket test matches + coding on a quiet Saturday morning = elite weekend combo. 🏏 #Sports",
  "When you're stuck on a tough decision, explain it out loud as if you're advising a friend. The answer usually gets obvious in 60 seconds.",
  "Every senior developer I admire shares one trait: they stay calm when production breaks and focus on fixing the system, not blaming a person.",
  "Hot take: a clean README with 3 screenshots and exact setup commands is worth more than a 20-page architecture wiki nobody reads.",
  "Took zero work emails this weekend and came back on Monday with twice as many good ideas. Rest is part of the job.",
  "Starting a fresh side project feels like opening a brand new notebook—pure optimism before the edge cases arrive. 😄",
  "Pro tip for interviews: thinking out loud beats sitting silently for 4 minutes even if your first idea isn't optimal yet. #Interviews",
  "There's a special kind of joy in teaching someone else a concept you struggled with a year ago.",
  "Quick poll in the replies: light mode or dark mode for reading long articles? (For coding I already know the answer.) #UX",
  "Grateful for communities where people share unfinished drafts and actually give kind, useful feedback instead of dunking on each other. #Huddle",
];

const IMAGE_FILES = [
  ["1226302.jpg", "A fern is a surprisingly good lesson in recursion. Each leaflet repeats the shape at a different scale. #Nature #Photography"],
  ["1287075.jpg", "Fog reduced the forest to three tones this morning. A grayscale thumbnail helped me choose the crop. #Mist #Landscape"],
  ["132037.jpg", "The jetty divides the evening sky from its reflection. Leaving the horizon high gave the water more room. #Sunset"],
  ["1320686.jpg", "Packing notes for the coast: a dry bag earned its place before the first boat ride. #Travel #Ocean"],
  ["1366909.jpg", "Tried a muted palette for this ridge. Keeping the sky pale made the stone look warmer. #Mountains"],
  ["1366919.jpg", "Snow reveals every fold in the ridge. I kept the highlights just below clipping. #Winter #Photography"],
  ["1450082.jpg", "Two slopes, one vanishing point. These blue-green layers made their way into my sketchbook. #Design"],
  ["1601041.jpg", "A winter walk turned into a study of texture. Blue shadows kept the snow from looking flat. #Snow"],
  ["210186.jpg", "The waterfall is the obvious subject; the little curve of the river is what held the frame together. #Nature"],
  ["247599.jpg", "Terraced fields look almost typographic from this angle. I traced the contours as a spacing exercise. #Travel"],
  ["3225517.jpg", "Sometimes you just stop hiking and let the view reset your whole brain. #Hiking #Outdoors"],
  ["340874.jpg", "Stillness hits different right before the wind picks up across the valley. #Photography"],
  ["346529.jpg", "Golden reflections after a long afternoon exploring trails with zero cell service. #Travel"],
  ["355465.jpg", "Night skies remind you how small most everyday stress really is. #Stargazing #NightPhotography"],
  ["414171.jpg", "That mirror lake shot took 20 minutes of patience waiting for one calm gust. Worth it. #Landscape"],
  ["414612.jpg", "Simple framing, zero heavy edits. Just honest light at the end of the day. #Photography"],
  ["417074.jpg", "Alpine blues that no preset ever quite captures accurately. #Mountains #Travel"],
  ["462162.jpg", "Caught the exact five minutes when the whole field turned warm gold. #GoldenHour"],
  ["572897.jpg", "Early alarm, cold hands, quiet summit. Never regretted a sunrise hike once. #Hiking"],
  ["wave-study.jpg", "Rhythm and motion along the shoreline. Shot on a slightly slower shutter for that soft texture. #Ocean"],
];

const VIDEO_FILES = [
  ["study-1.mp4", "A slow push into the lake reflection. Watch the red ridge become the focal point. #Cinematography #Nature"],
  ["study-2.mp4", "Three seconds with a fern: a detail study for a generative drawing. #Motion #Design"],
  ["study-3.mp4", "Holding still on the coastline while the light quietly shifts across the frame. #Travel #Video"],
  ["study-4.mp4", "Quick test clip testing handheld stabilization on a windy ridge trail. #Filmmaking"],
  ["study-5.mp4", "Nothing beats raw ambient motion when you just need a calm break in the timeline. #Nature"],
];

const COMBINED_TEXTS = [
  "Took my laptop off the desk for an entire afternoon and came back with my cleanest UI idea all month. Getting outside genuinely fixes creative block. #Design #Life",
  "People ask why I keep shooting landscapes on a 50mm lens—constraints force you to move your feet and actually look at the composition. #Photography",
  "Weekend reset complete. Now back to shipping features and debugging state updates on Monday morning. Who else feels recharged after stepping away? #DevLife",
  "Just wrapped a small motion study for our landing page hero—kept the curves calm and subtle so nothing distracts from the message. #MotionDesign",
  "Found this quiet spot on a solo train trip. Brought a book, ended up sketching three product concepts instead. #Travel #Startups",
  "Color grading tip: pull back the saturation slightly before touching contrast. Most scenes already have way more color than we think. #Filmmaking",
  "Reminder that nature already figured out better spacing, hierarchy, and balance than most design systems. Go take a walk today. #UX #Inspiration",
  "Testing a new mobile video player layout in Huddle—smooth scrubbing and clean controls make a massive difference on small screens. #WebDev",
  "Morning hike before a full day of standups and code reviews. Easily the best trade-off for waking up an hour earlier. #Wellness",
  "Captured this clip during golden hour while testing exposure locks. Sharing the unedited frame so you can see the natural dynamic range. #Video",
];

const DOCUMENTS = [
  { file: "q1-architecture-notes.pdf", title: "Q1 Engineering Architecture Notes", text: "Sharing our Q1 Engineering Architecture & API Design notes. Open it right in the feed or expand to read all pages. #Architecture #Backend", bullets: ["Monolith-first boundaries keep deployments simple.", "Use cursor pagination for stable feeds.", "Keep auth cookies HttpOnly with session versioning."] },
  { file: "frontend-performance-playbook.pdf", title: "Frontend Performance Playbook", text: "Updated Frontend Performance Playbook for React & Vite apps—covers lazy loading, bundle budgets, and Core Web Vitals. #Frontend #React", bullets: ["Split heavy routes and charting libraries.", "Measure real LCP and CLS on mid-tier phones.", "Optimize images before shipping to production."] },
  { file: "api-security-checklist.pdf", title: "API Security Checklist", text: "Practical REST API security checklist we run before every major launch. Bookmark this for your next release. #Security #Backend", bullets: ["Validate every payload at the boundary with Zod.", "Enforce ownership checks server-side.", "Rate limit auth and password-reset endpoints."] },
  { file: "react-patterns-guide.pdf", title: "Clean React Patterns Guide", text: "A short slide deck on the React patterns that actually reduced bugs in our codebase this year. #React #WebDev", bullets: ["Keep state as local as possible.", "Derive values instead of syncing with effects.", "Separate data fetching from presentational UI."] },
  { file: "system-design-cheat-sheet.pdf", title: "System Design Fundamentals", text: "Compiled my favorite system design fundamentals into a concise 2-page PDF for interview prep. #SystemDesign #Interviews", bullets: ["Start with requirements and rough traffic math.", "Pick indexes matching your actual read queries.", "Design for graceful failure and idempotency."] },
  { file: "css-layout-reference.pdf", title: "Modern CSS Layout Reference", text: "Quick reference comparing CSS Grid, Flexbox, and fluid clamp() typography without a single utility framework. #CSS #Design", bullets: ["Grid for 2D page layouts; Flex for 1D rows.", "Use clamp() for smooth responsive type scales.", "Prefer CSS variables for clean light/dark themes."] },
  { file: "ai-prompt-engineering-notes.pdf", title: "Practical AI Workflow Notes", text: "Notes from building real features with LLMs—what works reliably, and what breaks in production. #AI #Engineering", bullets: ["Keep prompts structured and testable.", "Validate structured outputs before trusting them.", "Never skip human review on critical paths."] },
  { file: "git-workflow-handbook.pdf", title: "Team Git Workflow Handbook", text: "How our team keeps git history readable and PR reviews fast. Short and practical. #Git #DevTools", bullets: ["Write small, focused commits with clear intent.", "Rebase feature branches cleanly before merging.", "Always include test results in PR descriptions."] },
  { file: "career-growth-notes.pdf", title: "Software Career Growth Notes", text: "Lessons learned moving from junior to senior engineer—communication, ownership, and picking high-leverage work. #CareerGrowth", bullets: ["Keep a weekly brag doc of shipped outcomes.", "Unblock teammates instead of hoarding context.", "Learn the business reason behind every feature."] },
  { file: "startup-launch-checklist.pdf", title: "Zero-to-One Launch Checklist", text: "Everything we checked before sharing our MVP publicly. Feel free to borrow for your next launch! #Startups #IndieHacker", bullets: ["Confirm HTTPS, CORS, and cookies on prod domains.", "Add clear error states and empty states.", "Set up transactional emails and health checks."] },
];

const COMMENTS_POOL = [
  "Completely agree with this — learned it the hard way last month!",
  "This is gold. Bookmarking to revisit before our next sprint.",
  "So clean. Really appreciate you sharing the reasoning behind it.",
  "Haha too relatable 😂 literally ran into this exact thing yesterday.",
  "The lighting and composition here are unreal.",
  "Love how calm and focused this feels compared to noisy feeds.",
  "Great question — I'd love to hear what others think too.",
  "Tried this approach on a side project and it saved hours.",
  "Solid breakdown! Adding a quick link in our team notes.",
  "Not enough people talk about this part of shipping software.",
  "100% this. Simplicity wins every single time.",
  "What gear or tools did you use for this one?",
  "That framing works so well. Keep posting these!",
  "Huge congrats on the milestone! Well deserved 🚀",
  "Needed to read this today, thank you for posting.",
  "Interesting take — curious how this scales on larger teams.",
  "Simple, practical, zero fluff. Best kind of post.",
  "I keep coming back to this thought every few months.",
  "Those colors are gorgeous. No heavy filter needed at all.",
  "Saving this for my weekend reading list 📚",
  "Exactly what happened to me during my last PR review!",
  "This genuinely made my morning scrolling better.",
  "Would love a follow-up post diving a bit deeper into this.",
  "Respect for actually measuring before optimizing.",
];

const AVATAR_PALETTES = [
  ["#3454f5", "#dbeafe"],
  ["#0f172a", "#e2e8f0"],
  ["#2563eb", "#eff6ff"],
  ["#1d4ed8", "#e0e7ff"],
  ["#334155", "#f1f5f9"],
  ["#0369a1", "#e0f2fe"],
  ["#4338ca", "#e0e7ff"],
  ["#1e293b", "#cbd5e1"],
  ["#0284c7", "#f0f9ff"],
  ["#4f46e5", "#eef2ff"],
];

function writeAvatarSvg(user, idx) {
  const [fg, bg] = AVATAR_PALETTES[idx % AVATAR_PALETTES.length];
  const parts = user.name.split(" ");
  const initials = `${parts[0]?.[0] || ""}${parts[1]?.[0] || ""}`.toUpperCase();
  const fileName = `demo-avatar-${user.username}.svg`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><rect width="160" height="160" rx="80" fill="${bg}"/><circle cx="122" cy="40" r="26" fill="${fg}" fill-opacity="0.14"/><text x="80" y="96" text-anchor="middle" font-family="Inter,Segoe UI,Arial,sans-serif" font-size="54" font-weight="700" fill="${fg}">${initials}</text></svg>`;
  fs.writeFileSync(path.join(uploadsDir, fileName), svg);
  return `/uploads/${fileName}`;
}

async function generateDemoPdf(docSpec, destName) {
  const pdf = await PDFDocument.create();
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);

  const page1 = pdf.addPage([612, 396]);
  page1.drawRectangle({ x: 0, y: 0, width: 612, height: 396, color: rgb(0.04, 0.05, 0.08) });
  page1.drawRectangle({ x: 40, y: 316, width: 52, height: 4, color: rgb(0.27, 0.39, 1) });
  page1.drawText("HUDDLE DECK", { x: 40, y: 334, size: 11, font: bold, color: rgb(0.65, 0.72, 1) });
  page1.drawText(docSpec.title, { x: 40, y: 248, size: 26, font: bold, color: rgb(1, 1, 1) });
  page1.drawText("Practical community notes · Page 1 of 2", { x: 40, y: 46, size: 11, font: regular, color: rgb(0.6, 0.64, 0.72) });

  const page2 = pdf.addPage([612, 396]);
  page2.drawRectangle({ x: 0, y: 0, width: 612, height: 396, color: rgb(0.98, 0.98, 0.99) });
  page2.drawText("Key Takeaways", { x: 40, y: 332, size: 22, font: bold, color: rgb(0.05, 0.07, 0.12) });
  docSpec.bullets.forEach((line, i) => {
    page2.drawCircle({ x: 48, y: 268 - i * 54, size: 4, color: rgb(0.2, 0.33, 0.96) });
    page2.drawText(line, { x: 64, y: 263 - i * 54, size: 14, font: regular, color: rgb(0.2, 0.23, 0.3) });
  });
  page2.drawText("Huddle · Page 2 of 2", { x: 40, y: 40, size: 10, font: regular, color: rgb(0.45, 0.48, 0.55) });

  const bytes = await pdf.save();
  fs.writeFileSync(path.join(uploadsDir, destName), bytes);
  return { url: `/uploads/${destName}`, size: bytes.byteLength };
}

function copyDemoFile(srcPath, destName) {
  const dest = path.join(uploadsDir, destName);
  fs.copyFileSync(srcPath, dest);
  return { url: `/uploads/${destName}`, size: fs.statSync(dest).size };
}

async function clearDemoData() {
  const resPosts = await Post.deleteMany({ isDemo: true });
  const resUsers = await User.deleteMany({ isDemo: true });
  console.log(`Cleared ${resUsers.deletedCount} demo users and ${resPosts.deletedCount} demo posts.`);
}

async function seed() {
  fs.mkdirSync(uploadsDir, { recursive: true });
  const existingDemoCount = await Post.countDocuments({ isDemo: true });
  if (existingDemoCount > 0) {
    await clearDemoData();
  }

  const demoPassHash = await bcrypt.hash("DemoPass123!", 10);
  const createdUsers = [];

  for (let i = 0; i < DEMO_USERS.length; i++) {
    const spec = DEMO_USERS[i];
    const avatarUrl = writeAvatarSvg(spec, i);
    const user = await User.findOneAndUpdate(
      { email: spec.email },
      {
        $setOnInsert: {
          username: spec.username,
          email: spec.email,
          passwordHash: demoPassHash,
          isDemo: true,
        },
        $set: {
          displayName: spec.name,
          bio: spec.bio,
          avatarUrl,
        },
      },
      { upsert: true, returnDocument: "after" },
    );
    createdUsers.push(user);
  }

  // Deterministic pseudo-random helper so seeding is realistic and balanced
  let rng = 20261227;
  const rand = () => {
    rng = (rng * 1664525 + 1013904223) >>> 0;
    return rng / 4294967296;
  };

  const makeEngagement = (postIdx) => {
    // Realistic skewed like distribution: some 0, many 4-15, a few viral 24-34
    let likeTarget;
    if (postIdx % 17 === 0) likeTarget = 0;
    else if (postIdx % 9 === 0) likeTarget = 24 + Math.floor(rand() * 11);
    else if (postIdx % 4 === 0) likeTarget = 12 + Math.floor(rand() * 10);
    else likeTarget = 4 + Math.floor(rand() * 11);

    const likes = [];
    const seen = new Set();
    let tries = 0;
    while (likes.length < Math.min(likeTarget, createdUsers.length) && tries < 120) {
      tries++;
      const u = createdUsers[Math.floor(rand() * createdUsers.length)];
      const key = String(u._id);
      if (seen.has(key)) continue;
      seen.add(key);
      likes.push({ userId: u._id, username: u.username, createdAt: new Date() });
    }

    // Average ~3.8 comments per post -> 550+ total comments across 150 posts
    const commentTarget = postIdx % 11 === 0 ? 1 : 2 + Math.floor(rand() * 5);
    const comments = [];
    for (let c = 0; c < commentTarget; c++) {
      const u = createdUsers[Math.floor(rand() * createdUsers.length)];
      const text = COMMENTS_POOL[Math.floor(rand() * COMMENTS_POOL.length)];
      comments.push({ userId: u._id, username: u.username, text, createdAt: new Date() });
    }

    return { likes, comments };
  };

  const postsToInsert = [];
  const pushPost = (authorIdx, payload, idx) => {
    const author = createdUsers[authorIdx % createdUsers.length];
    const { likes, comments } = makeEngagement(idx);
    postsToInsert.push({
      authorId: author._id,
      authorUsername: author.username,
      ...payload,
      likes,
      comments,
      isDemo: true,
    });
  };

  let postCounter = 0;

  // 50 text-only posts
  for (let i = 0; i < 50; i++) {
    pushPost(i, { text: TEXT_ONLY_POSTS[i % TEXT_ONLY_POSTS.length] }, postCounter++);
  }

  // Copy all 20 bundled images once
  const copiedImages = IMAGE_FILES.map(([file, caption], i) => ({
    caption,
    file,
    media: copyDemoFile(path.join(demoMediaDir, file), `demo-img-${i + 1}-${file}`),
  }));

  // 40 image posts
  for (let i = 0; i < 40; i++) {
    const item = copiedImages[i % copiedImages.length];
    pushPost(
      i + 3,
      {
        text: item.caption,
        imageUrl: item.media.url,
        attachment: {
          kind: "image",
          name: item.file,
          mime: "image/jpeg",
          size: item.media.size,
          url: item.media.url,
        },
      },
      postCounter++,
    );
  }

  // Copy all 5 bundled playable MP4 videos once
  const copiedVideos = VIDEO_FILES.map(([file, caption]) => ({
    caption,
    file,
    media: copyDemoFile(path.join(demoMediaDir, file), `demo-${file}`),
  }));

  // 25 video posts
  for (let i = 0; i < 25; i++) {
    const item = copiedVideos[i % copiedVideos.length];
    pushPost(
      i + 7,
      {
        text: item.caption,
        attachment: {
          kind: "video",
          name: item.file,
          mime: "video/mp4",
          size: item.media.size,
          url: item.media.url,
        },
      },
      postCounter++,
    );
  }

  // 10 valid downloadable PDF document posts
  for (let i = 0; i < 10; i++) {
    const doc = DOCUMENTS[i];
    const generated = await generateDemoPdf(doc, `demo-doc-${i + 1}-${doc.file}`);
    pushPost(
      i + 11,
      {
        text: doc.text,
        attachment: {
          kind: "document",
          name: doc.file,
          mime: "application/pdf",
          size: generated.size,
          url: generated.url,
        },
      },
      postCounter++,
    );
  }

  // 25 combined text + media posts (15 image + 10 video)
  for (let i = 0; i < 25; i++) {
    const text = COMBINED_TEXTS[i % COMBINED_TEXTS.length];
    if (i < 15) {
      const item = copiedImages[(i + 5) % copiedImages.length];
      pushPost(
        i + 15,
        {
          text,
          imageUrl: item.media.url,
          attachment: {
            kind: "image",
            name: item.file,
            mime: "image/jpeg",
            size: item.media.size,
            url: item.media.url,
          },
        },
        postCounter++,
      );
    } else {
      const item = copiedVideos[(i + 2) % copiedVideos.length];
      pushPost(
        i + 19,
        {
          text,
          attachment: {
            kind: "video",
            name: item.file,
            mime: "video/mp4",
            size: item.media.size,
            url: item.media.url,
          },
        },
        postCounter++,
      );
    }
  }

  // Interleave formats nicely and assign realistic varied timestamps over ~14 days
  const groups = [
    postsToInsert.filter((p) => p.attachment?.kind === "image"),
    postsToInsert.filter((p) => !p.attachment),
    postsToInsert.filter((p) => p.attachment?.kind === "video"),
    postsToInsert.filter((p) => p.attachment?.kind === "document"),
  ];
  const ordered = [];
  while (groups.some((g) => g.length)) {
    for (const g of groups) {
      if (g.length) ordered.push(g.shift());
    }
  }

  const now = Date.now();
  ordered.forEach((post, i) => {
    const minutesAgo = i * 95 + 14 + Math.floor(rand() * 35);
    post.createdAt = new Date(now - minutesAgo * 60000);
    const epoch = Math.floor(post.createdAt.getTime() / 1000).toString(16);
    post._id = new mongoose.Types.ObjectId(epoch + new mongoose.Types.ObjectId().toString().slice(8));
    post.likes.forEach((entry, n) => {
      entry.createdAt = new Date(post.createdAt.getTime() + (n + 1) * 45000);
    });
    post.comments.forEach((entry, n) => {
      entry.createdAt = new Date(post.createdAt.getTime() + (n + 1) * 120000);
    });
    post.updatedAt = new Date(post.createdAt.getTime() + 10 * 60000);
  });

  await Post.insertMany(ordered);

  const totalLikes = ordered.reduce((s, p) => s + p.likes.length, 0);
  const totalComments = ordered.reduce((s, p) => s + p.comments.length, 0);
  const imgCount = ordered.filter((p) => p.attachment?.kind === "image").length;
  const vidCount = ordered.filter((p) => p.attachment?.kind === "video").length;
  const docCount = ordered.filter((p) => p.attachment?.kind === "document").length;
  const textCount = ordered.filter((p) => !p.attachment).length;

  console.log(
    `Seeded ${createdUsers.length} users, ${ordered.length} posts (${textCount} text, ${imgCount} image, ${vidCount} video, ${docCount} document), ${totalLikes} likes, ${totalComments} comments.`,
  );
  console.log("Demo account: demo@huddle.app / DemoPass123!");
}

async function main() {
  const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/huddle";
  const isLocal = /^mongodb:\/\/(?:127\.0\.0\.1|localhost):[0-9]+\/(?:huddle|huddle_demo|huddle_test)$/.test(uri);
  const allowRemote =
    process.argv.includes("--allow-remote") ||
    process.env.ALLOW_REMOTE_DEMO_SEED === "true";

  if ((process.env.NODE_ENV === "production" || !isLocal) && !allowRemote) {
    throw Error(
      "Demo commands require a local Huddle database (or pass --allow-remote / ALLOW_REMOTE_DEMO_SEED=true).",
    );
  }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });

  if (process.argv.includes("--clear-demo")) {
    await clearDemoData();
  } else {
    await seed();
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
