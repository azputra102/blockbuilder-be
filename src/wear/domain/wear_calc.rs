//! Pure wear life calculation — no I/O.
//!
//! Bands / urgency mirror Panel Planner maintenance language:
//! Code C/D are FLP electrical compliance and are **not** used here.
//! Wear uses life % only: ok / plan / due / overdue.

/// Colour band for UI chips (green / yellow / orange).
#[derive(Debug, Clone, Copy, PartialEq, Eq, serde::Serialize)]
#[serde(rename_all = "lowercase")]
pub enum WearBand {
    Green,
    Yellow,
    Orange,
}

/// Change-out urgency derived from % life used.
#[derive(Debug, Clone, Copy, PartialEq, Eq, serde::Serialize)]
#[serde(rename_all = "lowercase")]
pub enum WearUrgency {
    Ok,
    Plan,
    Due,
    Overdue,
}

#[derive(Debug, Clone, PartialEq, serde::Serialize)]
pub struct WearSnapshot {
    pub used_tonnes: f64,
    pub pct_used: f64,
    pub remaining_tonnes: f64,
    pub band: WearBand,
    pub urgency: WearUrgency,
    pub remaining_metres: Option<f64>,
    pub prompt: String,
}

pub fn wear_band(pct_used: f64) -> WearBand {
    if pct_used >= 90.0 {
        WearBand::Orange
    } else if pct_used >= 70.0 {
        WearBand::Yellow
    } else {
        WearBand::Green
    }
}

pub fn wear_urgency(pct_used: f64) -> WearUrgency {
    if pct_used >= 100.0 {
        WearUrgency::Overdue
    } else if pct_used >= 90.0 {
        WearUrgency::Due
    } else if pct_used >= 70.0 {
        WearUrgency::Plan
    } else {
        WearUrgency::Ok
    }
}

pub fn wear_prompt(urgency: WearUrgency, label: &str) -> String {
    match urgency {
        WearUrgency::Overdue => format!("Change-out overdue — {label} (life consumed)"),
        WearUrgency::Due => format!("Change-out due — schedule {label} (≤10% life left)"),
        WearUrgency::Plan => format!("Plan change-out — {label} this fortnight"),
        WearUrgency::Ok => format!("{label} within life"),
    }
}

/// Compute life snapshot for one component.
///
/// `total_tonnes` = retreat_metres × tonnes_per_metre (site total).
/// Used tonnes = max(0, total − zero_offset).
pub fn snapshot_wear_item(
    label: &str,
    tonnes_per_item: f64,
    zero_offset_tonnes: f64,
    total_tonnes: f64,
    tonnes_per_metre: f64,
) -> WearSnapshot {
    let used = (total_tonnes - zero_offset_tonnes).max(0.0);
    let pct = if tonnes_per_item > 0.0 {
        (used / tonnes_per_item * 100.0).min(999.0)
    } else {
        0.0
    };
    let remaining = (tonnes_per_item - used).max(0.0);
    let band = wear_band(pct.min(100.0));
    let urgency = wear_urgency(pct);
    let remaining_metres = if tonnes_per_metre > 0.0 {
        Some(remaining / tonnes_per_metre)
    } else {
        None
    };
    WearSnapshot {
        used_tonnes: used,
        pct_used: pct,
        remaining_tonnes: remaining,
        band,
        urgency,
        remaining_metres,
        prompt: wear_prompt(urgency, label),
    }
}

/// Catalogue row: name, category, life_t, oem_ref, as_new, scrap_limit, unit.
/// Measure defaults are planning placeholders (mm / indicator units) — site can edit.
pub type CatalogueRow = (
    &'static str,
    &'static str,
    f64,
    &'static str,
    Option<f64>,
    Option<f64>,
    Option<&'static str>,
);

/// Default OCN / BB Scope longwall wear catalogue.
pub fn default_longwall_catalogue() -> Vec<CatalogueRow> {
    vec![
        (
            "MG Sprocket",
            "MG Drive",
            500_000.0,
            "OCN MG strategy / Scope Feb25",
            Some(100.0),
            Some(20.0),
            Some("% wear indicator"),
        ),
        (
            "TG Sprocket",
            "TG Drive",
            500_000.0,
            "OCN TG strategy / Scope Feb25",
            Some(100.0),
            Some(20.0),
            Some("% wear indicator"),
        ),
        (
            "BSL Sprocket",
            "BSL",
            500_000.0,
            "OCN BSL strategy 500KT / Scope Feb25",
            Some(100.0),
            Some(20.0),
            Some("% wear indicator"),
        ),
        (
            "Deck plate / sigma (MG)",
            "MG Drive",
            300_000.0,
            "OCN MG strategy Frame — deck plate and sigma wear",
            Some(25.0),
            Some(8.0),
            Some("mm"),
        ),
        (
            "Deck plate / sigma (BSL)",
            "BSL",
            300_000.0,
            "OCN BSL strategy structural — Deck Plate/Sigma",
            Some(25.0),
            Some(8.0),
            Some("mm"),
        ),
        (
            "Flight bars (AFC)",
            "AFC",
            100_000.0,
            "OCN BSL/MG flight bar wear; 100kt inspect cycle",
            Some(30.0),
            Some(12.0),
            Some("mm"),
        ),
        (
            "Flight bars (BSL)",
            "BSL",
            100_000.0,
            "OCN BSL chain & flights — 100kt offline inspections",
            Some(30.0),
            Some(12.0),
            Some("mm"),
        ),
        (
            "AFC / BSL chain",
            "AFC",
            100_000.0,
            "OCN BSL strategy — 100,000t chain and flight inspections",
            Some(0.0),
            Some(3.0),
            Some("% pitch stretch"),
        ),
        (
            "Shearer drums",
            "Shearer",
            250_000.0,
            "BB Scope Feb25; OCN shearer drum wear mapping",
            Some(100.0),
            Some(40.0),
            Some("% profile"),
        ),
        (
            "Trapping shoes",
            "Shearer",
            150_000.0,
            "OCN Shearer strategy HAUL — Trapping Shoe 150,000T",
            Some(45.0),
            Some(15.0),
            Some("mm"),
        ),
        (
            "Skid shoes",
            "Shearer",
            80_000.0,
            "OCN Shearer strategy HAUL — Skid Shoe (<15mm replace)",
            Some(50.0),
            Some(15.0),
            Some("mm"),
        ),
        (
            "Picks / pick blocks",
            "Shearer",
            25_000.0,
            "OCN Shearer R-ARMS picks; Scope pick wear check",
            Some(100.0),
            Some(20.0),
            Some("% tip left"),
        ),
    ]
}

/// % of dimensional life used: as_new → limit (thickness wear-down).
/// For “growth” metrics (pitch stretch where as_new < limit), still maps 0→100 over the span.
pub fn measure_life_pct(as_new: f64, limit: f64, current: f64) -> f64 {
    let span = limit - as_new;
    if span.abs() < f64::EPSILON {
        return 0.0;
    }
    // as_new=45, limit=15, current=30 → used = (45-30)/(45-15)=50%
    // as_new=0, limit=3 stretch, current=1.5 → used = (1.5-0)/(3-0)=50%
    let used = if as_new > limit {
        (as_new - current) / (as_new - limit)
    } else {
        (current - as_new) / (limit - as_new)
    };
    (used * 100.0).clamp(0.0, 999.0)
}

#[derive(Debug, Clone, PartialEq, serde::Serialize)]
pub struct MeasureProjection {
    /// Tonnes at which linear fit hits scrap limit (if wear continues).
    pub projected_limit_tonnes: Option<f64>,
    /// Slope: measure units per tonne (negative for thickness wear-down).
    pub rate_per_tonne: Option<f64>,
    /// measure_life_pct / tonnes_life_pct — >1 means more abrasive than catalogue model.
    pub abrasion_index: Option<f64>,
    pub measure_pct_used: f64,
    pub tonnes_pct_used: f64,
}

/// Linear regression of measurement vs tonnes → project scrap tonnes.
/// `samples`: (tonnes_at_measure, value) sorted any order; needs ≥2 distinct tonnes.
pub fn project_measure_vs_tonnes(
    as_new: f64,
    limit: f64,
    latest_measure: f64,
    tonnes_used: f64,
    tonnes_life: f64,
    samples: &[(f64, f64)],
) -> MeasureProjection {
    let measure_pct = measure_life_pct(as_new, limit, latest_measure);
    let tonnes_pct = if tonnes_life > 0.0 {
        (tonnes_used / tonnes_life * 100.0).min(999.0)
    } else {
        0.0
    };
    let abrasion = if tonnes_pct > 1.0 {
        Some(measure_pct / tonnes_pct)
    } else if measure_pct > 0.0 {
        Some(999.0)
    } else {
        None
    };

    let (rate, projected) = linear_project_limit(samples, limit);
    MeasureProjection {
        projected_limit_tonnes: projected,
        rate_per_tonne: rate,
        abrasion_index: abrasion,
        measure_pct_used: measure_pct,
        tonnes_pct_used: tonnes_pct,
    }
}

fn linear_project_limit(samples: &[(f64, f64)], limit: f64) -> (Option<f64>, Option<f64>) {
    if samples.len() < 2 {
        return (None, None);
    }
    let n = samples.len() as f64;
    let sum_x: f64 = samples.iter().map(|(t, _)| t).sum();
    let sum_y: f64 = samples.iter().map(|(_, v)| v).sum();
    let sum_xx: f64 = samples.iter().map(|(t, _)| t * t).sum();
    let sum_xy: f64 = samples.iter().map(|(t, v)| t * v).sum();
    let denom = n * sum_xx - sum_x * sum_x;
    if denom.abs() < f64::EPSILON {
        return (None, None);
    }
    let b = (n * sum_xy - sum_x * sum_y) / denom; // dy/dtonne
    let a = (sum_y - b * sum_x) / n;
    // limit = a + b * tonnes  →  tonnes = (limit - a) / b
    let projected = if b.abs() < 1e-12 {
        None
    } else {
        let t = (limit - a) / b;
        if t.is_finite() && t >= 0.0 {
            Some(t)
        } else {
            None
        }
    };
    (Some(b), projected)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn band_thresholds_match_pp() {
        assert_eq!(wear_band(0.0), WearBand::Green);
        assert_eq!(wear_band(69.9), WearBand::Green);
        assert_eq!(wear_band(70.0), WearBand::Yellow);
        assert_eq!(wear_band(89.9), WearBand::Yellow);
        assert_eq!(wear_band(90.0), WearBand::Orange);
    }

    #[test]
    fn urgency_thresholds() {
        assert_eq!(wear_urgency(50.0), WearUrgency::Ok);
        assert_eq!(wear_urgency(70.0), WearUrgency::Plan);
        assert_eq!(wear_urgency(90.0), WearUrgency::Due);
        assert_eq!(wear_urgency(100.0), WearUrgency::Overdue);
        assert_eq!(wear_urgency(150.0), WearUrgency::Overdue);
    }

    #[test]
    fn snapshot_uses_zero_offset() {
        let snap = snapshot_wear_item("Trapping shoes", 150_000.0, 50_000.0, 100_000.0, 12.0);
        assert!((snap.used_tonnes - 50_000.0).abs() < f64::EPSILON);
        assert!((snap.pct_used - (50_000.0 / 150_000.0 * 100.0)).abs() < 0.01);
        assert_eq!(snap.urgency, WearUrgency::Ok);
        assert!(snap.remaining_metres.is_some());
    }

    #[test]
    fn snapshot_overdue_when_life_spent() {
        let snap = snapshot_wear_item("Chain", 100_000.0, 0.0, 120_000.0, 10.0);
        assert_eq!(snap.urgency, WearUrgency::Overdue);
        assert_eq!(snap.band, WearBand::Orange);
        assert!(snap.prompt.contains("overdue"));
        assert!((snap.remaining_tonnes - 0.0).abs() < f64::EPSILON);
    }

    #[test]
    fn default_catalogue_includes_scope_and_ocn_items() {
        let cat = default_longwall_catalogue();
        let names: Vec<&str> = cat.iter().map(|r| r.0).collect();
        assert!(names.contains(&"Trapping shoes"));
        assert!(names.contains(&"Deck plate / sigma (MG)"));
        assert!(names.contains(&"Flight bars (BSL)"));
        assert!(names.contains(&"MG Sprocket"));
        assert!(names.contains(&"BSL Sprocket"));
        assert!(names.contains(&"Shearer drums"));
        assert!(cat.len() >= 10);
        let trap = cat.iter().find(|r| r.0 == "Trapping shoes").unwrap();
        assert_eq!(trap.4, Some(45.0));
        assert_eq!(trap.5, Some(15.0));
    }

    #[test]
    fn measure_life_pct_thickness_wear_down() {
        // 45 → 15 mm, at 30 mm → 50%
        let pct = measure_life_pct(45.0, 15.0, 30.0);
        assert!((pct - 50.0).abs() < 0.01);
    }

    #[test]
    fn measure_life_pct_stretch_growth() {
        // pitch stretch 0 → 3%, at 1.5 → 50%
        let pct = measure_life_pct(0.0, 3.0, 1.5);
        assert!((pct - 50.0).abs() < 0.01);
    }

    #[test]
    fn projection_hits_limit_with_two_points() {
        // at 0 t: 45 mm; at 100 kt: 30 mm → scrap 15 at 200 kt
        let samples = vec![(0.0, 45.0), (100_000.0, 30.0)];
        let proj = project_measure_vs_tonnes(45.0, 15.0, 30.0, 100_000.0, 150_000.0, &samples);
        assert!(proj.projected_limit_tonnes.is_some());
        let t = proj.projected_limit_tonnes.unwrap();
        assert!((t - 200_000.0).abs() < 1.0, "got {t}");
        assert!(proj.abrasion_index.is_some());
    }
}
