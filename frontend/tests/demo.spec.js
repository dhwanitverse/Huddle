import { test, expect } from "@playwright/test";

test("seeded demo sign-in, responsive auth and primary routes", async ({page})=>{
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",msg=>{if(msg.type()==="error" && !msg.text().includes("401"))errors.push(msg.text());});
  for(const route of ["login","signup"]){
    for(const width of [1440,768,390,360]){
      await page.setViewportSize({width,height:900});
      await page.goto("/"+route);
      await expect(page.locator("form")).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await page.screenshot({path:"../docs/screenshots/"+route+"-"+width+".png",fullPage:true});
    }
  }
  await page.goto("/login");
  await page.getByRole("button",{name:/Use demo account/i}).click();
  await expect(page).toHaveURL(/feed$/);
  for(const route of ["feed","explore","chat","notifications","saved","my-posts","profile","settings","u/maya_lin"]){
    await page.setViewportSize({width:1440,height:900});
    await page.goto("/"+route);
    await page.waitForLoadState("networkidle");
    await expect(page).toHaveURL(new RegExp(route+"$"));
    const broken=await page.locator("img").evaluateAll(images=>images.filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src));
    expect(broken).toEqual([]);
    await page.screenshot({path:"../docs/screenshots/demo-"+route.replace("/","-")+".png"});
    if(route==="feed"){
      await page.setViewportSize({width:390,height:844});
      await page.screenshot({path:"../docs/screenshots/demo-feed-mobile.png"});
    }
  }
  expect(errors).toEqual([]);
});
