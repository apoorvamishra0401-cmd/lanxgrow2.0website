import assert from 'node:assert/strict';
import { test } from 'node:test';
import { evaluatePlacementAttempt, validatePlacementScorecard } from '../supabase/functions/_shared/placement-scorecard.ts';

const evidence = [{ id:'q1', prompt:'What did you do?', transcript:'I um fixed the API. 😀', wpm:185, fillers:4, eyeContactDrops:[{start:12,end:16}] }];
const answer = {
  question_id:'q1', question_prompt:evidence[0].prompt, user_original_transcript:evidence[0].transcript,
  error_annotations:[{start:2,end:4,issue_type:'filler',note:'Remove hesitation'}],
  hired_candidate_rewrite:'I fixed the API. 😀', key_fix_rule:'Lead with the action you personally took.',
};
const card = {placement_readiness_score:75, readiness_band:'Borderline', delivery_flags:[], question_rewrites:[answer]};

test('evaluator sends structured contract and derives exact score bands', async () => {
  for (const [score, band] of [[0,'High Risk'],[59,'High Risk'],[60,'Borderline'],[74,'Borderline'],[75,'Hiring Ready'],[100,'Hiring Ready']]) {
    const result = await evaluatePlacementAttempt(evidence, async request => {
      assert.equal(request.schema.additionalProperties,false);
      assert.match(request.system,/no facts/i);
      return {...card,placement_readiness_score:score};
    });
    assert.equal(result.scorecard.readiness_band,band);
    assert.equal(result.scorecard.question_rewrites[0].user_original_transcript,evidence[0].transcript);
  }
  assert.deepEqual(await evaluatePlacementAttempt([], () => assert.fail('model should not run')), {status:'insufficient_evidence'});
});
test('rejects malformed fields, transcript changes, surrogate splits and unsupported telemetry', () => {
  const badSpan = {...answer,error_annotations:[{start:20,end:21,issue_type:'grammar',note:'bad'}]};
  for (const invalid of [
    {...card, extra:true},
    {...card, placement_readiness_score:101},
    {...card, question_rewrites:[{...answer,user_original_transcript:'Edited'}]},
    {...card, question_rewrites:[badSpan]},
    {...card, delivery_flags:[{question_id:'q1',flag_type:'pace',metric_or_timestamp:'300 WPM',actionable_fix:'Pause between sentences.'}]},
  ]) assert.throws(() => validatePlacementScorecard(invalid,evidence));
});
test('retains supported telemetry and withholds unverified rewrites', () => {
  const flags = [
    {question_id:'q1', flag_type:'pace', metric_or_timestamp:'185 WPM', actionable_fix:'Pause after your main point.'},
    {question_id:'q1', flag_type:'fillers', metric_or_timestamp:'4 fillers', actionable_fix:'Use a short silent pause.'},
    {question_id:'q1', flag_type:'eye_contact', metric_or_timestamp:'12s–16s', actionable_fix:'Look at the camera after reading the prompt.'},
  ];
  assert.deepEqual(validatePlacementScorecard({...card,delivery_flags:flags},evidence).delivery_flags,flags);
  assert.equal(validatePlacementScorecard(card,evidence).question_rewrites[0].hired_candidate_rewrite,answer.hired_candidate_rewrite);
  assert.equal(validatePlacementScorecard({...card,question_rewrites:[{...answer,hired_candidate_rewrite:'I fixed the API at Infosys.'}]},evidence).question_rewrites[0].hired_candidate_rewrite,null);
});

test('missing telemetry permits a scorecard without flags and rejects inferred observations', () => {
  const [{ id, prompt, transcript }] = evidence;
  const noTelemetry = [{ id, prompt, transcript }];
  assert.deepEqual(validatePlacementScorecard(card, noTelemetry).delivery_flags, []);
  const attempted = [
    ['pace', '185 WPM'], ['fillers', '4 fillers'], ['eye_contact', '12s–16s'],
  ];
  for (const [flag_type, metric_or_timestamp] of attempted) {
    assert.throws(() => validatePlacementScorecard({
      ...card, delivery_flags: [{question_id:id, flag_type, metric_or_timestamp, actionable_fix:'Try a pause.'}],
    }, noTelemetry), /lacks matching telemetry/);
  }
});

test('rewrite guard preserves negation, uncertainty, ownership and quantities', () => {
  const transcript = 'We um did not lead the migration. I think our team tested 12 records.';
  const source = [{ id:'q1', prompt:answer.question_prompt, transcript }];
  const run = rewrite => validatePlacementScorecard({ ...card, question_rewrites:[{
    ...answer, user_original_transcript:transcript,
    error_annotations:[{start:3,end:5,issue_type:'filler',note:'Remove hesitation.'}],
    hired_candidate_rewrite:rewrite,
  }]}, source).question_rewrites[0];
  const cleaned = 'We did not lead the migration. I think our team tested 12 records.';
  assert.equal(run(cleaned).hired_candidate_rewrite, cleaned);
  assert.equal(run(cleaned).user_original_transcript, transcript);
  for (const altered of [
    cleaned.replace('not ', ''), cleaned.replace('I think ', ''),
    cleaned.replace('our team tested', 'I tested'), cleaned.replace('12', '120'),
  ]) assert.equal(run(altered).hired_candidate_rewrite, null);
});

test('limits flags to three and requires consistent question order', () => {
  const extra = {...evidence[0], id:'q2'};
  const second = {...answer, question_id:'q2'};
  assert.throws(() => validatePlacementScorecard({
    ...card, question_rewrites:[second,answer],
  }, [...evidence,extra]), /source evidence mismatch/);
  const flag = {question_id:'q1',flag_type:'pace', metric_or_timestamp:'185 WPM', actionable_fix:'Pause after the first point.'};
  assert.throws(() => validatePlacementScorecard({...card,delivery_flags:Array(4).fill(flag)},evidence), /schema/);
});
