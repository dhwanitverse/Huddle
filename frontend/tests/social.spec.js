import { test, expect } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { mkdir } from "node:fs/promises";
test("visitor to publisher, inline interactions, recovery and responsive layouts", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.getByRole("heading",{level:1})).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.locator("a.brand")).toBeFocused();
  await page.getByRole("link",{name:"Get started"}).click();
  await expect(page).toHaveURL(/signup$/);
  const email = "journal@example.test",
    password = randomBytes(12).toString("hex");
  await page.getByRole("textbox",{name:/Username/}).fill("fieldnotes");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel(/^Password/).first().fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByLabel("Show password").click();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/login$/);
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel(/^Password/).first().fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page
    .getByLabel("Post text")
    .fill("Took the long way home today. What did you notice on your walk?");
  await page.getByRole("button", { name: "Publish" }).click();
  const card = page.locator("article").first();
  await expect(card).toContainText("Took the long way");
  await card.getByRole("button", { name: "0 likes" }).click();
  await expect(card.getByRole("button", { name: "1 like" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await card.getByRole("button", { name: "0 comments" }).click();
  await page
    .getByLabel("Comment", { exact: true })
    .fill("The light on the rooftops.");
  await page.getByLabel("Send comment").click();
  await expect(card).toContainText("The light on the rooftops.");
  await expect(card.getByRole("button",{name:"1 comment"})).toBeVisible();
  await page.reload();
  await expect(card.getByRole("button", { name: "1 like" })).toBeVisible();
  await page.route("**/api/posts/*/like", (route) => route.abort());
  await card.getByRole("button", { name: "1 like" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Connection interrupted" }),
  ).toBeVisible();
  await expect(card.getByRole("button", { name: "1 like" })).toBeEnabled();
  await page.unroute("**/api/posts/*/like");
  await card.getByRole("button", { name: "1 like" }).click();
  await expect(card.getByRole("button", { name: "0 likes" })).toBeVisible();
  const image = {
    name: "dot.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
      "base64",
    ),
  };
  await page.locator("input[type=file]").setInputFiles(image);
  await expect(page.getByAltText("Attachment preview")).toBeVisible();
  await page.getByLabel("Remove attachment").click();
  await expect(page.getByRole("button", { name: "Publish" })).toBeDisabled();
  await page.locator("input[type=file]").setInputFiles("tests/fixtures/hills.png");
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(card.getByAltText("Photo shared by fieldnotes")).toBeVisible();
  await expect(card.locator(".photo")).toBeVisible();
  await expect(card.locator(".post-text")).toHaveCount(0);
  await page
    .locator("input[type=file]")
    .setInputFiles("tests/fixtures/hills.png");
  await page
    .getByLabel("Post text")
    .fill("Evening hills. A color study from the sketchbook.");
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(card.getByAltText("Photo shared by fieldnotes")).toBeVisible();
  await expect(page.getByText("Post published.", { exact: true })).toHaveCount(
    0,
    { timeout: 10000 },
  );
  await mkdir("../docs/screenshots", { recursive: true });
  for (const width of [1440, 1024, 768, 390, 360]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(card).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.screenshot({
      path: "../docs/screenshots/feed-" + width + ".png",
    });
  }
  await page
    .getByRole("navigation", { name: "Mobile navigation" })
    .getByRole("link", { name: "Profile" })
    .click();
  await expect(page.getByText(/likes received/i)).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/login$/);
  await page.route("**/api/posts", (r) => r.abort());
  await page.goto("/feed");
  await expect(page.getByText("Couldn’t load posts")).toBeVisible();
  await page.unroute("**/api/posts");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(card).toBeVisible();
  expect(errors).toEqual([]);
});

for (const width of [1440, 768, 360]) {
  test(`composer publishes each post type at ${width}px`, async ({ page }) => {
    const username = "sketchbook" + width;
    const account = {username, email: username + "@example.test", password: randomBytes(14).toString("hex")};
    for (const action of ["register", "login"]) {
      const response = await page.request.post("/api/auth/" + action, {
        data: account, headers: {"X-Huddle-Request": "1"},
      });
      expect(response.ok()).toBe(true);
    }
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/feed");
    const form = page.getByRole("form", { name: "Create a post" });
    const draft = form.getByRole("textbox", { name: "Post text" });
    const publish = form.getByRole("button", { name: "Publish" });
    await expect(draft).toBeVisible();
    const initial = (await draft.boundingBox()).height;
    await draft.fill("Opening line\nSecond line\nThird line");
    expect((await draft.boundingBox()).height).toBeGreaterThan(initial);
    await draft.fill("");
    await expect(publish).toBeDisabled();
    for (const kind of ["text", "image", "combined"]) {
      const caption = "A field study in light and color.";
      if (kind !== "image") await draft.fill(caption);
      if (kind !== "text") {
        await form.locator("input[type=file]").setInputFiles("tests/fixtures/hills.png");
        const preview = form.getByAltText("Attachment preview");
        await expect(preview).toBeVisible();
        await expect(preview).toHaveCSS("object-fit", "contain");
        if (kind === "combined") {
          await form.screenshot({path: "../docs/screenshots/composer-" + width + ".png"});
        }
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      const response = page.waitForResponse(r => r.request().method() === "POST" && r.url().endsWith("/api/posts"));
      await publish.click();
      expect((await response).status()).toBe(201);
      const newest = page.locator("article").first();
      await expect(newest.locator(".post-text")).toHaveCount(kind === "image" ? 0 : 1);
      await expect(newest.locator(".photo")).toHaveCount(kind === "text" ? 0 : 1);
      await expect(publish).toBeDisabled();
    }
  });
}

test("preview, publish and retrieve videos and documents on mobile",async({page})=>{
  const account={username:"media_tester",email:"media@example.test",password:randomBytes(12).toString("hex")};
  for(const action of ["register","login"]) expect((await page.request.post("/api/auth/"+action,{data:account,headers:{"X-Huddle-Request":"1"}})).ok()).toBe(true);
  // Give the mobile feed enough scroll range even when this test runs alone.
  for(let i=0;i<7;i++){
    const response=await page.request.post("/api/posts",{data:{text:"Playback notebook entry "+i},headers:{"X-Huddle-Request":"1"}});
    expect(response.status()).toBe(201);
  }
  await page.setViewportSize({width:360,height:850});await page.goto("/feed");
  const form=page.getByRole("form",{name:"Create a post"});
  for(const filename of ["clip.mp4","clip.webm","notes.pdf","notes.docx","slides.pptx"]) {
    const video=filename.startsWith("clip");
    const picker=page.waitForEvent("filechooser");
    await form.getByRole("button",{name:video?"Video":"Document",exact:true}).click();
    await (await picker).setFiles("../backend/tests/fixtures/"+filename);
    await expect(form.getByText(filename,{exact:true})).toBeVisible();
    if(video) await expect(form.locator("video")).toHaveJSProperty("autoplay",false);
    const published=page.waitForResponse(r=>r.request().method()==="POST"&&r.url().endsWith("/api/posts"));
    await form.getByRole("button",{name:"Publish"}).click();expect((await published).status()).toBe(201);
    const post=page.locator("article").first();
    if(video) {
      const player=post.locator("video");await expect(player).toHaveAttribute("aria-label",filename);
      await expect(player).toHaveJSProperty("controls",true);
      await expect(player).toHaveJSProperty("muted",true);
      await player.evaluate(v=>{v.playbackRate=0.25;v.scrollIntoView({block:"center"});});
      await expect.poll(()=>player.evaluate(v=>v.currentTime)).toBeGreaterThan(0);
      await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:"instant"}));
      await expect(player).not.toBeInViewport();
      await expect(player).toHaveJSProperty("paused",true);
      await player.evaluate(v=>v.scrollIntoView({block:"center",behavior:"instant"}));
      await expect(player).toHaveJSProperty("paused",false);
    } else {
      const download=page.waitForEvent("download");await post.getByRole("link",{name:"Download "+filename}).click();
      expect((await download).suggestedFilename()).toBe(filename);
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  }
});

test("my posts paginates a member's full collection without duplicates",async({page})=>{
  const account={username:"pagination_reader",email:"pages@example.test",password:randomBytes(12).toString("hex")};
  const headers={"X-Huddle-Request":"1"};
  for(const action of ["register","login"])expect((await page.request.post("/api/auth/"+action,{data:account,headers})).ok()).toBe(true);
  for(let i=0;i<12;i++)expect((await page.request.post("/api/posts",{data:{text:"Pagination notebook "+i},headers})).status()).toBe(201);
  await page.goto("/my-posts");
  const articles=page.locator("article");
  await expect(articles.first()).toContainText("Pagination notebook 11");
  await articles.last().scrollIntoViewIfNeeded();
  await expect(articles).toHaveCount(12);
  expect(new Set(await articles.locator(".post-text").allTextContents()).size).toBe(12);
});

test("download includes all twelve posts across archive pages", async ({page}) => {
  const headers={"X-Huddle-Request":"1"};
  const credentials={username:"archivist",email:"archive@example.test",password:randomBytes(12).toString("hex")};
  for(const action of ["register","login"]) expect((await page.request.post("/api/auth/"+action,{headers,data:credentials})).ok()).toBe(true);
  for(let i=0;i<12;i++) expect((await page.request.post("/api/posts",{headers,data:{text:"Archive entry "+i}})).status()).toBe(201);
  await page.goto("/settings");
  const pending=page.waitForEvent("download");
  await page.getByText("Download an archive of your data",{exact:true}).click();
  const file=await pending;
  const {readFile}=await import("node:fs/promises");
  const archive=JSON.parse(await readFile(await file.path(),"utf8"));
  expect(new Set(archive.posts.map(p=>p._id)).size).toBe(12);
  expect(archive.posts.at(-1).text).toBe("Archive entry 0");
});

