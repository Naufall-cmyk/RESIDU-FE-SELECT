pub mod criteria;
pub mod errors;
pub mod material;
pub mod measurement;
pub mod prd_v3;

pub use criteria::{
    CriterionRule, EvidenceRecord, LiteratureRegistry, LiteratureSource, VerificationStatus,
};
pub use errors::ScientificCoreError;
pub use material::{
    IronBearingPhase, LiberationObservation, MaterialCharacterizationInput, PhaseFamily,
    ProcessingHistory, SulfateRoastingRecord,
};
pub use measurement::{DataOrigin, MeasuredValue, MeasurementMethod, Unit};
pub use prd_v3::{
    ChemicalComposition7, EvidenceLevel, FeDepletionEvidence, MeasurementStatus, PhaseObservation,
    ScRouteHistory, ScRouteType,
};
