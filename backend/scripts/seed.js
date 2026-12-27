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

const uploadsDir = path.resolve(process.env.UPLOAD_DIR || path.join(rootDir,"uploads"));

const demoMediaDir = path.join(rootDir, "demo", "media");

const DEMO_USERS = [

  { username: "alex_rivera", email: "demo@huddle.app" },

  { username: "maya_lin", email: "maya.lin@example.com" },

  { username: "liam_chen", email: "liam.chen@example.com" },

  { username: "sofia_patel", email: "sofia.patel@example.com" },

  { username: "noah_kim", email: "noah.kim@example.com" },

  { username: "elena_rostova", email: "elena.rostova@example.com" },

  { username: "marcus_vance", email: "marcus.vance@example.com" },

  { username: "chloe_dubois", email: "chloe.dubois@example.com" },

  { username: "ethan_brooks", email: "ethan.brooks@example.com" },

  { username: "priya_nair", email: "priya.nair@example.com" },

  { username: "lucas_meyer", email: "lucas.meyer@example.com" },

  { username: "zara_ahmed", email: "zara.ahmed@example.com" },

  { username: "owen_scott", email: "owen.scott@example.com" },

  { username: "hana_sato", email: "hana.sato@example.com" },

  { username: "devon_cole", email: "devon.cole@example.com" },

  { username: "nina_alvarez", email: "nina.alvarez@example.com" },

  { username: "samir_gupta", email: "samir.gupta@example.com" },

  { username: "claire_bennett", email: "claire.bennett@example.com" },

];

const TEXT_POSTS = [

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

];

const IMAGE_STUDIES = [

 ["1226302","A fern is a surprisingly good lesson in recursion. Each leaflet repeats the shape at a different scale."],

 ["1287075","Fog reduced the forest to three tones this morning. A grayscale thumbnail helped me choose the crop."],

 ["132037","The jetty divides the evening sky from its reflection. Leaving the horizon high gave the water more room."],

 ["1320686","Packing notes for the coast: a dry bag earned its place before the first boat ride."],

 ["1366909","Tried a muted palette for this ridge. Keeping the sky pale made the stone look warmer."],

 ["1366919","Snow reveals every fold in the ridge. I kept the highlights just below clipping."],

 ["1450082","Two slopes, one vanishing point. These blue-green layers have made their way into my sketchbook."],

 ["1601041","A winter walk turned into a study of texture. Blue shadows kept the snow from looking flat."],

 ["210186","The waterfall is the obvious subject; the little curve of the river is what held the frame together."],

 ["247599","Terraced fields look almost typographic from this angle. I traced the contours as a spacing exercise."],

 ["3225517","Following the river through autumn color. The small patch of blue balances a whole hillside of amber."],

 ["340874","Tiny details on the forest floor. Getting the camera low changed the background completely."],

 ["346529","A still lake and a very patient morning. I waited for the last ripple before taking this frame."],

 ["355465","Night-sky notebook: focus on a bright star first, then leave the focus ring alone."],

 ["414171","Cloud cover can be its own light source. The valley colors stayed soft long after sunrise."],

 ["414612","The dock was the simplest line in a complicated scene. I used it to lead the eye toward the mountains."],

 ["417074","A little red light on the peaks, a lot of cold blue water. My favorite color contrast from this set."],

 ["462162","Walking the headland slowly revealed a second bay. Giving myself an extra hour was the best part of the itinerary."],

 ["572897","A thin line of snow under a sky full of stars. Tried a wider composition to keep the scale."],

 ["wave-study","A small programming exercise: stack two sine waves, offset the phase, and draw the result a hundred times."]

];

const VIDEO_SHORTS = [

 "A slow push into the lake reflection. Watch the red ridge become the focal point.",

 "Three seconds with a fern: a detail study for a generative drawing.",

 "Tracing the step pattern across a terraced hillside in a silent motion study.",

 "A slow crop along the shoreline changes the balance of rock and water.",

 "Testing a gentle zoom on a night exposure before putting together a travel reel."

];

const DOCUMENT_CAPTIONS = [

  {

    text: "Sharing our Q1 Engineering Architecture & API Design notes. Open it right in the feed or expand to read all pages. #Architecture #Backend",

    file: "q1-architecture-notes.pdf",

    title: "Q1 Engineering Architecture & API Design",

    subtitle: "Community Engineering Handbook · Edition 2026",

    pages: [

      {

        heading: "1. Core API Principles",

        bullets: [

          "Keep endpoints RESTful with predictable resource nouns and HTTP verbs.",

          "Validate every request body and query parameter at the edge using Zod.",

          "Use cursor-based pagination (_id < cursor) for scalable chronological feeds.",

          "Never leak internal stack traces or database errors to clients.",

        ],

      },

      {

        heading: "2. MongoDB Schema Discipline",

        bullets: [

          "Maintain exactly two top-level collections: users and posts.",

          "Embed likes and comments directly inside posts for single-query feed reads.",

          "Index { authorId: 1, _id: -1 } for instant profile and My Posts views.",

          "Tag seeded demo records with isDemo: true so cleanup is always safe.",

        ],

      },

    ],

  },

  {

    text: "Updated Frontend Performance Playbook for React & Vite apps—covers lazy loading, bundle budgets, and Core Web Vitals. #Frontend #React",

    file: "frontend-performance-playbook.pdf",

    title: "Frontend Performance Playbook",

    subtitle: "Keeping Community fast on desktop and mobile",

    pages: [

      {

        heading: "1. Bundle Hygiene",

        bullets: [

          "Split vendor chunks for React, Material UI, and application code.",

          "Lazy-load below-the-fold media and heavy modal views.",

          "Audit unused icon and CSS imports before every release.",

        ],

      },

      {

        heading: "2. Perceived Speed & UX",

        bullets: [

          "Show skeleton loaders immediately while fetching the feed.",

          "Use optimistic feedback or fast inline spinners for likes and comments.",

          "Keep CSS token-driven so Day/Night mode switches instantaneously.",

        ],

      },

    ],

  },

  {

    text: "Slide deck summary from yesterday's brown-bag talk on TypeScript & Zod runtime validation. #TypeScript #WebDev",

    file: "typescript-zod-slides.pdf",

    title: "Runtime Safety with Zod & Express",

    subtitle: "Brown-Bag Tech Talk Notes",

    pages: [

      {

        heading: "Why Validate at Runtime?",

        bullets: [

          "TypeScript types vanish at compile time; network payloads are untrusted.",

          "Zod schemas validate shape, length, regex, and transforms in one place.",

          "Consistent 400/422 error messages make frontend forms easy to wire up.",

        ],

      },

      {

        heading: "Recommended Patterns",

        bullets: [

          "Trim and lowercase emails and usernames before querying MongoDB.",

          "Enforce password length and byte limits to protect bcrypt.",

          "Reject malformed ObjectIds early with mongoose.isObjectIdOrHexString.",

        ],

      },

    ],

  },

  {

    text: "System design study guide covering caching, queues, rate limiting, and horizontal scaling—feel free to save or share. #SystemDesign #Career",

    file: "system-design-study-guide.pdf",

    title: "System Design Study Guide",

    subtitle: "Practical checklist for modern web services",

    pages: [

      {

        heading: "1. Reliability & Protection",

        bullets: [

          "Apply rate limiting to authentication endpoints to stop brute-force traffic.",

          "Use helmet security headers and strict CORS origin allowlists.",

          "Handle aborted or timed-out upstream storage fetches gracefully.",

        ],

      },

      {

        heading: "2. Scaling Media Uploads",

        bullets: [

          "Validate magic bytes and decoded headers—never trust file extensions alone.",

          "Stream document downloads and inline previews safely with safe filenames.",

          "Store generated thumbnails or optimized JPEGs for crisp feed loading.",

        ],

      },

    ],

  },

  {

    text: "Project retrospective template we use after major launches to turn lessons into action items. #EngineeringCulture",

    file: "project-retrospective-template.pdf",

    title: "Post-Launch Retrospective Template",

    subtitle: "Structured reflection for product & engineering teams",

    pages: [

      {

        heading: "Section A: What Went Well",

        bullets: [

          "List concrete milestones shipped ahead of or on schedule.",

          "Highlight cross-functional collaboration that unblocked delivery.",

          "Capture metrics that improved (build size, latency, test pass rate).",

        ],

      },

      {

        heading: "Section B: Action Items",

        bullets: [

          "Assign a single owner and target date to every follow-up task.",

          "Separate quick UX polish from longer-term architectural debt.",

          "Review progress at the start of the next sprint planning session.",

        ],

      },

    ],

  },

];

async function generateDemoPdf(docSpec, destName) {

  fs.mkdirSync(uploadsDir, { recursive: true });

  const pdf = await PDFDocument.create();

  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const fontReg = await pdf.embedFont(StandardFonts.Helvetica);

  docSpec.pages.forEach((p, pageIdx) => {

    const page = pdf.addPage([612, 792]);

    // Top accent strip

    page.drawRectangle({

      x: 0,

      y: 742,

      width: 612,

      height: 50,

      color: rgb(0.31, 0.27, 0.9),

    });

    page.drawText("COMMUNITY DOCUMENT", {

      x: 48,

      y: 761,

      size: 10,

      font: fontBold,

      color: rgb(1, 1, 1),

    });

    if (pageIdx === 0) {

      page.drawText(docSpec.title, {

        x: 48,

        y: 678,

        size: 22,

        font: fontBold,

        color: rgb(0.09, 0.09, 0.11),

      });

      page.drawText(docSpec.subtitle, {

        x: 48,

        y: 652,

        size: 12,

        font: fontReg,

        color: rgb(0.44, 0.44, 0.48),

      });

      page.drawLine({

        start: { x: 48, y: 632 },

        end: { x: 564, y: 632 },

        thickness: 1,

        color: rgb(0.89, 0.89, 0.91),

      });

    }

    const startY = pageIdx === 0 ? 584 : 670;

    page.drawText(p.heading, {

      x: 48,

      y: startY,

      size: 16,

      font: fontBold,

      color: rgb(0.09, 0.09, 0.11),

    });

    let y = startY - 38;

    for (const bullet of p.bullets) {

      page.drawCircle({ x: 54, y: y + 4, size: 2.5, color: rgb(0.31, 0.27, 0.9) });

      page.drawText(bullet, {

        x: 68,

        y,

        size: 12,

        font: fontReg,

        color: rgb(0.18, 0.18, 0.22),

      });

      y -= 32;

    }

    // Footer

    page.drawLine({

      start: { x: 48, y: 56 },

      end: { x: 564, y: 56 },

      thickness: 0.75,

      color: rgb(0.89, 0.89, 0.91),

    });

    page.drawText(`Page ${pageIdx + 1} of ${docSpec.pages.length}`, {

      x: 48,

      y: 36,

      size: 10,

      font: fontReg,

      color: rgb(0.44, 0.44, 0.48),

    });

    page.drawText("Shared on Community", {

      x: 480,

      y: 36,

      size: 10,

      font: fontReg,

      color: rgb(0.44, 0.44, 0.48),

    });

  });

  const bytes = await pdf.save();

  const destPath = path.join(uploadsDir, destName);

  fs.writeFileSync(destPath, bytes);

  return { url: `/uploads/${destName}`, size: bytes.length };

}

const REPLIES = [

  [

    "Was the chart code shared by more than one route?",

    "We saw the same improvement after moving the legend into the chart chunk.",

    "I'd love to see the before-and-after network waterfall."

  ],

  [

    "Naming the state transitions helped our onboarding too.",

    "Do you keep the old terminology in migration notes?",

    "A short glossary has saved our team a lot of review time."

  ],

  [

    "Did the paper report memory usage at longer context lengths?",

    "I wonder how their results change with shorter prompts.",

    "The local inference numbers are the part I want to reproduce."

  ],

  [

    "My morning route ends at the bakery. It makes the habit stick.",

    "I started doing this after losing my commute.",

    "Twenty minutes sounds doable even on meeting days."

  ],

  [

    "Reading the first application frame is how I teach debugging.",

    "Saving the failing input helps when the trace is long.",

    "This would fit nicely into our onboarding notes."

  ],

  [

    "Borrowing finally made sense when I tried returning a reference.",

    "Have you tried modeling the same example in both languages?",

    "The compiler messages became much clearer after my first small project."

  ],

  [

    "Did you remove selectors page by page or all at once?",

    "Our spacing tokens exposed three nearly identical layouts.",

    "A visual comparison before deleting styles saved us twice."

  ],

  [

    "Dawn meetups are my favorite way to learn exposure.",

    "Did anyone bring a small reflector?",

    "Coffee after a cold shoot is half the appeal."

  ],

  [

    "I keep a Friday note with one decision and its outcome.",

    "A screenshot gives the entry enough context months later.",

    "My manager suggested adding who benefited as well."

  ],

  [

    "Shipping a tiny project taught me more about cookies than any tutorial.",

    "I used a reading list as my first end-to-end project.",

    "The first deployment was where I finally understood environment variables."

  ],

  [

    "Which font did you settle on for long sessions?",

    "I check how zero and uppercase O look before switching.",

    "A slightly higher line height made mine easier to scan."

  ],

  [

    "I ask for test cases before accepting generated code.",

    "Reading the diff aloud catches surprising assumptions.",

    "The best prompts I've used include the failure case."

  ],

  [

    "Leave room in the itinerary for a short station walk.",

    "A paper map was surprisingly useful in the valleys.",

    "I'd take the window seat on the early train too."

  ],

  [

    "A question about intent opens a much better review conversation.",

    "I like separating blocking feedback from suggestions.",

    "Calling out a clear test helps the next reviewer too."

  ],

  [

    "My ritual is sorting the tabs into read, save and close.",

    "I start the next week with one bookmarked article.",

    "Fresh coffee makes cleanup feel less like a chore."

  ],

  [

    "The repeating edges make the fern look almost hand drawn.",

    "I can see why you picked this for a recursion exercise.",

    "Zooming in reveals another level of detail."

  ],

  [

    "The nearest trees give the fog a sense of depth.",

    "That middle gray would make a lovely print.",

    "I like the space above the treeline."

  ],

  [

    "The long reflection really does need the lower half of the frame.",

    "The jetty makes a strong leading line.",

    "Did you wait long for the water to settle?"

  ],

  [

    "A dry bag is the first thing on my packing list too.",

    "The shaded deck looks like a good place to sketch.",

    "Those pale blues are striking together."

  ],

  [

    "The rock texture comes through without much contrast.",

    "That pink-gray combination would work in a print series.",

    "Leaving the sky quiet was a good choice."

  ],

  [

    "The snow still has detail in the brightest areas.",

    "The diagonal ridge gives the frame movement.",

    "I'd love to see this printed large."

  ],

  [

    "The valley opening makes both slopes feel enormous.",

    "I pulled a similar teal from a lake sketch last summer.",

    "The visual weight is balanced beautifully here."

  ],

  [

    "The blue shadows tell you how cold it was.",

    "That patch of white draws my eye right into the trees.",

    "I like the rough edges against the smooth snow."

  ],

  [

    "My eye followed the river before I noticed the falls.",

    "The foreground makes the drop feel much taller.",

    "The green looks especially rich under that cloud cover."

  ],

  [

    "These terraces remind me of contour lines on a map.",

    "Tracing the gaps would be a good typography warm-up.",

    "The alternating bands make the depth easy to read."

  ],

  [

    "The river keeps the warm leaves from merging together.",

    "That sliver of blue gives the composition a clear path.",

    "I might try a small watercolor of this palette."

  ],

  [

    "The blurred background makes the texture stand out.",

    "Shooting at ground level was worth it here.",

    "This is the kind of detail I walk past too often."

  ],

  [

    "I can hardly find the break between mountain and reflection.",

    "The stillness reads even at thumbnail size.",

    "That low ridge is a lovely counterweight."

  ],

  [

    "Focusing before dark has saved me a lot of missed frames.",

    "The warm horizon gives the stars a sense of scale.",

    "Did you mark the focus position with tape?"

  ],

  [

    "The valley greens hold together under that soft light.",

    "Cloudy days are my favorite for this kind of color.",

    "The opening between the peaks gives the eye somewhere to rest."

  ],

  [

    "The dock takes you straight to the far shore.",

    "I like how the near boards keep some texture.",

    "The mountains feel farther away because of that perspective."

  ],

  [

    "The red highlights are just enough against all that blue.",

    "The reflection doubles the color without overwhelming the frame.",

    "This would make a beautiful opening image."

  ],

  [

    "Leaving time for detours paid off on this walk.",

    "The second bay almost disappears until you follow the coast.",

    "I like how the shoreline changes direction halfway through."

  ],

  [

    "The snow gives the sky a really clean lower edge.",

    "A tighter crop would have lost the sense of distance.",

    "The soft color near the horizon is my favorite detail."

  ],

  [

    "Changing the phase gives each line a different rhythm.",

    "I'd try animating the offset one frame at a time.",

    "The visible gaps make the pattern easier to follow."

  ],

  [

    "The slow movement makes the red ridge stand out.",

    "I like that the last frame still includes the reflection.",

    "That crop would work well as a sequence opener."

  ],

  [

    "The fern detail stays legible through the whole push.",

    "This gave me an idea for a repeating textile pattern.",

    "The pause at the beginning helps me see the shape."

  ],

  [

    "The repeated terrace edges give the motion a clear direction.",

    "I can follow the steps without needing a caption.",

    "A vertical crop would be an interesting second experiment."

  ],

  [

    "The changing curve of the coast is more obvious in motion.",

    "I noticed the second inlet on the replay.",

    "Keeping the movement gentle suited the landscape."

  ],

  [

    "The sky holds up surprisingly well during the zoom.",

    "That orange edge anchors the last frame.",

    "I would pair this with the still in a travel journal."

  ],

  [

    "The pagination example makes the API section easier to apply.",

    "Keeping the schema constraints next to the endpoints helps.",

    "I used the error-response checklist during our review."

  ],

  [

    "The bundle checklist is going into our release notes.",

    "Measuring the first render separately is helpful.",

    "The lazy-loading example answered my question about chart routes."

  ],

  [

    "The runtime boundary diagram made the examples click.",

    "I'd include a malformed payload in the workshop exercise.",

    "The distinction between declared types and validated input is useful."

  ],

  [

    "I saved the worksheet for our next study session.",

    "The worked example helps more than a definition alone.",

    "Breaking the exercise into steps makes it easier to teach."

  ],

  [

    "The last page is a handy reference after the talk.",

    "I like having the practice questions alongside the notes.",

    "The short sections make this easy to revisit."

  ]

];

function copyDemoFile(srcPath, destName) {

  fs.mkdirSync(uploadsDir, { recursive: true });

  const destPath = path.join(uploadsDir, destName);

  fs.copyFileSync(srcPath, destPath);

  const stat = fs.statSync(destPath);

  return { url: `/uploads/${destName}`, size: stat.size };

}

async function clearDemoData() {

  const demoPosts=await Post.find({isDemo:true}).select("imageUrl attachment.url").lean();
  const paths=new Set(demoPosts.flatMap(p=>[p.imageUrl,p.attachment?.url]).filter(url=>url?.startsWith("/uploads/demo-")));
  const postRes=await Post.deleteMany({isDemo:true});
  await User.updateMany({savedPosts:{$in:demoPosts.map(p=>p._id)}},{$pull:{savedPosts:{$in:demoPosts.map(p=>p._id)}}});
  const stillAuthors=await Post.distinct("authorId");
  const userRes=await User.deleteMany({isDemo:true,_id:{$nin:stillAuthors}});
  for(const url of paths){
    if(!await Post.exists({$or:[{imageUrl:url},{"attachment.url":url}]}))fs.rmSync(path.join(uploadsDir,path.basename(url)),{force:true});
  }
  console.log(`Cleared demo data: ${userRes.deletedCount} users, ${postRes.deletedCount} posts.`);

}

async function seed() {

  const existing=await Post.find({isDemo:true}).sort({_id:1}).lean();
  if(existing.length && !process.argv.includes("--refresh-demo")) {console.log("Demo already present.");return;}
  const passwordHash=await bcrypt.hash("DemoPass123!",12);
  const createdUsers=[];
  const bios = [
    "Interface designer documenting the small decisions behind a product.", "Photographer chasing window light and quiet streets.",
    "Backend engineer who teaches weekend coding workshops.", "Learning designer building more accessible classrooms.",
    "I test machine learning models and grow herbs on my balcony.", "Travel writer collecting stories from slow train rides.",
    "Frontend engineer working on accessible public services.", "Food photographer and enthusiastic bread maker.",
    "I build developer tools and write about what breaks.", "Science teacher making experiments from everyday materials.",
    "Cyclist mapping my city one neighborhood at a time.", "Illustrator exploring color through daily sketches.",
    "Software mentor helping new programmers ship their first projects.", "Documentary photographer based in Kyoto.",
    "Product researcher studying how people learn new tools.", "Architect sketching the places between buildings.",
    "Robotics hobbyist and open-source contributor.", "Editor sharing books, walks, and field notes."
  ];
  for(const [index, account] of DEMO_USERS.entries()){
    const initials = account.username.split("_").map(part => part[0].toUpperCase()).join("");
    const avatarFile = "demo-avatar-" + account.username + ".svg";
    fs.mkdirSync(uploadsDir, { recursive: true });
    fs.writeFileSync(path.join(uploadsDir, avatarFile), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="hsl(${index * 41 % 360},32%,32%)"/><text x="50" y="63" text-anchor="middle" font-family="system-ui,sans-serif" font-size="37" fill="white">${initials}</text></svg>`);
    const user=await User.findOneAndUpdate({username:account.username,isDemo:true},
      {$set:{email:account.email,bio:bios[index],avatarUrl:"/uploads/"+avatarFile,displayName:account.username.split("_").map(part=>part[0].toUpperCase()+part.slice(1)).join(" ")},$setOnInsert:{passwordHash,isDemo:true}},
      {upsert:true,returnDocument:"after"});
    createdUsers.push(user);
  }
  const now = existing.length ? Math.min(...existing.flatMap(p=>[p.createdAt,...p.likes.map(x=>x.createdAt),...p.comments.map(x=>x.createdAt)]).filter(Boolean).map(Number)) : Date.now();

  const postsToInsert = [];

  let timeOffsetHours = 1;

  const nextDate = () => {

    const d = new Date(now - timeOffsetHours * 3600 * 1000);

    timeOffsetHours += Math.floor(Math.random() * 5) + 1;

    return d;

  };

  const makeLikesAndComments = (authorIdx) => {

    const likeCount = 4 + (authorIdx % 6);

    const likes = [];

    for (let i = 0; i < likeCount; i++) {

      const u = createdUsers[(authorIdx + i + 1) % createdUsers.length];

      likes.push({ userId: u._id, username: u.username, createdAt: nextDate() });

    }

    const commentCount = 3;

    const comments = [];

    for (let i = 0; i < commentCount; i++) {

      const u = createdUsers[(authorIdx + i + 3) % createdUsers.length];

      comments.push({

        _id: new mongoose.Types.ObjectId(),

        userId: u._id,

        username: u.username,

        text: REPLIES[postsToInsert.length][i],

        createdAt: nextDate(),

      });

    }

    return { likes, comments };

  };

  // 15 text posts

  TEXT_POSTS.forEach((text, idx) => {

    const author = createdUsers[idx % createdUsers.length];

    const { likes, comments } = makeLikesAndComments(idx);

    postsToInsert.push({

      authorId: author._id,

      authorUsername: author.username,

      text,

      likes,

      comments,

      isDemo: true,

      createdAt: nextDate(),

      updatedAt: new Date(),

    });

  });

  // 20 image posts

  for (let idx = 0; idx < 20; idx++) {

    const author = createdUsers[(idx + 2) % createdUsers.length];

    const { likes, comments } = makeLikesAndComments(idx + 5);

    const srcFile = IMAGE_STUDIES[idx][0]+".jpg";

    const copied = copyDemoFile(

      path.join(demoMediaDir, srcFile),

      `demo-img-${idx + 1}-${srcFile}`,

    );

    postsToInsert.push({

      authorId: author._id,

      authorUsername: author.username,

      text: IMAGE_STUDIES[idx][1],

      imageUrl: copied.url,

      attachment: {

        kind: "image",

        name: srcFile,

        mime: "image/jpeg",

        size: copied.size,

        url: copied.url,

      },

      likes,

      comments,

      isDemo: true,

      createdAt: nextDate(),

      updatedAt: new Date(),

    });

  }

  // Five locally bundled silent motion studies

  for (let idx = 0; idx < VIDEO_SHORTS.length; idx++) {

    const author = createdUsers[(idx + 7) % createdUsers.length];

    const { likes, comments } = makeLikesAndComments(idx + 10);

    const filename = "study-"+(idx+1)+".mp4";

    const clip=copyDemoFile(path.join(demoMediaDir,filename),"demo-"+filename);

    postsToInsert.push({

      authorId: author._id,

      authorUsername: author.username,

      text: VIDEO_SHORTS[idx],

      attachment: {

        kind: "video",

        name: filename,

        mime: "video/mp4",

        size: clip.size,

        url: clip.url,

      },

      likes,

      comments,

      isDemo: true,

      createdAt: nextDate(),

      updatedAt: new Date(),

    });

  }

  // 5 rich multi-page PDF document posts (inline previewable like LinkedIn)

  for (let idx = 0; idx < 5; idx++) {

    const author = createdUsers[(idx + 11) % createdUsers.length];

    const { likes, comments } = makeLikesAndComments(idx + 14);

    const doc = DOCUMENT_CAPTIONS[idx];

    const generated = await generateDemoPdf(doc, `demo-doc-${idx + 1}-${doc.file}`);

    postsToInsert.push({

      authorId: author._id,

      authorUsername: author.username,

      text: doc.text,

      attachment: {

        kind: "document",

        name: doc.file,

        mime: "application/pdf",

        size: generated.size,

        url: generated.url,

      },

      likes,

      comments,

      isDemo: true,

      createdAt: nextDate(),

      updatedAt: new Date(),

    });

  }

  // Shuffle slightly so feed has a natural mix of text, images, videos, and docs

  postsToInsert.sort((a, b) => b.createdAt - a.createdAt);

  // Interleave post formats and align cursor order with actual publication times.

  const ordered = [];

  const groups = ["image","text","video","document"].map(kind => postsToInsert.filter(p => (p.attachment?.kind || "text")===kind));

  while(groups.some(g=>g.length)) for(const group of groups) if(group.length) ordered.push(group.shift());

  ordered.forEach((post,i)=>{

    post.createdAt=new Date(now-(i*91+18)*60000);

    const epoch=Math.floor(post.createdAt.getTime()/1000).toString(16);

    post._id=new mongoose.Types.ObjectId(epoch+new mongoose.Types.ObjectId().toString().slice(8));

    [...post.likes,...post.comments].forEach((entry,n)=>entry.createdAt=new Date(post.createdAt.getTime()+(n+1)*30000));

    post.updatedAt=new Date(post.createdAt.getTime()+12*60000);

  });

  if(!existing.length) await Post.insertMany(ordered);
  else {
    for(const kind of ["image","video","document","text"]){
      const matches=p=>(p.attachment?.kind||"text")===kind;
      const prior=existing.filter(matches), fresh=ordered.filter(matches);
      if(prior.length!==fresh.length)throw Error("Unexpected demo layout; use a separate local demo database.");
      for(let i=0;i<prior.length;i++){
        const old=prior[i], revised=fresh[i];
        const additions=revised.comments.filter(c=>!old.comments.some(o=>o.text===c.text));
        const fields={text:revised.text,createdAt:revised.createdAt};
        if(revised.attachment)fields.attachment=revised.attachment;
        if(revised.imageUrl)fields.imageUrl=revised.imageUrl;
        await Post.collection.updateOne({_id:old._id,isDemo:true},{$set:fields,$push:{comments:{$each:additions}}});
      }
    }
  }

  const totalLikes = postsToInsert.reduce((s, p) => s + p.likes.length, 0);

  const totalComments = postsToInsert.reduce((s, p) => s + p.comments.length, 0);

  console.log(

    `Seeded ${createdUsers.length} users, ${postsToInsert.length} posts, ${totalLikes} likes, ${totalComments} comments.`,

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

  await mongoose.connect(uri,{serverSelectionTimeoutMS:10000});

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

