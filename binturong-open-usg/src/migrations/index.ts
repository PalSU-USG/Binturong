import * as migration_20261019_151632_baseline from './20261019_151632_baseline';
import * as migration_20261019_173146_access_roles from './20261019_173146_access_roles';
import * as migration_20261019_180133_auth_authority_guard from './20261019_180133_auth_authority_guard';
import * as migration_20261020_055631_auth_credential_guard from './20261020_055631_auth_credential_guard';
import * as migration_20261020_060134_account_auth_revision from './20261020_060134_account_auth_revision';
import * as migration_20261022_051329_domain_metadata from './20261022_051329_domain_metadata';
import * as migration_20261022_071500_domain_directory from './20261022_071500_domain_directory';
import * as migration_20261022_075642_formal_record_drafts from './20261022_075642_formal_record_drafts';
import * as migration_20261022_110027_record_integrity from './20261022_110027_record_integrity';
import * as migration_20261023_010945_reviewed_domain_transitions from './20261023_010945_reviewed_domain_transitions';
import * as migration_20261106_011114_document_upload_sessions from './20261106_011114_document_upload_sessions';
import * as migration_20261109_043524_search_index_fields from './20261109_043524_search_index_fields';
import * as migration_20261109_045910_navigation_hierarchy from './20261109_045910_navigation_hierarchy';
import * as migration_20261110_152826_last_edited_by from './20261110_152826_last_edited_by';
import * as migration_20261117_053700_data_api_lockdown from './20261117_053700_data_api_lockdown';
import * as migration_20261119_162009_draft_autosave_off from './20261119_162009_draft_autosave_off';
import * as migration_20261121_051921_media_storage_fields from './20261121_051921_media_storage_fields';
import * as migration_20261121_112130_staff_access_requests from './20261121_112130_staff_access_requests';
import * as migration_20261130_035258 from './20261130_035258';
import * as migration_20261202_000000_rename_categories_to_topics from './20261202_000000_rename_categories_to_topics';
import * as migration_20261202_100000_rename_activities_to_general_activities from './20261202_100000_rename_activities_to_general_activities';
import * as migration_20261202_200000_rename_pages_to_student_services from './20261202_200000_rename_pages_to_student_services';
import * as migration_20261202_300000_rename_posts_to_latest_updates from './20261202_300000_rename_posts_to_latest_updates';
import * as migration_20261202_400000_rename_student_services_block_tables from './20261202_400000_rename_student_services_block_tables';
import * as migration_20261204_092112_people_contact_fields from './20261204_092112_people_contact_fields';
import * as migration_20261208_080916_people_positions from './20261208_080916_people_positions';
import * as migration_20261208_085906_people_vice_president from './20261208_085906_people_vice_president';
import * as migration_20261208_093000_seed_header_navigation from './20261208_093000_seed_header_navigation';

export const migrations = [
  {
    up: migration_20261019_151632_baseline.up,
    down: migration_20261019_151632_baseline.down,
    name: '20261019_151632_baseline',
  },
  {
    up: migration_20261019_173146_access_roles.up,
    down: migration_20261019_173146_access_roles.down,
    name: '20261019_173146_access_roles',
  },
  {
    up: migration_20261019_180133_auth_authority_guard.up,
    down: migration_20261019_180133_auth_authority_guard.down,
    name: '20261019_180133_auth_authority_guard',
  },
  {
    up: migration_20261020_055631_auth_credential_guard.up,
    down: migration_20261020_055631_auth_credential_guard.down,
    name: '20261020_055631_auth_credential_guard',
  },
  {
    up: migration_20261020_060134_account_auth_revision.up,
    down: migration_20261020_060134_account_auth_revision.down,
    name: '20261020_060134_account_auth_revision',
  },
  {
    up: migration_20261022_051329_domain_metadata.up,
    down: migration_20261022_051329_domain_metadata.down,
    name: '20261022_051329_domain_metadata',
  },
  {
    up: migration_20261022_071500_domain_directory.up,
    down: migration_20261022_071500_domain_directory.down,
    name: '20261022_071500_domain_directory',
  },
  {
    up: migration_20261022_075642_formal_record_drafts.up,
    down: migration_20261022_075642_formal_record_drafts.down,
    name: '20261022_075642_formal_record_drafts',
  },
  {
    up: migration_20261022_110027_record_integrity.up,
    down: migration_20261022_110027_record_integrity.down,
    name: '20261022_110027_record_integrity',
  },
  {
    up: migration_20261023_010945_reviewed_domain_transitions.up,
    down: migration_20261023_010945_reviewed_domain_transitions.down,
    name: '20261023_010945_reviewed_domain_transitions',
  },
  {
    up: migration_20261106_011114_document_upload_sessions.up,
    down: migration_20261106_011114_document_upload_sessions.down,
    name: '20261106_011114_document_upload_sessions',
  },
  {
    up: migration_20261109_043524_search_index_fields.up,
    down: migration_20261109_043524_search_index_fields.down,
    name: '20261109_043524_search_index_fields',
  },
  {
    up: migration_20261109_045910_navigation_hierarchy.up,
    down: migration_20261109_045910_navigation_hierarchy.down,
    name: '20261109_045910_navigation_hierarchy',
  },
  {
    up: migration_20261110_152826_last_edited_by.up,
    down: migration_20261110_152826_last_edited_by.down,
    name: '20261110_152826_last_edited_by',
  },
  {
    up: migration_20261117_053700_data_api_lockdown.up,
    down: migration_20261117_053700_data_api_lockdown.down,
    name: '20261117_053700_data_api_lockdown',
  },
  {
    up: migration_20261119_162009_draft_autosave_off.up,
    down: migration_20261119_162009_draft_autosave_off.down,
    name: '20261119_162009_draft_autosave_off',
  },
  {
    up: migration_20261121_051921_media_storage_fields.up,
    down: migration_20261121_051921_media_storage_fields.down,
    name: '20261121_051921_media_storage_fields',
  },
  {
    up: migration_20261121_112130_staff_access_requests.up,
    down: migration_20261121_112130_staff_access_requests.down,
    name: '20261121_112130_staff_access_requests',
  },
  {
    up: migration_20261130_035258.up,
    down: migration_20261130_035258.down,
    name: '20261130_035258',
  },
  {
    up: migration_20261202_000000_rename_categories_to_topics.up,
    down: migration_20261202_000000_rename_categories_to_topics.down,
    name: '20261202_000000_rename_categories_to_topics',
  },
  {
    up: migration_20261202_100000_rename_activities_to_general_activities.up,
    down: migration_20261202_100000_rename_activities_to_general_activities.down,
    name: '20261202_100000_rename_activities_to_general_activities',
  },
  {
    up: migration_20261202_200000_rename_pages_to_student_services.up,
    down: migration_20261202_200000_rename_pages_to_student_services.down,
    name: '20261202_200000_rename_pages_to_student_services',
  },
  {
    up: migration_20261202_300000_rename_posts_to_latest_updates.up,
    down: migration_20261202_300000_rename_posts_to_latest_updates.down,
    name: '20261202_300000_rename_posts_to_latest_updates',
  },
  {
    up: migration_20261202_400000_rename_student_services_block_tables.up,
    down: migration_20261202_400000_rename_student_services_block_tables.down,
    name: '20261202_400000_rename_student_services_block_tables',
  },
  {
    up: migration_20261204_092112_people_contact_fields.up,
    down: migration_20261204_092112_people_contact_fields.down,
    name: '20261204_092112_people_contact_fields',
  },
  {
    up: migration_20261208_080916_people_positions.up,
    down: migration_20261208_080916_people_positions.down,
    name: '20261208_080916_people_positions',
  },
  {
    up: migration_20261208_085906_people_vice_president.up,
    down: migration_20261208_085906_people_vice_president.down,
    name: '20261208_085906_people_vice_president',
  },
  {
    up: migration_20261208_093000_seed_header_navigation.up,
    down: migration_20261208_093000_seed_header_navigation.down,
    name: '20261208_093000_seed_header_navigation',
  },
];
