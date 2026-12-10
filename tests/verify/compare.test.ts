import { describe, it, expect } from "vitest";
import { assessCandidate, assessDoiResult, assessTitleSearch, guessTitle } from "@/lib/verify/compare";
import { CrossrefVerification } from "@/lib/types";

// Candidates are real Crossref query.bibliographic responses (rows=5),
// captured on 10 December 2026 for the site test.

const EDMONDSON: CrossrefVerification = {
  found: true,
  title: "Psychological Safety and Learning Behavior in Work Teams",
  journal: "Administrative Science Quarterly",
  year: 1999,
  doi: "10.2307/2666999",
  authors: ["Edmondson"],
};

describe("guessTitle", () => {
  it("reads a quoted Harvard article title", () => {
    expect(guessTitle("Kahn, W.A. (1990) 'Psychological conditions of work', AMJ, 33(4).")).toBe(
      "Psychological conditions of work"
    );
  });
  it("reads an APA title after the year", () => {
    expect(guessTitle("Edmondson, A. (1999). Psychological safety in teams. ASQ, 44(2), 350.")).toBe(
      "Psychological safety in teams"
    );
  });
});

describe("assessTitleSearch", () => {
  it("regression: flags a fabricated reference as not found", () => {
    const candidates: CrossrefVerification[] = [{"found": true, "title": "Working with Adaption‐Innovation in Leadership Practice: What Works and What's Missing?", "year": 2023, "authors": ["Sheffield"]}, {"found": true, "title": "STRATEGIES, ORGANIZATIONAL COMMITMENT AND LEADERSHIP STYLES IN SMEs", "year": 2021, "authors": ["Bucharest University of Economic Studies, Bucharest, Romania", "RUSU"]}, {"found": true, "title": "An examination of authentic leadership as an individual and social factor of resilience", "year": 2021, "authors": ["Gaddy", "Gonzalez"]}, {"found": true, "title": "Foreign Dancers in English Space", "year": 2021, "authors": ["Flieger Samuelian"]}, {"found": true, "title": "Gulf of Mexico Coastal County Resilience to Natural Hazards", "year": 2021, "authors": ["Summers", "Harwell", "Lamper", "McMillon", "Buck", "Smith"]}];
    const { best, assessment } = assessTitleSearch("Smithfield, J. and Okoro, L. (2021) 'Hybrid working and quantum leadership resilience in Gulf SMEs', Journal of Imaginary HR Studies, 12(3), pp. 45-67.", candidates);
    expect(best).toBeNull();
    expect(assessment.verdict).toBe("no-match");
  });

  it("flags a plausible-sounding invented journal article as not found", () => {
    const candidates: CrossrefVerification[] = [{"found": true, "title": "Psychological Capital as a Mediating Mechanism Between Organizational Citizenship Behavior and Employee Engagement Among Healthcare Sector Employees", "year": 2026, "authors": []}, {"found": true, "title": "Introducing a Multi-Agent System Approach to Psychological Safety in Diverse Teams: An Organizational Behavior Perspective", "year": 2025, "authors": ["Song"]}, {"found": true, "title": "Employee Engagement and Organizational Behavior Management", "year": 2013, "authors": []}, {"found": true, "title": "Organizational Citizenship Behavior and Employee Engagement", "year": 2023, "authors": ["Nabiyeva"]}];
    expect(assessTitleSearch("Johnson, R. (2019) 'Employee engagement and psychological safety in remote teams', Journal of Organizational Behavior, 40(5), pp. 512-530.", candidates).assessment.verdict).toBe("no-match");
  });

  it("regression: finds the right paper and reports the wrong year", () => {
    const candidates: CrossrefVerification[] = [{"found": true, "title": "Psychological Safety and Learning Behavior in Work Teams", "year": 1999, "authors": ["Edmondson"]}, {"found": true, "title": "Managing the Risk of Learning: Psychological Safety in Work Teams", "year": 2003, "authors": ["Edmondson"]}, {"found": true, "title": "Disrupted Routines: Team Learning and New Technology Implementation in Hospitals", "year": 2001, "authors": ["Edmondson", "Bohmer", "Pisano"]}, {"found": true, "title": "Team Psychological Safety and Learning Behavior Survey", "year": 1999, "authors": ["Edmondson"]}, {"found": true, "title": "Book Reviews", "year": 2000, "authors": ["Edmondson"]}];
    const { best, assessment } = assessTitleSearch("Edmondson, A. (2001) 'Psychological safety and learning behavior in work teams', Administrative Science Quarterly, 44(2), pp. 350-383.", candidates);
    expect(best).toBe(0);
    expect(assessment.verdict).toBe("match-with-differences");
    expect(assessment.differences).toEqual([{ field: "year", pasted: "2001", record: "1999" }]);
  });

  it("confirms a correct reference whose title Crossref stores in capitals", () => {
    const candidates: CrossrefVerification[] = [{"found": true, "title": "PSYCHOLOGICAL CONDITIONS OF PERSONAL ENGAGEMENT AND DISENGAGEMENT AT WORK.", "year": 1990, "authors": ["Kahn"]}, {"found": true, "title": "Engagement and Disengagement at Work: What’s New", "year": 2017, "authors": ["Imperatori"]}, {"found": true, "title": "Personal Engagement (at Work) Model", "year": 2013, "authors": []}, {"found": true, "title": "Navigating Mental Illness at Work Using Disengagement and Engagement Pathways", "year": 2025, "authors": ["Rosado-Solomon", "Thatcher", "Strizver"]}, {"found": true, "title": "Is work engagement always good? A look at negative personal outcomes", "year": 2017, "authors": ["Sharma"]}];
    expect(assessTitleSearch("Kahn, W.A. (1990) 'Psychological conditions of personal engagement and disengagement at work', Academy of Management Journal, 33(4), pp. 692-724.", candidates).assessment.verdict).toBe("match");
  });

  it("does not claim a CIPD report matches an unrelated record", () => {
    const candidates: CrossrefVerification[] = [{"found": true, "title": "Beatson, Mark, (born 27 Sept. 1963), Chief Economist, Chartered Institute of Personnel and Development, since 2012", "year": 2010, "authors": []}, {"found": true, "title": "Peter Cheese, CEO of the Chartered Institute of Personnel and Development", "year": 2014, "authors": ["Goate"]}, {"found": true, "title": "Human Resource Management in Context: Strategy, Insights and Solutions, 3 edition, By David Farnham, London: Chartered Institute of Personnel and Development, 2010, 506 pp., ISBN: 978-18439-8259-3.", "year": 2012, "authors": ["Sparrow"]}, {"found": true, "title": "Rider, Gill, (born 24 Oct. 1954), non-executive Director: Charles Taylor plc, since 2012; Pennon plc, since 2012; Invertek plc, since 2015; President, Chartered Institute of Personnel and Development, 2010–15", "year": 2008, "authors": []}];
    expect(assessTitleSearch("CIPD (2023) Health and wellbeing at work. London: Chartered Institute of Personnel and Development.", candidates).assessment.verdict).toBe("no-match");
  });
});

describe("assessCandidate", () => {
  it("reports a different first author", () => {
    const a = assessCandidate("Smith, J. (1999) 'Psychological safety and learning behavior in work teams', ASQ.", EDMONDSON);
    expect(a.verdict).toBe("match-with-differences");
    expect(a.differences).toEqual([{ field: "first author", pasted: "Smith", record: "Edmondson" }]);
  });
});

describe("assessDoiResult", () => {
  it("confirms a bare DOI", () => {
    expect(assessDoiResult("10.2307/2666999", EDMONDSON).verdict).toBe("match");
  });
  it("catches a real DOI attached to the wrong work", () => {
    const a = assessDoiResult(
      "Kahn, W.A. (1990) 'Psychological conditions of personal engagement and disengagement at work', Academy of Management Journal. https://doi.org/10.2307/2666999",
      EDMONDSON
    );
    expect(a.verdict).toBe("doi-mismatch");
  });
  it("checks the other details of a full reference around a DOI", () => {
    const a = assessDoiResult(
      "Edmondson, A. (2001) 'Psychological safety and learning behavior in work teams', ASQ. doi:10.2307/2666999",
      EDMONDSON
    );
    expect(a.differences).toEqual([{ field: "year", pasted: "2001", record: "1999" }]);
  });
});
