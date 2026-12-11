import { test, expect, Page } from "@playwright/test";

// Covers the same path a real student takes on first visit, and the same
// path used manually to verify the 26 August 2026 homepage changes
// (value proposition line, ad slot text fix). If any of this breaks, a
// real visitor's first few seconds on the site are broken.

// Every test here except the "Welcome tour" suite is exercising the tool
// itself, not the first-visit onboarding, so it seeds the "already seen
// the welcome tour" flag before navigating. Without this, the tour dialog
// would sit on top of the page in every fresh Playwright browser context
// (each test gets its own, so every context looks like a first visit) and
// intercept clicks meant for the page underneath.
async function skipWelcomeTour(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem("referencelib:seen-intro", "1");
  });
}

test.describe("Homepage", () => {
  test.beforeEach(async ({ page }) => skipWelcomeTour(page));

  test("loads with the value proposition and clean ad slots", async ({ page }) => {
    await page.goto("/");

    await expect(
      page.getByText("Free evidence search and Harvard/APA referencing", { exact: false })
    ).toBeVisible();

    // Regression guard for the August 2026 bug: internal ad-slot
    // engineering notes ("Advertising position 1 of 3: ...") must never
    // be visible text on the page, only a generic "Advertisement" label.
    await expect(page.getByText("Advertising position", { exact: false })).toHaveCount(0);

    const adSlots = page.locator(".ad-slot");
    await expect(adSlots).toHaveCount(3);
    await expect(adSlots.first()).toHaveText("Advertisement");
  });
});

test.describe("Find evidence flow", () => {
  test.beforeEach(async ({ page }) => skipWelcomeTour(page));

  test("decodes a question and returns evidence", async ({ page }) => {
    // The search answer is recorded, not live (11 December 2026): GitHub's
    // runners call OpenAlex without the site's API key, and the test failed
    // whenever OpenAlex rate-limited (429) or was briefly down (503), which
    // says nothing about this code. Decoding still runs for real.
    await page.route("**/api/search", (route) =>
      route.fulfill({
        json: {
          query: "organisational culture employee wellbeing",
          paywalled: [],
          results: [
            {
              id: "https://openalex.org/W1",
              title: "Organisational culture and employee wellbeing",
              authors: ["A. Author"],
              year: 2024,
              journal: "Journal of Workplace Studies",
              doi: "10.1234/w1",
              sourceType: "journal",
              peerReview: "verified",
              openAccess: "open",
              version: "version-of-record",
              fullTextUrl: "https://example.org/w1.pdf",
              linkCheckedAt: "2026-12-11T00:00:00Z",
              method: null,
              isPreprint: false,
            },
          ],
        },
      })
    );
    await page.goto("/");

    await page.getByRole("button", { name: "Decode question" }).click();
    await expect(page.getByText("Question decoded")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("Command verbs")).toBeVisible();

    await page.getByRole("button", { name: "Find free peer-reviewed evidence" }).click();
    await expect(page.getByText("Verified evidence")).toBeVisible({ timeout: 20_000 });
  });
});

test.describe("Tool tabs", () => {
  test.beforeEach(async ({ page }) => skipWelcomeTour(page));

  test("every tab switches without a runtime error", async ({ page }) => {
    await page.goto("/");

    for (const label of ["Evidence my paragraph", "Verify a reference", "Check citations", "Find evidence"]) {
      await page.getByRole("button", { name: label, exact: true }).click();
      await expect(page.getByText("Something went wrong", { exact: false })).toHaveCount(0);
    }
  });
});

test.describe("Empty inputs", () => {
  test.beforeEach(async ({ page }) => skipWelcomeTour(page));

  // Regression for the 10 December 2026 site test: switching tabs copied the
  // grey hint text into the box as real text, so an untouched box searched
  // the words "Paste your own paragraph here.", and typing appended to them.
  test("paragraph and verify tabs start empty, with their actions disabled", async ({ page }) => {
    await page.goto("/");

    await page.getByRole("button", { name: "Evidence my paragraph", exact: true }).click();
    await expect(page.getByLabel("Your paragraph")).toHaveValue("");
    await expect(page.getByRole("button", { name: "Find evidence for this paragraph" })).toBeDisabled();
    await page.getByLabel("Your paragraph").fill("Psychological safety supports team learning.");
    await expect(page.getByRole("button", { name: "Find evidence for this paragraph" })).toBeEnabled();

    await page.getByRole("button", { name: "Verify a reference", exact: true }).click();
    await expect(page.getByLabel("Reference, DOI or title")).toHaveValue("");
    await expect(page.getByRole("button", { name: "Verify reference" })).toBeDisabled();
  });
});

test.describe("Manual citation entry", () => {
  test.beforeEach(async ({ page }) => skipWelcomeTour(page));

  test("opens the dialog with the book fields visible", async ({ page }) => {
    await page.goto("/");

    await page.getByRole("button", { name: "+ Cite a source manually" }).click();

    const dialog = page.getByRole("dialog", { name: "Cite a source" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Add source" })).toBeVisible();

    await dialog.getByRole("button", { name: "Cancel" }).first().click();
    await expect(dialog).toHaveCount(0);
  });
});

test.describe("Welcome tour", () => {
  // Deliberately does not seed the "seen" flag: this suite tests the
  // actual first-visit behaviour every real new student gets.

  test("shows once on first visit, and not again after it is dismissed", async ({ page }) => {
    await page.goto("/");

    const tour = page.getByRole("dialog", { name: "How ReferenceLib works" });
    await expect(tour).toBeVisible();
    await expect(tour.getByText("assignment question box already has a worked example", { exact: false })).toBeVisible();

    await tour.getByRole("button", { name: "Got it, let's start" }).click();
    await expect(tour).toHaveCount(0);

    // A returning visit in the same browser must not show it again.
    await page.reload();
    await expect(page.getByRole("dialog", { name: "How ReferenceLib works" })).toHaveCount(0);
  });

  test("can be reopened from the How this works link", async ({ page }) => {
    await skipWelcomeTour(page);
    await page.goto("/");

    await expect(page.getByRole("dialog", { name: "How ReferenceLib works" })).toHaveCount(0);

    await page.getByRole("button", { name: "How this works" }).click();
    await expect(page.getByRole("dialog", { name: "How ReferenceLib works" })).toBeVisible();
  });
});

async function addManualBookCitation(page: Page, title: string) {
  await page.getByRole("button", { name: "+ Cite a source manually" }).click();
  const dialog = page.getByRole("dialog", { name: "Cite a source" });
  // Each field's accessible name is its label text immediately followed by
  // its own "Where to find this: ..." guidance, with no separator, since
  // ManualCitationForm.tsx nests the guidance text inside the same <label>
  // as the input. A plain substring match on "Title" also matches the
  // Edition field, whose guidance mentions "the title page", so these are
  // anchored to the start of the name instead to pick out the right field.
  await dialog.getByLabel(/^Title/).fill(title);
  await dialog.getByLabel(/^Author\(s\) or organisation/).fill("Smith, J.");
  await dialog.getByLabel(/^Year of publication/).fill("2023");
  await dialog.getByLabel(/^Publisher/).fill("Kogan Page");
  await dialog.getByRole("button", { name: "Add source" }).click();
  await expect(dialog).toHaveCount(0);
}

test.describe("Project switcher", () => {
  // Added alongside the multi-project storage layer (task #78-83): a
  // student juggling more than one module or assignment now gets a
  // separate saved-reference list per project, switchable from a
  // dropdown in the references panel. This is the one flow a unit test
  // cannot cover on its own, since it depends on real React state and
  // real DOM re-rendering across a project switch, not just what ends up
  // in local storage.
  test.beforeEach(async ({ page }) => skipWelcomeTour(page));

  test("keeps different projects' saved references separate", async ({ page }) => {
    await page.goto("/");

    await addManualBookCitation(page, "Organisational Culture and Change");
    await expect(page.getByText("1 saved", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "+ New project" }).click();
    await page.getByPlaceholder("e.g. CIPD Level 7: Employee Wellbeing").fill("Second module");
    await page.getByRole("button", { name: "Create" }).click();

    // A freshly created project must start empty, and must not show the
    // first project's reference.
    await expect(page.getByText("0 saved", { exact: true })).toBeVisible();
    await expect(page.getByText("Organisational Culture and Change")).toHaveCount(0);

    await addManualBookCitation(page, "Reward Management in Practice");
    await expect(page.getByText("1 saved", { exact: true })).toBeVisible();

    // Switch back to the first (now second-most-recently-touched) project
    // in the list and confirm its own reference is back, and the second
    // project's reference is not visible here.
    await page.getByLabel("Switch project").selectOption({ index: 1 });
    await expect(page.getByText("Organisational Culture and Change")).toBeVisible();
    await expect(page.getByText("Reward Management in Practice")).toHaveCount(0);
    await expect(page.getByText("1 saved", { exact: true })).toBeVisible();
  });

  test("deleting a project falls back to a remaining one and hides the delete control", async ({ page }) => {
    // The "Delete this project" control only ever renders once a second
    // project exists (SavedReferencePanel.tsx), so a student can never
    // reach a zero-projects state through the UI. The pathological "this
    // was the last project" fallback itself is covered directly in
    // tests/storage/local-references.test.ts; this test covers the
    // reachable UI path only.
    page.on("dialog", (dialog) => dialog.accept());
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Delete this project" })).toHaveCount(0);

    await page.getByRole("button", { name: "+ New project" }).click();
    await page.getByPlaceholder("e.g. CIPD Level 7: Employee Wellbeing").fill("Temporary project");
    await page.getByRole("button", { name: "Create" }).click();
    await expect(page.getByRole("button", { name: "Delete this project" })).toBeVisible();

    await page.getByRole("button", { name: "Delete this project" }).click();
    // Deleting back down to one project removes the delete button again
    // (it only shows when there is more than one project to fall back
    // to), and the app must still show a working, usable project.
    await expect(page.getByRole("button", { name: "Delete this project" })).toHaveCount(0);
    await expect(page.getByLabel("Switch project")).toBeVisible();
  });
});

// AI reading tools and paywalled articles (10 December 2026). The search
// and AI routes are faked here so the test checks the screens without
// spending AI budget or depending on OpenAlex.
test.describe("AI reading tools", () => {
  test.beforeEach(async ({ page }) => skipWelcomeTour(page));

  const card = (id: string, title: string, free: boolean) => ({
    id: `https://openalex.org/${id}`,
    title,
    authors: ["Amy C. Edmondson"],
    year: 2024,
    journal: "Journal of Team Studies",
    doi: `10.1234/${id}`,
    sourceType: "journal",
    peerReview: "likely",
    openAccess: free ? "open" : "unknown",
    version: "version-of-record",
    fullTextUrl: free ? "https://example.org/free.pdf" : null,
    linkCheckedAt: "2026-12-10T00:00:00Z",
    method: null,
    isPreprint: false,
  });

  test("shows a reading card, the tutor, and a request route for a paywalled article", async ({ page }) => {
    await page.route("**/api/search", (route) =>
      route.fulfill({
        json: {
          query: "q",
          results: [card("W1", "Free article on team learning", true)],
          paywalled: [card("W2", "Paywalled article on team learning", false)],
        },
      })
    );
    await page.route("**/api/insights", (route) =>
      route.fulfill({
        json: {
          basis: "full-text",
          generatedAt: "2026-12-10T00:00:00Z",
          card: {
            researchQuestion: "Does safety help teams learn?",
            approach: "A survey.",
            context: { where: "UK", who: "40 teams", sector: "Health", when: "2023" },
            findings: ["Safety was linked to learning (PDF page 6)."],
            strength: "Moderate sample.",
            limitations: ["One country (PDF page 14)."],
            currency: "Recent.",
            whereToRead: "Method and Discussion.",
            questionsForYou: ["Does the UK health context fit your case?", "What would it not support?", "Who disagrees?"],
          },
        },
      })
    );
    await page.route("**/api/ask", (route) =>
      route.fulfill({ json: { basis: "full-text", reply: "They surveyed 40 teams. Does that sample match your case?" } })
    );

    await page.goto("/");
    await page.getByRole("button", { name: "Decode question" }).click();
    await expect(page.getByText("Question decoded")).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: "Find free peer-reviewed evidence" }).click();
    await expect(page.getByText("Free article on team learning")).toBeVisible({ timeout: 20_000 });

    await page.getByRole("button", { name: "AI reading card" }).first().click();
    await expect(page.getByText("Questions for you to answer")).toBeVisible();
    await expect(page.getByText("Does the UK health context fit your case?")).toBeVisible();

    await page.getByRole("button", { name: "Ask this article" }).first().click();
    await page.getByRole("button", { name: "What are the main findings?" }).click();
    await expect(page.getByText("Does that sample match your case?")).toBeVisible();

    await expect(page.getByText("Also relevant, but no free copy found")).toBeVisible();
    await expect(page.getByText("No free copy found", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Request a copy from the author" }).click();
    await expect(page.getByLabel("Request message")).toHaveValue(/Dear Amy C\. Edmondson,/);
  });
});

test.describe("Student guide", () => {
  test("is linked from the home page and covers every tool", async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem("referencelib:seen-intro", "1"));
    await page.goto("/");
    await page.getByRole("link", { name: "Full student guide" }).click();
    await expect(page.getByRole("heading", { name: "Student guide", level: 1 })).toBeVisible();
    for (const section of ["5. The AI reading card", "6. Ask this article", "7. Describe or argue?", "From describing to arguing"]) {
      await expect(page.getByRole("heading", { name: section })).toBeVisible();
    }
  });
});
