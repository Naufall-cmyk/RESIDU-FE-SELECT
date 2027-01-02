pub mod db_commands;
pub mod prd_v3_commands;

use crate::classification_engine::{
    ClassificationResult, ClassificationRuleSet, classify_material,
};
use crate::domain::{LiteratureRegistry, MaterialCharacterizationInput, ScientificCoreError};
use crate::route_engine::{RouteEvaluationResult, RouteRuleSet, evaluate_recovery_routes};

#[tauri::command]
pub fn validate_material_input(
    input: MaterialCharacterizationInput,
) -> Result<(), ScientificCoreError> {
    input.validate()
}

#[tauri::command]
pub fn classify_material_cmd(
    input: MaterialCharacterizationInput,
    rules: Option<ClassificationRuleSet>,
) -> Result<ClassificationResult, ScientificCoreError> {
    let rule_set = rules.unwrap_or_else(ClassificationRuleSet::project_literature_defaults);
    let registry = LiteratureRegistry::project_paper_defaults();
    classify_material(&input, &rule_set, &registry)
}

#[tauri::command]
pub fn evaluate_recovery_routes_cmd(
    input: MaterialCharacterizationInput,
    rules: Option<RouteRuleSet>,
) -> Result<RouteEvaluationResult, ScientificCoreError> {
    let rule_set = rules.unwrap_or_else(RouteRuleSet::project_literature_defaults);
    let registry = LiteratureRegistry::project_paper_defaults();
    evaluate_recovery_routes(&input, &rule_set, &registry)
}

#[tauri::command]
pub fn get_literature_registry_cmd() -> LiteratureRegistry {
    LiteratureRegistry::project_paper_defaults()
}

#[tauri::command]
pub fn get_default_classification_rules_cmd() -> ClassificationRuleSet {
    ClassificationRuleSet::project_literature_defaults()
}

#[tauri::command]
pub fn get_default_route_rules_cmd() -> RouteRuleSet {
    RouteRuleSet::project_literature_defaults()
}
