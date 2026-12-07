// Permanent redirects from the CS1 URLs to the new course structure.
// Used by next.config.ts and checked by tests/unit/redirects.test.ts.
// In-page anchors such as /cpp#part-5 can't be redirected here (browsers never
// send the hash to the server); LegacyHashRedirect handles those on the course page.

type Redirect = { source: string; destination: string; permanent: true };

const r = (source: string, destination: string): Redirect => ({ source, destination, permanent: true });

export const legacyRedirects: Redirect[] = [
  r("/cpp", "/courses/cpp"),
  r("/cpp/exam", "/courses/cpp/practice/exam"),
  r("/cpp/passco", "/courses/cpp/practice/passco"),
  r("/cpp/code-lab", "/courses/cpp/practice/code-lab"),

  r("/networking", "/courses/networking"),
  r("/networking/quiz", "/courses/networking/practice/quiz"),
  r("/networking/practice-bank", "/courses/networking/practice/practice-bank"),
  r("/networking/group-assignment", "/courses/networking/practice/group-assignment"),

  r("/econs", "/courses/econs"),
  r("/econs/exam", "/courses/econs/practice/exam"),
  r("/econs/passco", "/courses/econs/practice/passco"),
  r("/econs/lab", "/courses/econs/practice/lab"),
  r("/econs/lab/:sim(business-cycle|growth|output-gap)", "/courses/econs/practice/lab/:sim"),

  r("/discrete-maths", "/courses/discrete-maths"),
  r("/discrete-maths/quiz", "/courses/discrete-maths/practice/quiz"),
  r("/discrete-maths/passco", "/courses/discrete-maths/practice/passco"),

  r("/statistics", "/courses/statistics"),
  r("/statistics/exam", "/courses/statistics/practice/exam"),

  r("/comm-skills", "/courses/comm-skills"),
];
