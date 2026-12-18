import * as migration_20261122_235020_initial from './20261122_235020_initial';
import * as migration_20261123_002931_remove_invite_email from './20261123_002931_remove_invite_email';
import * as migration_20261123_003632_blob_storage_fields from './20261123_003632_blob_storage_fields';
import * as migration_20261123_015713_design_v2 from './20261123_015713_design_v2';
import * as migration_20261218_231328_recipe_illustration from './20261218_231328_recipe_illustration';

export const migrations = [
  {
    up: migration_20261122_235020_initial.up,
    down: migration_20261122_235020_initial.down,
    name: '20261122_235020_initial',
  },
  {
    up: migration_20261123_002931_remove_invite_email.up,
    down: migration_20261123_002931_remove_invite_email.down,
    name: '20261123_002931_remove_invite_email',
  },
  {
    up: migration_20261123_003632_blob_storage_fields.up,
    down: migration_20261123_003632_blob_storage_fields.down,
    name: '20261123_003632_blob_storage_fields',
  },
  {
    up: migration_20261123_015713_design_v2.up,
    down: migration_20261123_015713_design_v2.down,
    name: '20261123_015713_design_v2',
  },
  {
    up: migration_20261218_231328_recipe_illustration.up,
    down: migration_20261218_231328_recipe_illustration.down,
    name: '20261218_231328_recipe_illustration'
  },
];
