// "Suggest me a university" — a short questionnaire that matches the student with
// universities offering their course within budget (src/features/suggest).
// Also reachable as /suggest-me-a-university (redirect in config/legacyRoutes.js).
import SuggestWizard from "@/features/suggest/SuggestWizard.jsx";

export default function Page() {
  return <SuggestWizard />;
}
