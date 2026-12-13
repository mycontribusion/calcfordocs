import React, { useEffect } from "react";
import { useCalc, ResetButton, FormulaBox } from "./CalcFields";

const INITIAL_STATE = {
  lmp: "",
  edd: "",
  egaWeeks: "",
  egaDays: "",
};

/**
 * Expected symphysis–fundal height (SFH) for a given gestational age.
 *
 * SFH in cm (upper border of symphysis pubis to uterine fundus) approximately
 * equals GA in weeks (±2 cm), but only between 20–36 weeks. Before 20 weeks
 * the fundal landmark is used instead, interpolated in fingerbreadths
 * between the 12-, 16- and 20-week landmarks for in-between weeks (e.g.
 * ~1 fingerbreadth above symphysis pubis at 13 weeks); after 36 weeks
 * fundal height plateaus (≈34–38 cm) and may fall with engagement/lightening,
 * so it is unreliable for dating. Returns null for invalid/negative GA.
 */
function getExpectedSFH(egaWeeks, egaDays) {
  const weeks = Number.parseInt(egaWeeks, 10);
  const days = Number.parseInt(egaDays, 10) || 0;
  if (Number.isNaN(weeks) || weeks < 0) return null;

  if (weeks >= 20 && weeks <= 36) {
    return {
      label: "Expected SFH",
      value: `${weeks - 2}–${weeks + 2} cm (≈${weeks} cm at ${weeks}w${days}d ±2 cm)${weeks === 20 ? " — fundus at umbilicus" : ""}`,
    };
  }
  if (weeks > 36) {
    return {
      label: "Expected SFH",
      value: "Not applicable after 36 weeks",
    };
  }
  if (weeks >= 17) {
    return {
      label: "Expected fundal level",
      value: weeks === 19
        ? "Approx. 1 fingerbreadth below umbilicus, rising toward umbilicus at 20 weeks"
        : weeks === 18
          ? "Approx. 2 fingerbreadths below umbilicus, rising toward umbilicus at 20 weeks"
          : "Approx. 2–3 fingerbreadths below umbilicus, rising toward umbilicus at 20 weeks",
    };
  }
  if (weeks === 16) {
    return {
      label: "Expected fundal level",
      value: "Midway between symphysis pubis and umbilicus",
    };
  }
  if (weeks >= 13) {
    return {
      label: "Expected fundal level",
      value: weeks === 13
        ? "Approx. 1 fingerbreadth above symphysis pubis, rising toward midway at 16 weeks"
        : "Approx. 2 fingerbreadths above symphysis pubis, rising toward midway at 16 weeks",
    };
  }
  if (weeks === 12) {
    return {
      label: "Expected fundal level",
      value: "Just above symphysis pubis",
    };
  }
  return {
    label: "Expected fundal level",
    value: "In pelvis — not yet palpable abdominally",
  };
}

export default function PregnancyCalculator() {
  const { values, updateFields, reset } = useCalc(INITIAL_STATE);
  const today = new Date();

  useEffect(() => {
    // This effect handles the cross-field calculations
    // We avoid circular updates by checking if values actually changed
  }, []);

  const handleLMPChange = (e) => {
    const val = e.target.value;
    if (!val) { reset(); return; }
    const lmpDate = new Date(val);
    const eddDate = new Date(lmpDate); eddDate.setDate(eddDate.getDate() + 280);
    const diffDays = Math.floor((today - lmpDate) / (1000 * 60 * 60 * 24));
    updateFields({ lmp: val, edd: eddDate.toISOString().split("T")[0], egaWeeks: Math.floor(diffDays / 7), egaDays: diffDays % 7 });
  };

  const handleEDDChange = (e) => {
    const val = e.target.value;
    if (!val) { reset(); return; }
    const eddDate = new Date(val);
    const lmpDate = new Date(eddDate); lmpDate.setDate(lmpDate.getDate() - 280);
    const diffDays = Math.floor((today - lmpDate) / (1000 * 60 * 60 * 24));
    updateFields({ edd: val, lmp: lmpDate.toISOString().split("T")[0], egaWeeks: Math.floor(diffDays / 7), egaDays: diffDays % 7 });
  };

  const handleEGAChange = (w, d) => {
    const totalDays = Number(w || 0) * 7 + Number(d || 0);
    const lmpDate = new Date(today); lmpDate.setDate(lmpDate.getDate() - totalDays);
    const eddDate = new Date(lmpDate); eddDate.setDate(eddDate.getDate() + 280);
    updateFields({ egaWeeks: w, egaDays: d, lmp: lmpDate.toISOString().split("T")[0], edd: eddDate.toISOString().split("T")[0] });
  };

  const egaWeeksNum = Number.parseInt(values.egaWeeks, 10);
  const expectedSFH = getExpectedSFH(values.egaWeeks, values.egaDays);

  return (
    <div className="calc-container">
      <FormulaBox title="Pregnancy Dating & Assessment – Quick Notes">
        <p style={{ margin: "0 0 4px 0", fontWeight: 600 }}>Terminology</p>
        <ul style={{ margin: "0 0 6px", paddingLeft: 18, fontSize: '0.75rem' }}>
          <li><strong>LMP:</strong> First day of the last menstrual period.</li>
          <li><strong>EDD/EDC:</strong> Estimated date of delivery.</li>
          <li><strong>EGA/GA:</strong> Gestational age, expressed in weeks + days.</li>
          <li><strong>Embryonic age:</strong> Approximately EGA − 2 weeks.</li>
        </ul>
        <p style={{ margin: "0 0 4px 0", fontWeight: 600 }}>Naegele&apos;s Rule</p>
        <ul style={{ margin: "0 0 6px", paddingLeft: 18, fontSize: '0.75rem' }}>
          <li>EDD = LMP + 280 days (40 weeks).</li>
          <li>Calendar shortcuts: January–February LMP: +9 months + 7 days; March–December LMP: +1 year − 3 months + 7 days.</li>
          <li>Assumes a 28-day cycle with ovulation around day 14.</li>
        </ul>
        <p style={{ margin: "0 0 4px 0", fontWeight: 600 }}>EGA from LMP</p>
        <ul style={{ margin: "0 0 6px", paddingLeft: 18, fontSize: '0.75rem' }}>
          <li>Exact: Today − LMP, converted into weeks and days.</li>
          <li>Quick estimate: 1 month ≈ 4 weeks; 3 months ≈ 13 weeks. Add remaining days to the estimated weeks.</li>
        </ul>
        <p style={{ margin: "0 0 4px 0", fontWeight: 600 }}>Dating from Other Inputs</p>
        <ul style={{ margin: "0 0 6px", paddingLeft: 18, fontSize: '0.75rem' }}>
          <li>From EDD: LMP = EDD − 280 days.</li>
          <li>From EGA: LMP = Today − (weeks × 7 + days); EDD = LMP + 280 days.</li>
        </ul>
        <p style={{ margin: "0 0 4px 0", fontWeight: 600 }}>Trimester Classification</p>
        <ul style={{ margin: "0 0 6px", paddingLeft: 18, fontSize: '0.75rem' }}>
          <li>First: 0w0d–12w6d.</li>
          <li>Second: 13w0d–27w6d.</li>
          <li>Third: ≥28w0d.</li>
        </ul>
        <p style={{ margin: "0 0 4px 0", fontWeight: 600 }}>LMP vs Ultrasound Dating (ACOG)</p>
        <ul style={{ margin: "0 0 6px", paddingLeft: 18, fontSize: '0.75rem' }}>
          <li>Use ultrasound dating instead of LMP when the discrepancy exceeds: ≤8w6d: 5 days; 9w0d–13w6d: 7 days; 14w0d–15w6d: 7 days; 16w0d–21w6d: 10 days; 22w0d–27w6d: 14 days; ≥28w0d: 21 days.</li>
          <li>First-trimester CRL is the most accurate ultrasound dating method.</li>
        </ul>
        <p style={{ margin: "0 0 4px 0", fontWeight: 600 }}>Symphysis–Fundal Height (SFH)</p>
        <ul style={{ margin: "0 0 6px", paddingLeft: 18, fontSize: '0.75rem' }}>
          <li>Applicable from 20–36 weeks.</li>
          <li>Measure from the upper border of the symphysis pubis to the uterine fundus.</li>
          <li>SFH in cm approximately corresponds to GA in weeks (±2 cm) — the result panel shows this expected range at 20–36 weeks (e.g. 24 weeks: 22–26 cm).</li>
          <li>Before 20 weeks the result panel shows the fundal landmark instead of a cm range; after 36 weeks SFH plateaus (≈34–38 cm) and may fall with engagement, so no range is shown.</li>
          <li>Fundal landmarks: 12 weeks – just above symphysis pubis; 16 weeks – midway to umbilicus; 20 weeks – at umbilicus.</li>
          <li>Finger-breadth estimation: Between landmarks, the fundal level can be interpolated in fingerbreadths — above the symphysis pubis at 12–16 weeks (e.g. ~1 fingerbreadth above symphysis at 13 weeks, ~2 at 14–15 weeks) and below the umbilicus at 16–20 weeks (e.g. ~2–3 fingerbreadths below umbilicus at 17 weeks, ~1 at 19 weeks). Approximate only — varies with examiner finger width, bladder filling and habitus; not for precise dating.</li>
        </ul>
        <p style={{ margin: "0 0 4px 0", fontWeight: 600 }}>Other Adjustments</p>
        <ul style={{ margin: "0 0 6px", paddingLeft: 18, fontSize: '0.75rem' }}>
          <li>Cycle length: Adjust EDD by (cycle length − 28) days.</li>
        </ul>
        <p style={{ margin: 0, fontSize: '0.75rem' }}><strong>Note:</strong> The calculator uses exact date arithmetic (+280 days); calendar shortcuts and month-based EGA estimates are approximate. SFH is a screening tool, not a substitute for accurate dating or ultrasound assessment.</p>
      </FormulaBox>

      <div className="calc-box"><label className="calc-label">LMP:</label><input type="date" value={values.lmp} onChange={handleLMPChange} className="calc-input" /></div>
      <div className="calc-box"><label className="calc-label">EDD:</label><input type="date" value={values.edd} onChange={handleEDDChange} className="calc-input" /></div>
      <div className="calc-box">
        <label className="calc-label">EGA:</label>
        <div style={{ display: "flex", gap: "8px" }}>
          <input type="number" placeholder="weeks" value={values.egaWeeks} onChange={(e) => handleEGAChange(e.target.value, values.egaDays)} className="calc-input" style={{ flex: 1 }} />
          <input type="number" placeholder="days" value={values.egaDays} onChange={(e) => handleEGAChange(values.egaWeeks, e.target.value)} className="calc-input" style={{ flex: 1 }} />
        </div>
      </div>
      <ResetButton onClick={reset} />
      {values.egaWeeks !== "" && !Number.isNaN(egaWeeksNum) && (
        <div className="calc-result" style={{ marginTop: 16 }}>
          <p>Trimester: {egaWeeksNum < 13 ? "First" : egaWeeksNum < 28 ? "Second" : "Third"}</p>
          {expectedSFH && (
            <p><strong>{expectedSFH.label}:</strong> {expectedSFH.value}</p>
          )}
        </div>
      )}
    </div>
  );
}
