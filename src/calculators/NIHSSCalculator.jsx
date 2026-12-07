import { useCalc } from "./CalcFields";

const INITIAL_STATE = {
  loc: 0,
  locQuestions: 0,
  locCommands: 0,
  gaze: 0,
  visual: 0,
  facial: 0,
  motorArmL: 0,
  motorArmR: 0,
  motorLegL: 0,
  motorLegR: 0,
  ataxia: 0,
  sensory: 0,
  language: 0,
  dysarthria: 0,
  neglect: 0,
};

export default function NIHSSCalculator() {
  const { values, updateField: setField, reset } = useCalc(INITIAL_STATE);

  const total =
    values.loc + values.locQuestions + values.locCommands + values.gaze +
    values.visual + values.facial + values.motorArmL + values.motorArmR +
    values.motorLegL + values.motorLegR + values.ataxia + values.sensory +
    values.language + values.dysarthria + values.neglect;

  let interpretation = "";
  if (total === 0) interpretation = "No stroke symptoms (NIHSS 0)";
  else if (total <= 4) interpretation = "Minor stroke (NIHSS 1–4)";
  else if (total <= 15) interpretation = "Moderate stroke (NIHSS 5–15)";
  else if (total <= 20) interpretation = "Moderate-to-severe stroke (NIHSS 16–20)";
  else interpretation = "Severe stroke (NIHSS 21–42)";

  const sel = (key, label, opts) => (
    <div className="calc-box" key={key}>
      <label className="calc-label">{label}</label>
      <select value={values[key]} onChange={(e) => setField(key, parseInt(e.target.value))} className="calc-select">
        {opts.map(([v, t]) => <option key={v} value={v}>{v} - {t}</option>)}
      </select>
    </div>
  );

  return (
    <div className="calc-container">
      {sel("loc", "1a. Level of Consciousness", [[0,"Alert; keenly responsive"],[1,"Not alert; arousable by minor stimulation"],[2,"Not alert; requires repeated or strong stimulation"],[3,"Reflex responses only, or totally unresponsive, flaccid and areflexic"]])}
      {sel("locQuestions", "1b. LOC Questions (month, age)", [[0,"Answers both correctly"],[1,"Answers one correctly"],[2,"Answers neither"]])}
      {sel("locCommands", "1c. LOC Commands (open/close eyes, grip/release hand)", [[0,"Performs both correctly"],[1,"Performs one correctly"],[2,"Performs neither"]])}
      {sel("gaze", "2. Best Gaze", [[0,"Normal"],[1,"Partial gaze palsy"],[2,"Forced deviation or total gaze paresis"]])}
      {sel("visual", "3. Visual Fields", [[0,"No visual loss"],[1,"Partial hemianopia"],[2,"Complete hemianopia"],[3,"Bilateral hemianopia (including cortical blindness)"]])}
      {sel("facial", "4. Facial Palsy", [[0,"Normal"],[1,"Minor paralysis (flattened nasolabial fold, asymmetry on smiling)"],[2,"Partial paralysis (total or near-total lower face)"],[3,"Complete paralysis (absence of facial movement)"]])}
      {sel("motorArmL", "5a. Motor Arm - Left (10 sec)", [[0,"No drift"],[1,"Drifts before 10 sec; does not hit bed or support"],[2,"Cannot maintain position; drifts to bed with some effort against gravity"],[3,"No effort against gravity; falls immediately"],[4,"No movement"]])}
      {sel("motorArmR", "5b. Motor Arm - Right (10 sec)", [[0,"No drift"],[1,"Drifts before 10 sec; does not hit bed or support"],[2,"Cannot maintain position; drifts to bed with some effort against gravity"],[3,"No effort against gravity; falls immediately"],[4,"No movement"]])}
      {sel("motorLegL", "6a. Motor Leg - Left (5 sec)", [[0,"No drift"],[1,"Drift before 5 sec; does not hit bed"],[2,"Falls to bed by 5 sec; some effort against gravity"],[3,"No effort against gravity; falls to bed immediately"],[4,"No movement"]])}
      {sel("motorLegR", "6b. Motor Leg - Right (5 sec)", [[0,"No drift"],[1,"Drift before 5 sec; does not hit bed"],[2,"Falls to bed by 5 sec; some effort against gravity"],[3,"No effort against gravity; falls to bed immediately"],[4,"No movement"]])}
      {sel("ataxia", "7. Limb Ataxia (not scored if due to weakness)", [[0,"Absent"],[1,"Present in one limb"],[2,"Present in two limbs"]])}
      {sel("sensory", "8. Sensory", [[0,"Normal"],[1,"Mild-to-moderate sensory loss"],[2,"Severe-to-total sensory loss"]])}
      {sel("language", "9. Best Language", [[0,"No aphasia"],[1,"Mild-to-moderate aphasia"],[2,"Severe aphasia"],[3,"Mute/global aphasia"]])}
      {sel("dysarthria", "10. Dysarthria", [[0,"Normal"],[1,"Mild-to-moderate dysarthria"],[2,"Severe dysarthria (unintelligible or worse)"]])}
      {sel("neglect", "11. Extinction/Inattention", [[0,"No neglect"],[1,"Inattention or extinction in one modality"],[2,"Profound neglect (more than one modality)"]])}

      <div className="calc-result">
        Total NIHSS: {total} → {interpretation}
      </div>
      <p style={{ fontSize: "0.85rem", color: "#6b7280", marginTop: "0.5rem", fontStyle: "italic" }}>
        A score of 0 does not exclude stroke. Interpret NIHSS alongside clinical assessment.
      </p>

      <button onClick={reset} className="calc-btn-reset">
        Reset Calculator
      </button>
    </div>
  );
}
