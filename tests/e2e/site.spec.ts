import { expect, test } from "@playwright/test";

// Fails a test if the page logs an error or throws. 404 responses are expected in one test,
// and the browser logs those as console errors, so they are ignored.
const problems = new WeakMap<object, string[]>();

test.beforeEach(async ({ page }) => {
  const list: string[] = [];
  problems.set(page, list);
  page.on("pageerror", (e) => list.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("404")) list.push(m.text());
  });
});

test.afterEach(async ({ page }) => {
  expect(problems.get(page)).toEqual([]);
});

test("home → course → lesson", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("link", { name: "Browse courses" }).click();
  await expect(page).toHaveURL("/courses");

  await page.getByRole("link", { name: /Introductory Electronics/ }).first().click();
  await expect(page).toHaveURL("/courses/electronics");
  await expect(page.getByRole("heading", { level: 1, name: "Introductory Electronics" })).toBeVisible();

  await page.getByRole("main").getByRole("link", { name: /Energy bands/ }).first().click();
  await expect(page).toHaveURL("/courses/electronics/semiconductor-fundamentals/energy-bands");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Energy bands");
  await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toContainText("Introductory Electronics");
});

test("previous and next links walk through a course across modules", async ({ page }) => {
  await page.goto("/courses/electronics/semiconductor-fundamentals/doping");
  const nav = page.getByRole("navigation", { name: "Lesson navigation" });

  await nav.locator('a[rel="next"]').click();
  await expect(page).toHaveURL("/courses/electronics/pn-junction/junction-formation");

  await page.getByRole("navigation", { name: "Lesson navigation" }).locator('a[rel="prev"]').click();
  await expect(page).toHaveURL("/courses/electronics/semiconductor-fundamentals/doping");

  await page.goto("/courses/electronics/semiconductor-fundamentals/energy-bands");
  await expect(page.getByRole("navigation", { name: "Lesson navigation" }).locator('a[rel="prev"]')).toHaveCount(0);
});

test("search finds a lesson from the header", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Search lessons/ }).click();
  const dialog = page.getByRole("dialog", { name: "Search lessons" });
  await dialog.getByRole("combobox", { name: "Search lessons" }).fill("bridge rectifier");
  const first = dialog.getByRole("option").first();
  await expect(first).toContainText("Rectifiers");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/courses/electronics/diode-applications/rectifiers");
});

test("the search page keeps the query in the URL", async ({ page }) => {
  await page.goto("/search?q=subnet");
  await expect(page.getByRole("combobox", { name: "Search lessons" })).toHaveValue("subnet");
  await expect(page.getByRole("option").first()).toBeVisible();
});

test("old URLs redirect to their new home", async ({ page, request }) => {
  const res = await request.get("/cpp", { maxRedirects: 0 });
  expect(res.status()).toBe(308);
  expect(res.headers()["location"]).toBe("/courses/cpp");

  await page.goto("/econs/lab/growth");
  await expect(page).toHaveURL("/courses/econs/practice/lab/growth");

  // Old in-page anchors are mapped on the client.
  await page.goto("/cpp#part-4");
  await expect(page).toHaveURL("/courses/cpp/object-oriented-programming/abstraction");
});

test("marking a lesson complete is remembered", async ({ page }) => {
  await page.goto("/courses/electronics/diodes/ideal-diode");
  const button = page.getByRole("button", { name: "Mark as complete" });
  await button.click();
  await expect(page.getByRole("button", { name: /Completed/ })).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(page.getByRole("button", { name: /Completed/ })).toBeVisible();
});

test("unknown pages show the 404 page", async ({ page }) => {
  const res = await page.goto("/courses/electronics/diodes/not-a-lesson");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("practice answers stay hidden until asked for", async ({ page }) => {
  await page.goto("/courses/electronics/diodes/ideal-diode");
  const details = page.locator("details", { hasText: "Show answer" }).first();
  await expect(details).not.toHaveAttribute("open", "");
  await details.getByText("Show answer").click();
  await expect(details).toHaveAttribute("open", "");
});

test("the dashboard offers the last opened lesson and counts completions", async ({ page }) => {
  await page.goto("/courses/electronics/diodes/ideal-diode");
  await page.getByRole("button", { name: "Mark as complete" }).click();
  await page.goto("/");
  const banner = page.getByRole("region", { name: /./ }).filter({ hasText: "Pick up where you left off" });
  await expect(banner.getByRole("heading", { level: 2 })).toHaveText("The real diode: the diode equation");
  await expect(page.getByRole("region", { name: "Your numbers" })).toContainText("Lessons done1");
  await page.getByRole("button", { name: "In progress" }).click();
  await expect(page.getByRole("region", { name: "Your courses" }).getByRole("article")).toHaveCount(1);
});

test("the electronics past questions can be answered", async ({ page }) => {
  await page.goto("/courses/electronics");
  await page.getByRole("link", { name: /Past questions/ }).first().click();
  await expect(page).toHaveURL("/courses/electronics/practice/passco");
  await page.getByRole("button", { name: /^Start \(78 questions\)$/ }).click();
  await page.getByRole("button", { name: /At 0 K, the electrons in the valence band/ }).click();
  await expect(page.getByText("Correct!")).toBeVisible();
});

test("the electronics midsem questions and model answers work", async ({ page }) => {
  await page.goto("/courses/electronics/practice/midsem");
  await page.getByRole("button", { name: /^Start \(\d+ questions\)$/ }).click();
  await page.getByRole("button", { name: /Reverse biased/ }).click();
  await expect(page.getByText("Correct!")).toBeVisible();
  const answer = page.locator("details", { hasText: "Show the model answer" }).first();
  await answer.getByText("Show the model answer").click();
  await expect(answer).toHaveAttribute("open", "");
});

test("the database midsem blanks are checked", async ({ page }) => {
  await page.goto("/courses/database/practice/midsem");
  const gap = page.getByLabel("Answer for question 1", { exact: true });
  await gap.fill("implicit");
  await gap.press("Enter");
  await expect(gap).toHaveClass(/border-success/);
});

test("the SQL playground runs a query", async ({ page }) => {
  await page.goto("/courses/database/sql/basic-select");
  const editor = page.locator("#sql-editor");
  await editor.fill("CREATE TABLE T (ID INT PRIMARY KEY, NAME VARCHAR(10));\nINSERT INTO T VALUES (1, 'Ama');\nSELECT * FROM T;");
  await page.getByRole("button", { name: "▶ Run" }).click();
  await expect(page.locator(".sp-result").last()).toContainText("1 row");
  await expect(page.locator(".sp-error")).toHaveCount(0);
});

test("the ER explorer builds, explains its legend and opens full screen", async ({ page }) => {
  await page.goto("/courses/database/er-model/weak-entities-and-company");
  const er = page.locator("figure", { hasText: "SUPERVISION" }).first();
  await er.getByRole("button", { name: "Show all" }).click();
  await expect(er.getByText("supervisee", { exact: true })).toBeVisible();
  await er.getByRole("button", { name: /Multivalued attribute/ }).click();
  await expect(er).toContainText("A double oval is a multivalued attribute");
  await er.getByRole("button", { name: /Full screen/ }).click();
  await expect(page.getByRole("dialog", { name: /full screen/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: /full screen/ })).toHaveCount(0);
});

test("the practice Ubuntu terminal runs commands and ticks lab tasks", async ({ page }) => {
  await page.goto("/courses/open-source-os/command-line/filesystem-hierarchy");
  const term = page.getByRole("figure", { name: /practice Ubuntu terminal/ });
  const input = term.getByRole("textbox", { name: "Command" });
  await input.fill("pwd");
  await input.press("Enter");
  await expect(term.getByLabel("Terminal output")).toContainText("/home/student");
  await expect(term).toContainText("1/5 done");
  await input.fill("ls /nope");
  await input.press("Enter");
  await expect(term.getByLabel("Terminal output")).toContainText("No such file or directory");
});

test("the permission calculator converts modes", async ({ page }) => {
  await page.goto("/courses/open-source-os/users-permissions/permission-model");
  const calc = page.getByRole("figure", { name: "Permission calculator" });
  await calc.getByLabel("Type a mode").fill("2770");
  await calc.getByRole("button", { name: "Apply" }).click();
  await expect(calc).toContainText("rwxrws---");
  await expect(calc).toContainText("chmod 2770");
});

test("the Linux past questions can be answered", async ({ page }) => {
  await page.goto("/courses/open-source-os/practice/past-questions");
  await page.getByRole("button", { name: /^Start \(\d+ questions\)$/ }).click();
  await page.getByRole("button", { name: /GNU's Not Unix/ }).click();
  await expect(page.getByText("Correct!")).toBeVisible();
});

test("the Linux practice room ticks missions, marks drills and remembers progress", async ({ page }) => {
  await page.goto("/courses/open-source-os/practice/practice-room");
  const term = page.getByRole("figure", { name: /practice Ubuntu terminal/ });
  const input = term.getByRole("textbox", { name: "Command" });
  await input.fill("uname -r");
  await input.press("Enter");
  await expect(page.getByRole("navigation", { name: "Missions" })).toContainText("1/9");

  await page.getByRole("tab", { name: "Exam drills" }).click();
  await page.getByRole("button", { name: "Fill in the blank" }).click();
  await page.getByRole("textbox", { name: "Your answer" }).fill("Instructions.");
  await page.getByRole("button", { name: "Check" }).click();
  await expect(page.getByRole("status")).toContainText("Correct.");

  await page.reload();
  await expect(page.getByText("Concepts covered").locator("..")).toContainText(/[1-9]\d* \/ \d+/);
  await page.getByRole("tab", { name: "Coverage map" }).click();
  await expect(page.getByRole("heading", { name: "Users & groups" })).toBeVisible();
});

test("the database diagrams respond to their controls", async ({ page }) => {
  await page.goto("/courses/database/introduction/what-is-a-database");
  const jobs = page.getByRole("group", { name: /The four jobs of a DBMS/ });
  await jobs.getByRole("button", { name: "3. Manipulating" }).click();
  await expect(jobs).toContainText("SELECT Name");

  await page.goto("/courses/database/concepts-architecture/data-models-schemas-states");
  const states = page.getByRole("group", { name: /From empty to current/ });
  await states.getByRole("button", { name: "1. Define the schema" }).click();
  await expect(states).toContainText("Empty state");
  await states.getByRole("button", { name: "2. Load the first data" }).click();
  await expect(states).toContainText("Initial state");
  await states.getByRole("button", { name: /invalid row/ }).click();
  await expect(states).toContainText("Refused");

  await page.goto("/courses/database/relational-model/relational-constraints");
  const schema = page.getByRole("group", { name: /The COMPANY relational schema/ });
  await schema.getByRole("button", { name: "PROJECT", exact: true }).click();
  await expect(schema).toContainText("PROJECT references DEPARTMENT (via Dnum)");
  await expect(schema.locator("path.cs-arrow")).toHaveCount(2);
});

test("the database practice room runs SQL missions and builds ER diagrams", async ({ page }) => {
  await page.goto("/courses/database/practice/practice-room");
  await page.getByRole("tab", { name: "SQL missions" }).click();
  const editor = page.getByLabel("SQL to run");
  await editor.fill("CREATE TABLE DEPARTMENT (Dnumber INT NOT NULL, Dname VARCHAR(15) NOT NULL UNIQUE, PRIMARY KEY (Dnumber));");
  await page.getByRole("button", { name: /Run \(Ctrl\+Enter\)/ }).click();
  await expect(page.getByRole("navigation", { name: "SQL missions" })).toContainText("2/7");

  await page.getByRole("tab", { name: /Hospital assignment/ }).click();
  await page.getByRole("button", { name: "WARD", exact: true }).click();
  await page.getByRole("complementary", { name: "Selected part" }).getByRole("button", { name: "Weak entity type" }).click();
  await page.getByRole("button", { name: /Check my diagram/ }).click();
  await expect(page.getByRole("list", { name: "Build phases" })).toContainText("1/8 correct");

  await page.getByRole("button", { name: /Finished diagram/ }).click();
  await expect(page.getByText("The decisions, explained")).toBeVisible();
});

test("the old ER assignments link opens the practice room", async ({ page }) => {
  await page.goto("/courses/database/practice/er-assignments");
  await expect(page).toHaveURL(/practice-room#hospital/);
  await expect(page.getByRole("tab", { name: /Hospital assignment/ })).toHaveAttribute("aria-selected", "true");
});

test("lesson and practice links have share images", async ({ page }) => {
  for (const path of ["/courses/database/introduction/what-is-a-database", "/courses/database/practice/practice-room", "/courses/econs/practice/lab/growth"]) {
    await page.goto(path);
    const image = await page.locator('meta[property="og:image"]').getAttribute("content");
    expect(image, path).toBeTruthy();
    await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute("content", "Course Rundown");
    const res = await page.request.get(new URL(image!).pathname);
    expect(res.status(), image!).toBe(200);
    expect(res.headers()["content-type"]).toContain("image/png");
  }
});


test("the fx-991EX calculator lab steps through a trick and reveals the answer", async ({ page }) => {
  await page.goto("/courses/linear-algebra/practice/calculator-lab");
  await expect(page.getByRole("heading", { level: 1, name: /Calculator lab/ })).toBeVisible();
  const speed = page.getByLabel("Playback speed");
  await expect(speed.locator("option")).toHaveText(["0.25×", "0.5×", "0.75×", "1×", "1.5×"]);
  await speed.selectOption("0.25");
  await expect(page.getByText("Playback 0.25×")).toBeVisible();
  const next = page.getByRole("button", { name: "Next ▶", exact: true });
  for (let i = 0; i < 20; i++) {
    if (await next.isDisabled()) break;
    await next.click();
  }
  await expect(next).toBeDisabled();
  await expect(page.getByRole("button", { name: "Hide", exact: true })).toBeVisible();
  await expect(page.getByText("x = (1, ½, −½), so x₃ = −½.")).toBeVisible();
});
