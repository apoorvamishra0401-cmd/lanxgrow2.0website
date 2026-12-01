// Isolated review-only policy core. Not wired to a live tag. The caller must supply
// trusted classification and consent, disable automatic collection until permitted,
// and provide lifecycle deduplication and a separately verified server purchase adapter.
export const EVENTS = Object.freeze([
  "page_view",
  "cta_click",
  "onboarding_started",
  "onboarding_completed",
  "quick_interview_started",
  "quick_interview_completed",
  "signup_started",
  "sign_up",
  "login",
  "assessment_started",
  "assessment_completed",
  "report_viewed",
  "practice_started",
  "practice_completed",
  "retest_completed",
  "begin_checkout",
  "purchase",
  "referral_shared",
  "feedback_submitted"
]);
export function route(input){
  if(input?.consent!=="granted") return null;
  if(!["production","qa","staging","development"].includes(input.environment)) return null;
  if(!["internal","external","unknown"].includes(input.classification)) return null;
  return input.environment!=="production"||input.classification==="internal"?"G-SGNX29K4Y5":"G-NFML2FJK50";
}
export function buildEvent(input,name,context){
  const destination=route(input);
  if(!destination||!EVENTS.includes(name)||name==="purchase") return null;
  const stages=["acquisition","onboarding","assessment","practice","checkout","retention"];
  const contexts=["website","app","interview","assessment","practice","report","checkout","account"];
  if(!stages.includes(context?.stage)||!contexts.includes(context?.surface)) return null;
  return {destination,name,params:{traffic_classification:input.classification,environment:input.environment,funnel_stage:context.stage,event_context:context.surface}};
}

