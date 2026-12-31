use serde::{Deserialize, Serialize};

use super::measurement::Unit;

/// Explicit epistemic status of a threshold, rule, or criterion.
///
/// Any rule marked `Uncalibrated`, `NeedsSource`, or `NeedsVerification`
/// blocks automatic final best-route recommendation.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum VerificationStatus {
    /// Calibrated and confirmed for the target residue domain.
    Verified,
    /// Backed by peer-reviewed literature, valid within stated sample conditions
    /// (not yet calibrated on post-Sc-recovery residue samples).
    LiteratureBacked,
    /// Value exists in source literature but cross-route or domain transfer still
    /// requires verification.
    NeedsVerification,
    /// No verified primary source supplies a quantitative rule/threshold yet.
    NeedsSource,
    /// Explicitly uncalibrated; must never be used to issue a final verdict.
    Uncalibrated,
}

impl VerificationStatus {
    /// Returns true if this criterion still requires calibration, verification,
    /// or primary-source backing before final decisions can be asserted.
    pub fn blocks_final_recommendation(self) -> bool {
        !matches!(self, VerificationStatus::Verified)
    }
}

/// Complete bibliographic reference entry compiled from the attached project
/// source paper (*MetalFest ITB 2027 — RESIDU-FE SELECT*).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct LiteratureSource {
    pub id: String,
    pub citation_key: String,
    pub authors: String,
    pub year: u16,
    pub title: String,
    pub venue: String,
    pub doi: Option<String>,
    pub url: Option<String>,
}

/// Criterion rule model storing value, unit, source, version, verification
/// status, and engineering notes.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CriterionRule<T> {
    pub id: String,
    pub name: String,
    /// Optional numeric/structured value. `None` when source provides no numeric threshold.
    pub value: Option<T>,
    pub unit: Option<Unit>,
    pub source_ids: Vec<String>,
    pub version: String,
    pub verification_status: VerificationStatus,
    pub sample_condition: String,
    pub notes: String,
}

/// Auditable evidence entry attached to route evaluation results.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct EvidenceRecord {
    pub id: String,
    pub source_id: String,
    pub doi: Option<String>,
    pub statement: String,
    pub condition: String,
    pub verification_status: VerificationStatus,
}

/// Registry of literature sources cited in the project's primary paper
/// (*MetalFest ITB 2027*, Daftar Pustaka [1]–[14]).
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct LiteratureRegistry {
    pub sources: Vec<LiteratureSource>,
}

impl LiteratureRegistry {
    pub fn project_paper_defaults() -> Self {
        Self {
            sources: vec![
                LiteratureSource {
                    id: "ref-03".into(),
                    citation_key: "Meng2020".into(),
                    authors: "F. Meng et al.".into(),
                    year: 2020,
                    title: "Selective extraction of scandium from bauxite residue using ammonium sulfate roasting and leaching process".into(),
                    venue: "Miner. Eng., vol. 157, Art. 106561".into(),
                    doi: Some("10.1016/j.mineng.2020.106561".into()),
                    url: None,
                },
                LiteratureSource {
                    id: "ref-05".into(),
                    citation_key: "Samouhos2017".into(),
                    authors: "M. Samouhos et al.".into(),
                    year: 2017,
                    title: "Selective reduction of red mud by H2 followed by magnetic separation".into(),
                    venue: "Miner. Eng., vol. 105, pp. 36–43".into(),
                    doi: Some("10.1016/j.mineng.2017.01.004".into()),
                    url: None,
                },
                LiteratureSource {
                    id: "ref-06".into(),
                    citation_key: "Hassanzadeh2023a".into(),
                    authors: "A. Hassanzadeh, G. Pilla, M. K. Kar, P. B. Kowalczuk".into(),
                    year: 2023,
                    title: "An invitation on characterization of H2-reduced bauxite residue and recovering iron through wet magnetic separation processes".into(),
                    venue: "Minerals, vol. 13, no. 6, Art. 728".into(),
                    doi: Some("10.3390/min13060728".into()),
                    url: None,
                },
                LiteratureSource {
                    id: "ref-07".into(),
                    citation_key: "Pilla2023".into(),
                    authors: "G. Pilla, T. Hertel, Y. Pontikes".into(),
                    year: 2023,
                    title: "Optimization of Fe, Al, and Na recovery from H2-reduced bauxite residue ('red mud') using response surface methodology (RSM)".into(),
                    venue: "Mater. Proc., vol. 15, no. 1, Art. 85".into(),
                    doi: Some("10.3390/materproc2023015085".into()),
                    url: None,
                },
                LiteratureSource {
                    id: "ref-08".into(),
                    citation_key: "Agrawal2023".into(),
                    authors: "S. Agrawal, N. Dhawan".into(),
                    year: 2023,
                    title: "Hydrogen reduction of red mud for extraction of metallic values".into(),
                    venue: "J. Sustain. Metall., vol. 9, pp. 386–397".into(),
                    doi: Some("10.1007/s40831-023-00655-8".into()),
                    url: None,
                },
                LiteratureSource {
                    id: "ref-09".into(),
                    citation_key: "Rao2013".into(),
                    authors: "M. Rao, J. Zhuang, G. Li, J. Zeng, T. Jiang".into(),
                    year: 2013,
                    title: "Iron recovery from red mud by reduction roasting-magnetic separation".into(),
                    venue: "Light Metals 2013, Springer, pp. 125–130".into(),
                    doi: Some("10.1007/978-3-319-65136-1_22".into()),
                    url: None,
                },
                LiteratureSource {
                    id: "ref-10".into(),
                    citation_key: "Zhu2012".into(),
                    authors: "D. Zhu et al.".into(),
                    year: 2012,
                    title: "Recovery of iron from high-iron red mud by reduction roasting with adding sodium salt".into(),
                    venue: "J. Iron Steel Res. Int., vol. 19, pp. 1–5".into(),
                    doi: Some("10.1016/S1006-706X(12)60131-9".into()),
                    url: None,
                },
                LiteratureSource {
                    id: "ref-11".into(),
                    citation_key: "Shoppert2022b".into(),
                    authors: "A. Shoppert et al.".into(),
                    year: 2022,
                    title: "High-iron bauxite residue (red mud) valorization using hydrochemical conversion of goethite to magnetite".into(),
                    venue: "Materials, vol. 15, no. 23, Art. 8423".into(),
                    doi: Some("10.3390/ma15238423".into()),
                    url: None,
                },
                LiteratureSource {
                    id: "ref-12".into(),
                    citation_key: "Cardenia2019".into(),
                    authors: "C. Cardenia, E. Balomenos, D. Panias".into(),
                    year: 2019,
                    title: "Iron recovery from bauxite residue through reductive roasting and wet magnetic separation".into(),
                    venue: "J. Sustain. Metall., vol. 5, pp. 9–19".into(),
                    doi: Some("10.1007/s40831-018-0181-5".into()),
                    url: None,
                },
                LiteratureSource {
                    id: "ref-13".into(),
                    citation_key: "Khanna2022".into(),
                    authors: "R. Khanna et al.".into(),
                    year: 2022,
                    title: "Red mud as a secondary resource of low-grade iron: A global perspective".into(),
                    venue: "Sustainability, vol. 14, no. 3, Art. 1258".into(),
                    doi: Some("10.3390/su14031258".into()),
                    url: None,
                },
                LiteratureSource {
                    id: "ref-14".into(),
                    citation_key: "Hassanzadeh2023b".into(),
                    authors: "A. Hassanzadeh, M. K. Kar, J. Safarian, P. B. Kowalczuk".into(),
                    year: 2023,
                    title: "An investigation on reduction of calcium added bauxite residue pellets by hydrogen and iron recovery through physical separation methods".into(),
                    venue: "Metals, vol. 13, no. 5, Art. 946".into(),
                    doi: Some("10.3390/met13050946".into()),
                    url: None,
                },
            ],
        }
    }

    pub fn find_doi(&self, source_id: &str) -> Option<String> {
        self.sources
            .iter()
            .find(|s| s.id == source_id)
            .and_then(|s| s.doi.clone())
    }
}
