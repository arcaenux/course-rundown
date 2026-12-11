// Total number of practice questions across every bank. Server-only: imported by
// the home page (a Server Component), so none of these banks ship to the browser.
import "server-only";
import { examBank } from "./examBank";
import { passcoBank } from "./passcoBank";
import { mcqBank } from "./mcqBank";
import { codeCompletionBank } from "./cpp/codeCompletionBank";
import { networkingQuizBank } from "./networking/quizBank";
import { csm152PracticeBank } from "./networking/practiceBank";
import { networkingMcqBank } from "./networking/mcqBank";
import { midsemBank } from "./networking/midsemBank";
import { econsExamBank } from "./econs/examBank";
import { econsPasscoBank } from "./econs/passcoBank";
import { econsMcqBank } from "./econs/mcqBank";
import { discreteMathsQuizBank } from "./discreteMaths/quizBank";
import { discreteMathsPasscoBank } from "./discreteMaths/passcoBank";
import { discreteMathsMcqBank } from "./discreteMaths/mcqBank";
import { statisticsExamBank } from "./statistics/examBank";
import { statisticsMcqBank } from "./statistics/mcqBank";
import { commSkillsPastQuestions } from "./commSkills/pastQuestions";
import { commSkillsConceptQuestions } from "./commSkills/conceptBank";
import { electronicsPastPaper } from "./electronics/pastPaper";
import { electronicsMidsemQuestions } from "./electronics/midsemQuestions";
import { javaPastPaper } from "./java/pastPaper";
import { databaseMidsemQuestions } from "./database/midsemQuestions";
import { linuxPastPaper } from "./linux/pastPaper";
import { DRILLS as linuxDrills } from "./linux/drills";
import { DB_DRILLS } from "./database/practiceRoom";

export const totalQuestionCount = [
  examBank,
  passcoBank,
  mcqBank,
  codeCompletionBank,
  networkingQuizBank,
  csm152PracticeBank,
  networkingMcqBank,
  midsemBank,
  econsExamBank,
  econsPasscoBank,
  econsMcqBank,
  discreteMathsQuizBank,
  discreteMathsPasscoBank,
  discreteMathsMcqBank,
  statisticsExamBank,
  statisticsMcqBank,
  commSkillsPastQuestions,
  commSkillsConceptQuestions,
  electronicsPastPaper,
  electronicsMidsemQuestions,
  javaPastPaper,
  databaseMidsemQuestions,
  linuxPastPaper,
  linuxDrills,
  // The midsem questions are already counted above.
  DB_DRILLS.filter((d) => d.topic !== "midsem"),
].reduce((sum, bank) => sum + bank.length, 0);
